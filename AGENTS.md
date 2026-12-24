# AGENTS.md

本仓库是单个 QMK 键盘的固件 overlay，不是完整 QMK 源码树。以下约定用于避免破坏用户已保存的设置和发布产物。

## 项目定位

- 唯一固件目标：`royalkludge/rk98pro_us_triple_mode`（RK98PRO，WB32FQ95，USB / 蓝牙 ×3 / 2.4G）。
- 根目录不能直接 `make`。本仓库只提供 `keyboards/` overlay，需叠加到上游 `qmk/qmk_firmware` 的 `f5db962110615fd263c3ebf9f0402e7c2b08fbe4`（`f5db9621`）后再构建。
- 叠加时必须复制整个 `keyboards/`（含 `keyboards/linker/`），不能只复制 `royalkludge/`；`post_rules.mk` 会按固定路径 include `keyboards/linker/wireless/wireless.mk`，不要移动或删除该模块。
- 该基座包含 QMK 的 NVM 重构；代码依赖新的 `nvm_eeprom_eeconfig_internal.h`、GPIO、`eeconfig` 和 raw HID 接口。升级基座要同步 `.github/workflows/build.yml` 的 `ref` 与 `README.md` 的提交号，并重新核对 EEPROM 偏移，不能按普通 QMK 升级处理。

## 验证与构建

仓库有 `tests/firmware` 下的主机侧纯 C 测试；host 有 Vitest 前端测试、Playwright e2e 和 Rust 单元测试。提交前执行（覆盖 CI 全部校验）：

```bash
python3 scripts/check_status_protocol.py
python3 scripts/check_constraints.py --base origin/main --strict
python3 scripts/validate_via_json.py
git diff --check origin/main...HEAD -- '*.c' '*.h'
! rg -q "set_device_setting|write_block|keymap_write|rgb_write|wireless_switch|wireless_pair|wireless_clear|capture_key|import_config|show_battery" host/src/lib/api.ts
(cd host && pnpm lint && pnpm typecheck && pnpm test && pnpm build)
(cd host/src-tauri && cargo fmt -- --check)
(cd host/src-tauri && cargo clippy --locked --all-targets -- -D warnings)
cargo test --locked --manifest-path host/src-tauri/Cargo.toml
cc -std=c11 -Wall -Wextra -Werror \
  -I keyboards/royalkludge/rk98pro_us_triple_mode/hs \
  keyboards/royalkludge/rk98pro_us_triple_mode/hs/battery_policy.c \
  tests/firmware/test_battery_policy.c -o /tmp/test_battery_policy
/tmp/test_battery_policy
cc -std=c11 -Wall -Wextra -Werror \
  -I keyboards/royalkludge/rk98pro_us_triple_mode/hs \
  keyboards/royalkludge/rk98pro_us_triple_mode/hs/power_policy.c \
  tests/firmware/test_power_policy.c -o /tmp/test_power_policy
/tmp/test_power_policy
(cd host && pnpm exec playwright install --with-deps chromium && pnpm test:e2e)
```

- 发布 tag 还需运行 `python3 scripts/check_release_tag.py --tag "$GITHUB_REF_NAME"`，校验 tag 为 `v<产品版本>` 或 `v<产品版本>-<prerelease>`；`verify` job 在 tag 构建同样运行，`release` 依赖 `verify`/`build`/`desktop`。
- `hs/battery_policy.c` / `hs/power_policy.c` 是不依赖 QMK 头文件的主机可测纯逻辑，改动时勿引入 QMK 依赖；新增同类测试需在 `.github/workflows/build.yml` 手动加编译步骤（没有测试发现器）。
- `--base` 必须是本地已存在的提交；本地用 `origin/main`，CI 的 push 事件用 `github.event.before`（手动触发时回退 `origin/main`）。基线过旧会产生误报。
- 本地编译：先在本仓库根目录把 `keyboards/` 叠加到 QMK 树（注意末尾的 `/.`），再在 QMK 根目录执行：

```bash
# 在本仓库根目录
cp -r keyboards/. /path/to/qmk_firmware/keyboards/

# 在 QMK 根目录
make royalkludge/rk98pro_us_triple_mode:default
make royalkludge/rk98pro_us_triple_mode:default:flash
```

