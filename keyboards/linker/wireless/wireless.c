
// Copyright 2024 Su (@isuua)
// SPDX-License-Identifier: GPL-2.0-or-later

#include "quantum.h"
#include "wireless.h"

#ifndef WLS_INQUIRY_BAT_TIME
#    define WLS_INQUIRY_BAT_TIME 3000
#endif

#ifndef WLS_RETRY_CONNECT_INTERVAL
#    define WLS_RETRY_CONNECT_INTERVAL 200
#endif

static uint8_t wls_devs = DEVS_USB;
bool im_test_rate_flag;

static report_nkro_t wireless_latest_nkro;
static bool           wireless_nkro_pending;
static uint8_t        wireless_last_link_state = MD_STATE_NONE;
static uint32_t       wireless_retry_timer;

_Static_assert(sizeof(report_keyboard_t) >= MD_SND_CMD_KB_LEN, "report_keyboard_t too small");

void last_matrix_activity_trigger(void);

uint8_t wireless_keyboard_leds(void);
void wireless_send_keyboard(report_keyboard_t *report);
void wireless_send_nkro(report_nkro_t *report);
void wireless_send_mouse(report_mouse_t *report);
void wireless_send_extra(report_extra_t *report);
#ifdef RAW_ENABLE
void md_send_raw_hid(uint8_t *data, uint8_t length);
#endif

host_driver_t wireless_driver = {
    .keyboard_leds = wireless_keyboard_leds,
    .send_keyboard = wireless_send_keyboard,
    .send_nkro     = wireless_send_nkro,
    .send_mouse    = wireless_send_mouse,
    .send_extra    = wireless_send_extra,
#ifdef RAW_ENABLE
    .send_raw_hid  = md_send_raw_hid,
#endif
};

void wireless_init(void) {

    md_init();
}

uint8_t wireless_keyboard_leds(void) {

    if (*md_getp_state() == MD_STATE_CONNECTED) {
        return *md_getp_indicator();
    }

    return 0;
}

/* 把 6KRO 报告同步到统一的 NKRO 状态，保证 NK_TOGG 切换/重连清键使用同一份最新状态。 */
static void wireless_latest_from_kb(const report_keyboard_t *report) {
    memset(&wireless_latest_nkro, 0, sizeof(wireless_latest_nkro));
    if (report == NULL) {
        return;
    }

    wireless_latest_nkro.mods = report->mods;
    for (uint8_t i = 0; i < KEYBOARD_REPORT_KEYS; i++) {
        uint8_t code = report->keys[i];
        if (code && (code >> 3) < NKRO_REPORT_BITS) {
            wireless_latest_nkro.bits[code >> 3] |= (uint8_t)(1u << (code & 7));
        }
    }
}

/* 断连时按键可能频繁触发重连，限制命令入队频率与队列占用，避免堆积。 */
static void wireless_retry_connect(void) {
    if (smsg_free_slots() == 0) {
        return;
    }
    if (wireless_retry_timer && sync_timer_elapsed32(wireless_retry_timer) < WLS_RETRY_CONNECT_INTERVAL) {
        return;
    }
    wireless_retry_timer = sync_timer_read32();
    wireless_devs_change(wls_devs, wls_devs, false);
}

/*
 * 把最新 NKRO 报告转换为 6KRO + NKRO 扩展位图：
 * 前 6 个键放入 6KRO，超出部分放入模块的 NKRO 位图，避免依赖旧键缓存和阻塞等待。
 */