- 产物为 `royalkludge_rk98pro_us_triple_mode_default.bin`。
- 普通 push 跑 `verify`（协议/VIA/上位机/Rust/策略测试/只读 API 检查）和 `build`（`ghcr.io/qmk/qmk_cli` 容器内跑约束校验并编译固件），不上传产物；只有推送 `v*` tag 才构建 Windows/Linux × x64/ARM64 安装包并发布 Release 附件。没有本地 QMK 树时依赖 Actions 构建。
- CI 中本仓库检出在 `_keyboard/`，QMK 在根目录；workflow 新增步骤引用本仓库文件时要加 `_keyboard/` 前缀。
- CI 容器默认 shell 是 dash；workflow 步骤用到 `mapfile` 或进程替换时必须显式 `shell: bash`，否则会因 `mapfile: not found` 失败。

## 代码地图

- `keyboard.json`：硬件与构建配置的单一事实来源，包括 6×19 矩阵、100 颗主键灯、6 层（`dynamic_keymap.layer_count`）、启用的内置灯效、USB VID/PID、10ms 去抖；6 颗侧灯由 `config.h` 的 `RGBLED_NUM` 定义。`features.rgblight=false` 时 `Side Light` 持久模式只保存模式值，充电、连接和低电状态提示仍通过 RGB Matrix 使用这些侧灯。
- `keymaps/default/keymap.c`：6 层含义：`_BL`/`_FL` 为 Windows 基础/Fn，`_MBL`/`_MFL` 为 macOS 基础/Fn，`_DEFA` 为 Fn+右Shift 刷机层（左上角 `QK_BOOT`），`_MOUSE` 由 Fn+M 切换；增删层要同步 `keyboard.json` 的 `dynamic_keymap.layer_count`。
- `rk98pro_us_triple_mode.c`：只保留 QMK hook 接线；板级初始化见 `hs/board_init.c/h`，主循环与渲染编排见 `hs/runtime.c/h`。主要钩子：`process_record_kb`、`housekeeping_task_user`、`rgb_matrix_indicators_advanced_kb`、`keyboard_post_init_kb`、`usb_power_connect/disconnect`、`suspend_power_down_kb`/`suspend_wakeup_init_kb`、`lpwr_is_allow_timeout_hook`。
- `hs/board_init.c/h`：GPIO/引脚初始化，以及无线、录制、侧灯、按键与灯效的启动编排。
- `hs/settings.c/h`：设置读写、RGB 总开关、Mac 层判断、设置初始化/复位。
- `hs/session.c/h`：EE_CLR 计时与复位、USB 连接、挂起/唤醒、允许休眠判断。
- `hs/key_handlers.c/h`：`process_record_kb` 的按键 switch、`start_hsv` 与按键处理器初始化。
- `hs/runtime.c/h`：`housekeeping_task_user` 编排与 `rgb_matrix_indicators_advanced_kb` 渲染钩子。
- `hs/status.c/h`：只读状态快照、`seq`、raw HID 事件推送和 VIA `0x22` GET；状态检查按最近 GET 自适应 250ms/1s。
- `hs/power.c/h`、`hs/power_config.c`、`hs/power_report.c`、`hs/power_internal.h`、`hs/battery.c/h`：电源/续航状态机、VIA 配置与睡眠超时、无线上报、电量滤波与充满判定。
- `hs/battery_policy.c/h`：不依赖 QMK 的电池滤波、低电确认与充满锁存纯逻辑；`tests/firmware/test_battery_policy.c` 覆盖其边界。
- `hs/power_policy.c/h`：不依赖 QMK 的调光/关灯档位、低电状态机与充电提示纯逻辑；`tests/firmware/test_power_policy.c` 覆盖其边界。
- `hs/indicators.c/h`：Caps/Num/Scroll/Win、侧灯状态提示、电量条和连接提示。
- `hs/keys.c/h`：短按键过滤（`pre_process_record_kb`）、`process_record_user` 与按键初始化。
- `hs/rgb.c/h`：持久侧灯模式（当前只保存模式）、灯效选择、RGB 录制集成与 `no_record_fg` 共享标记；持久侧灯逻辑用 `#ifdef RGBLIGHT_ENABLE` 隔离，避免覆盖主键灯效。
- `hs/wireless.c` + `hs/wireless_glue.h` + `hs/wireless_internal.h`：无线 base glue（`post_init_timer`/`state`/`linker_ok`、`wireless_post_task`）；`wireless_mode.c` 模式检测/扫描，`wireless_blink.c` 闪烁与睡眠节拍，`wireless_keys.c` 长按配对与 `process_record_wls`，`wireless_sleep.c` `lpwr_*` 钩子与 `hs_set_sleep_state`，`wireless_indicator.c` WLS/连接指示灯。
- `hs/via.c/h`、`hs/store.c/h`、`hs/layers.h`：VIA 分发、设置/录制存储和图层定义。
- `hs/hs.mk` 列出全部 `hs/*.c`（`rgb_record/rgb_record.mk` 同理）；新增源文件必须同步加入 `SRC +=`。
- `rgb_record/`：按键 RGB 录制与 `RGBR_PLAY` 预览；共 4 个通道，默认快捷键只使用前 3 个，第 4 个为预留。
- `rgb_matrix_user.inc`：`HS_*` 自定义灯效实现；实际生效顺序会影响已保存的灯效编号。键位和 `keyboard.json` 使用 `EF_*` 键码，C 实现使用 `HS_*`，不要混用。
- RGB 控制键位使用新基座的 `UG_*` 键码；旧 `RGB_*` 已迁移为 `UG_*`，改 keymap 时不要写回旧键码。
- 根目录 `README.md`、`快捷键说明.md` 是用户文档；`keyboards/.../readme.md` 是 QMK 模板，行为文档不要只改后者。

## 上位机（host/）

- `host/` 是严格只读监控：唯一对键盘的请求是 VIA raw HID GET `0x22`，并接收 `0xE0` 状态事件；不改键、不写键盘配置，配置仍由 VIA 完成。协议、心跳、Tauri 命令清单见 `host/README.md`。
- `host/src/lib/api.ts` 是唯一 Tauri invoke 入口；CI 会 grep 禁止写命令名（见上方验证命令），Rust `command_surface_is_read_only` 测试也锁定命令面。新命令只能读状态或写本机内存/JSON，不能发 HID 写。
- 前端为 Tauri 2 + React 19 + Vite + TypeScript strict + Tailwind CSS 4 + shadcn/ui（Radix 底层）；组件源码在 `host/src/components/ui/`（`alert`/`badge`/`button`/`card`/`dialog`/`separator`/`sonner`/`switch`/`toggle-group`/`tooltip`），`cn` 在 `host/src/lib/utils.ts`。`host/components.json` 为 `radix-nova`，`@/*` → `host/src/*` 同时配置在 `vite.config.ts`、`vitest.config.ts` 与 `tsconfig.app.json`。
- 外观偏好（主题模式/主色/纯黑）由 `host/src/theme/ThemeProvider.tsx` 维护并写入 `localStorage` 的 `rk98pro-monitor.ui.v1`；这是纯客户端状态，不新增 Tauri 命令、不写键盘。Toast 统一走 Sonner（`store/ui.ts` 的 `pushToast` 映射到 `toast.success`/`toast.error`/`toast`），不再新增自绘 Toast。
- 主窗口 `decorations: false`、初始 980×700、最小 420×560；`host/src/components/TitleBar.tsx` 自绘 32px 标题栏并调用 `close()` 复用 Rust 关闭到托盘逻辑。`host/src-tauri/capabilities/default.json` 仅增加标题栏所需窗口权限（拖拽/最小化/最大化切换/关闭/`isMaximized`/置顶），不要扩大权限面。
- `host/src/components/AppShell.tsx` 提供三档响应式导航（>840px 展开侧栏、601–840px 图标栏、≤600px 底部 Dock）与 `/`、`/battery`、`/appearance` 路由；改断点或路由需同步 `host/README.md`、Playwright 用例，并保持 420×560 无横向溢出。
- `host/src-tauri/tauri.conf.json` 的 `bundle.shortDescription`/`longDescription` 不得出现配置键盘/电源/侧灯/键位的表述，`check_constraints.py` 会校验只读定位。
- 状态快照版本当前为 `1`（23 字节），上位机只接受 `1`；固件与上位机需配套升级，不能只升一端。

## 兼容性红线