static void wireless_build_nkro_payload(const report_nkro_t *report, report_keyboard_t *kb_report, uint8_t *nkro_report) {
    memset(kb_report, 0, sizeof(*kb_report));
    memset(nkro_report, 0, MD_SND_CMD_NKRO_LEN);
    kb_report->mods = report->mods;

    uint8_t key_index = 0;
    for (uint8_t byte = 0; byte < NKRO_REPORT_BITS; byte++) {
        uint8_t bits = report->bits[byte];
        for (uint8_t bit = 0; bit < 8; bit++) {
            if (!(bits & (uint8_t)(1u << bit))) {
                continue;
            }
            uint8_t usageid = (uint8_t)((byte << 3) | bit);
            if (key_index < KEYBOARD_REPORT_KEYS) {
                kb_report->keys[key_index++] = usageid;
            } else if (usageid < (MD_SND_CMD_NKRO_LEN * 8)) {
                nkro_report[usageid >> 3] |= (uint8_t)(1u << (usageid & 7));
            }
        }
    }
}

/* 非阻塞发送最新按键状态；队列无空位时留待 wireless_nkro_task() 重试。 */
static void wireless_nkro_flush(void) {
    if (!wireless_nkro_pending || *md_getp_state() != MD_STATE_CONNECTED) {
        return;
    }
    if (smsg_free_slots() < 2) {
        return;
    }

    report_keyboard_t kb_report;
    uint8_t           wls_report_kb[MD_SND_CMD_KB_LEN]     = {0};
    uint8_t           wls_report_nkro[MD_SND_CMD_NKRO_LEN] = {0};

    wireless_build_nkro_payload(&wireless_latest_nkro, &kb_report, wls_report_nkro);
    memcpy(wls_report_kb, &kb_report, sizeof(wls_report_kb));
    md_send_kb(wls_report_kb);
    md_send_nkro(wls_report_nkro);
    wireless_nkro_pending = false;
}

/* 监测链路恢复后强制补发一次当前状态，清理主机在断连期间残留的按键。 */
static void wireless_nkro_task(void) {
    uint8_t state = *md_getp_state();

    if (state != wireless_last_link_state) {
        wireless_last_link_state = state;
        if (state == MD_STATE_CONNECTED) {
            wireless_nkro_pending = true;
        }
    }

    if (wireless_nkro_pending && state == MD_STATE_CONNECTED) {
        wireless_nkro_flush();
    }
}

void wireless_send_keyboard(report_keyboard_t *report) {
    wireless_latest_from_kb(report);
    wireless_nkro_pending = true;

    if (MD_STATE_PAIRING == *md_getp_state()) {
        return;
    }

    if (*md_getp_state() != MD_STATE_CONNECTED) {
        wireless_retry_connect();
        return;
    }

    wireless_nkro_flush();
}

void wireless_send_nkro(report_nkro_t *report) {
    if (report != NULL) {
        memcpy(&wireless_latest_nkro, report, sizeof(wireless_latest_nkro));
    } else {
        memset(&wireless_latest_nkro, 0, sizeof(wireless_latest_nkro));
    }
    wireless_nkro_pending = true;

    if (MD_STATE_PAIRING == *md_getp_state()) {
        return;
    }

    if (*md_getp_state() != MD_STATE_CONNECTED) {
        wireless_retry_connect();
        return;
    }

    wireless_nkro_flush();
}

void wireless_send_mouse(report_mouse_t *report) {
    
    if(MD_STATE_PAIRING == *md_getp_state()){
        return;
    }

    typedef struct {
        uint8_t buttons;
        int8_t x;
        int8_t y;
        int8_t z;
        int8_t h;
    } __attribute__((packed)) wls_report_mouse_t;

    wls_report_mouse_t wls_report_mouse = {0};

    if (*md_getp_state() != MD_STATE_CONNECTED) {
        wireless_retry_connect();
        return;
    }

    if (report != NULL) {
        wls_report_mouse.buttons = report->buttons;
        wls_report_mouse.x       = report->x;
        wls_report_mouse.y       = report->y;
        wls_report_mouse.z       = report->h;
        wls_report_mouse.h       = report->v;
    }

    md_send_mouse((uint8_t *)&wls_report_mouse);
}