- EEPROM 布局或灯效顺序变化必须递增 `config.h` 的 `HS_SETTINGS_VERSION`。包括 `hs_settings_t` / `hs_power_t` 字段、`EECONFIG_*_SIZE`、`RGBREC_CHANNEL_NUM`、`keyboard.json` 启用的内置灯效集合、`rgb_matrix_user.inc` 的实际生效顺序。`scripts/check_constraints.py` 会强制检查；版本不符会让用户升级后恢复默认设置。
- `EECONFIG_USER_DATA_VERSION` 由 `HS_SETTINGS_VERSION` 和 `EECONFIG_USER_DATA_SIZE` 自动拼接，不要手改；只改版本号或 `EECONFIG_*_SIZE`。
- `keyboard.json` 的 `keycodes` 按位置映射到 `QK_KB_n`：只能追加到末尾，不能删除或重排；`rk98pro_us_triple_mode.json` 的 `customKeycodes` 数量必须一致、顺序按位置对应。VIA 中的 `name`/`title` 只是显示文本，改显示名不影响键码。
- 改 `keyboard.json` 的 `usb.vid`/`pid` 要同步 `rk98pro_us_triple_mode.json` 的 `vendorId`/`productId`；`validate_via_json.py` 会检查。
- `hs/wireless_glue.h` 的 `enum via_custom_defined_id` 是外部工具 ABI：已有数值不可修改或复用，只能追加；`0x01` 是已废弃的旧上位机 RPC，`0x10`–`0x21` 为 VIA 控件，`0x22` 为只读状态。
- 内置灯效只由 `keyboard.json` 的 `rgb_matrix.animations` 控制；自定义灯效还要同步 `config.h` 的 `ENABLE_RGB_MATRIX_*` 与 `rgb_matrix_user.inc` 的 `RGB_MATRIX_EFFECT`。两者都会改变 VIA 灯效下拉框编号，增删/排序后要同步值（从 0 连续递增，数量为 `1 + 内置灯效数 + 自定义灯效数`，自定义含 `RGBR_PLAY`）并递增 `HS_SETTINGS_VERSION`。
- `keyboard.json` 的 `debounce` 固定为 10ms；`rgb_record.c` 的 `rgbmatrix_buff` 只能引用 `keyboard.json` 已启用的灯效。
- `QK_BOOT` 软复位只允许 `bootloader_jump()`，不要恢复旧版的 `eeconfig_disable()`，否则会清空用户设置。
- EEPROM 写入保持单次持久化：批量修改用 `*_noeeprom` 接口，最后只写一次，避免写放大。

## 版本与发布

- 发版时同步产品版本：`keyboard.json` 的 `version`、`config.h` 的 `HS_FIRMWARE_VERSION_*`、`host/package.json`、`host/src-tauri/Cargo.toml`（`tauri.conf.json` 若含 `version` 也需一致）；`scripts/check_constraints.py` 校验这些位置一致，`CHANGELOG.md`、`README.md`、`host/README.md`、`RELEASE_NOTES.md` 需人工同步。
- `HS_SETTINGS_VERSION` 和 `HS_STATUS_SNAPSHOT_VERSION` 是兼容性版本，不随产品版本递增；前者只在 EEPROM 布局变化时递增，后者只在状态快照字段或事件格式变化时递增。
- 状态快照字段、事件格式或协议常量变化时，必须同步更新 C/Rust/TS 三端与 `scripts/check_status_protocol.py` 的期望表；该脚本校验布局、关键赋值、事件与各端字段映射。
- 发布产物是 `royalkludge_rk98pro_us_triple_mode_default.bin` 和 `rk98pro_us_triple_mode.json`，以及 Windows / Linux 的 x64、ARM64 上位机安装包；推送 `v*` tag 会触发 Release，正文取自 `RELEASE_NOTES.md`。普通 push 只跑校验、测试和固件编译，不生成桌面安装包。
- Linux deb/rpm 安装包必须包含 `/usr/lib/udev/rules.d/99-rk98pro.rules`；`tauri.conf.json` 的 `bundle.linux.deb.files` / `rpm.files` 负责映射，CI 用 `dpkg-deb -c` 和 `rpm -qpl` 校验。
- `*.bin`、`*.hex`、`*.uf2`、`*.elf` 已被 `.gitignore` 忽略；根目录同名产物是本地文件，不要提交。
- 用户可见的快捷键或行为变化需同步 `README.md` 与 `快捷键说明.md`；文档和代码注释保持中文。