void wireless_send_extra(report_extra_t *report) {
    if(MD_STATE_PAIRING == *md_getp_state()){
        return;
    }

    uint16_t usage = 0;

    if (*md_getp_state() != MD_STATE_CONNECTED) {
        wireless_retry_connect();
        return;
    }

    if (report != NULL) {
        usage = report->usage;

        switch (usage) {
            case 0x81:
            case 0x82:
            case 0x83: { // system usage
                usage = 0x01 << (usage - 0x81);
                md_send_system((uint8_t *)&usage);
            } break;
            default: {
                md_send_consumer((uint8_t *)&usage);
            } break;
        }
    }
}

void wireless_devs_change_user(uint8_t old_devs, uint8_t new_devs, bool reset) __attribute__((weak));
void wireless_devs_change_user(uint8_t old_devs, uint8_t new_devs, bool reset) {}

void wireless_devs_change_kb(uint8_t old_devs, uint8_t new_devs, bool reset) __attribute__((weak));
void wireless_devs_change_kb(uint8_t old_devs, uint8_t new_devs, bool reset) {}

void wireless_devs_change(uint8_t old_devs, uint8_t new_devs, bool reset) {
    bool changed = (old_devs == DEVS_USB) ? (new_devs != DEVS_USB) : (new_devs == DEVS_USB);

    if (changed) {
        set_transport((new_devs != DEVS_USB) ? TRANSPORT_WLS : TRANSPORT_USB);
    }

    if ((wls_devs != new_devs) || reset) {
        *md_getp_state()     = MD_STATE_DISCONNECTED;
        *md_getp_indicator() = 0;
    }

    wls_devs = new_devs;
    last_matrix_activity_trigger();

    md_devs_change(new_devs, reset);
    wireless_devs_change_kb(old_devs, new_devs, reset);
    wireless_devs_change_user(old_devs, new_devs, reset);
}

uint8_t wireless_get_current_devs(void) {
    return wls_devs;
}

void usb_mode_test_report_task(void) {
    extern void host_mouse_send(report_mouse_t * report);

    static uint8_t flip                = 0;
    static report_mouse_t mouse_format = {0};

    switch (flip) {
        case 0: { 
            mouse_format.x = 10;
            mouse_format.y = 0;
            host_mouse_send(&mouse_format);
            flip = 1;
        } break;
        case 1: { 
            mouse_format.x = 0;
            mouse_format.y = -10;
            host_mouse_send(&mouse_format);
            flip = 2;
        } break;
        case 2: { 
            mouse_format.x = -10;
            mouse_format.y = 0;
            host_mouse_send(&mouse_format);
            flip = 3;
        } break;
        case 3: { 
            mouse_format.x = 0;
            mouse_format.y = 10;
            host_mouse_send(&mouse_format);
            flip = 0;
        } break;
        default: {
            flip = 0;
        } break;
    }
}

void wireless_pre_task(void) __attribute__((weak));
void wireless_pre_task(void) {}

void wireless_post_task(void) __attribute__((weak));
void wireless_post_task(void) {}

void wireless_task(void) {

    wireless_pre_task();
    lpwr_task();
    md_main_task();
    wireless_nkro_task();
    wireless_post_task();

    /* usb_remote_wakeup() should be invoked last so that we have chance
     * to switch to wireless after start-up when usb is not connected
     */
    if (get_transport() == TRANSPORT_USB) {
        usb_remote_wakeup();
    } else if (lpwr_get_state() == LPWR_NORMAL && *md_getp_state() == MD_STATE_CONNECTED) {
        static uint32_t inqtimer = 0x00;

        if (sync_timer_elapsed32(inqtimer) >= (WLS_INQUIRY_BAT_TIME)) {
            if (md_inquire_bat()) {
                inqtimer = sync_timer_read32();
            }
        }
    }
}

void housekeeping_task_kb(void) {
    if (wireless_get_current_devs() == DEVS_USB && im_test_rate_flag) usb_mode_test_report_task();
    wireless_task();
}