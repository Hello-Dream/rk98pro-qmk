# Design

## Context

本变更对应 2026-12-24 代码审查确认的 12 个问题，需求见 proposal.md 与 `specs/`。固件基于固定的 QMK 基座 `f5db962110615fd263c3ebf9f0402e7c2b08fbe4`，当前约束如下：

- `keyboard.json` 的 `rgb_matrix.layout` 只有 100 个键灯条目，`RGB_MATRIX_LED_COUNT = 100`；WS2812 驱动的 `WS2812_LED_COUNT` 等于 `RGB_MATRIX_LED_COUNT`。QMK 的 `rgb_matrix.layout` 条目允许省略 `matrix` 字段，生成 `g_led_config` 时保留为 `NO_LED` 并计入 LED 总数。
- `features.rgblight = false` 时，QMK 的 `rgb_matrix.h` 会把 `rgblight_*` 宏映射到 `rgb_matrix_*`；`hs/rgb.c` 已按此隔离，`hs/power.c` 未隔离。
- `rgb_matrix_mode_eeprom_helper()` 在 `rgb_matrix_config.enable == 0` 时直接返回；录制入口当前未先启用矩阵。
- EEPROM 使用 QMK wear leveling 驱动，写入以最多 5 字节的日志项分多次落盘，920 字节级别的多块更新无法保证原子性；当前 RGB 块只有一个全局 CRC。
- `hs_battery_policy` 与 `hs_power_policy` 是可在主机侧编译测试的纯 C 逻辑，不依赖 QMK 头文件。
- 状态快照协议固定为 23 字节 v1；本次不改快照字段、事件格式或 VIA ABI。
- `HS_SETTINGS_VERSION` 只在 EEPROM 布局变化时递增；本次 RGB 记录头改为分通道校验，需要从 1 递增到 2。

## Goals / Non-Goals

**Goals:**
- 修复全部 12 个已确认问题，并为可在主机侧验证的逻辑补充测试。
- 保持 0–99 键灯索引、VIA 自定义 ID、状态快照 v1、键位/灯效键码顺序不变。
- 明确处理升级到新 EEPROM 布局版本时的默认初始化行为，并同步文档。
- 保持固件单次持久化写入原则与低电保护安全性。

**Non-Goals:**
- 不启用独立 `RGBLIGHT_ENABLE` 侧灯驱动，不改变 `Lighting → Side Light` 仅保存模式的现有定位。
- 不调整无线模块协议、`linker/wireless/` 发送状态机或电源管理器整体架构。
- 不新增上位机对键盘的写命令，不改变 Tauri 只读命令面。
- 不调整 `keyboard.json` 的键位布局、VIA JSON 或状态快照字段。

## Decisions

### 1. 侧灯通过追加 6 个 RGB Matrix LED 条目实现（问题 1）

在 `keyboard.json` 的 `rgb_matrix.layout` 末尾追加 6 个不带 `matrix` 字段的条目，`flags` 使用 `2`（underlgow），坐标放在键盘左右两侧边缘（每侧 3 颗，按 y 轴分布），使 `RGB_MATRIX_LED_COUNT` 变为 106。QMK 代码生成会把无 `matrix` 条目计入 `g_led_config.point/flags` 并在 `matrix_co` 保持 `NO_LED`，因此：

- 现有键灯索引 0–99 不变，`HS_RGB_BLINK_INDEX_*`、电量条索引 64–73 和 VIA 映射不变。
- `RGB_MATRIX_LED_COUNT - RGBLED_NUM + i` 从 94–99 变为 100–105，侧灯状态渲染不再覆盖 ESC/F1–F5 键灯。
- `hs/indicators.c` 与 `rgb_rgblight.c` 统一使用该索引公式；`rgbrec_play()` 对无矩阵映射的侧灯索引跳过或置黑，避免录制预览残留状态色。

备选：只改状态渲染索引而不增加布局条目（不可行，因为驱动只输出 100 帧且 94–99 被键灯占用）；启用独立 `RGBLIGHT_ENABLE` 驱动（超出范围且与当前“仅保存模式”定位冲突）。
假设：物理链路顺序为 100 颗键灯后追加 6 颗侧灯；实现后需上机确认侧灯亮起且键灯不被覆盖。

### 2. 低电提示设置与过放保护解耦（问题 2）

保留 `power_policy_low_bat_update()` 在 `low_bat_level == 0` 时关闭低电状态机、不返回 `WARN`/`APPLY_CAP` 的行为，对应文档“Off 同时关闭低电提示与亮度限制”。

修改 `hs/indicators.c` 的 `hs_bat_indicators_task()`：把 3% 过放保护判断从“低电阈值分支内部”移到充电/充满判断之后的独立分支，条件是 `battery != 0xFF && hs_battery_low_confirmed()`，不再依赖 `hs_power.low_bat_level > 0`；仅在该分支执行 20 秒倒计时、清键、置 `lower_sleep`、发送 USB 命令与 `lpwr_set_timeout_manual(true)`。低电阈值 `low_bat_level` 仍只影响亮度 cap 与普通低电提示。

保护流程增加一次性守卫：当 `hs_session_lower_sleep()` 已为 true 时不再启动/重置 20 秒计时，也不重复执行保护动作；`hs_bat_indicators_task()` 在充电/充满或电量恢复分支清空计时状态。`hs_power_task()` 中 3% 确认后的红色闪烁状态提示属于保护提示，保留显示；`low_bat_level == 0` 时不再因普通阈值触发 `WARN` 或 cap。文档同步写明 `Off` 关闭提示和亮度限制，但不关闭 3% 过放保护。

### 3. `power.c` 侧灯逻辑按 `RGBLIGHT_ENABLE` 隔离（问题 3）

在 `hs/power.c` 中把 `hs_saved_side_enabled/hsv`、`hs_low_bat_side_capped`、`hs_low_bat_saved_side_val` 及相关快照/恢复/调光/关灯/低电 cap 分支全部置于 `#ifdef RGBLIGHT_ENABLE` 下；未启用时主键矩阵恢复只走 `hs_saved_rgb_*` 路径，不再通过宏映射重复写 `rgb_matrix_*`，从而消除低电 cap 清除后 `hs_saved_side_hsv` 旧值覆盖恢复亮度的问题。`RGBLIGHT_ENABLE` 启用时保持原侧灯行为。

### 4. RGB 录制块改为分通道头与分通道 CRC（问题 4）

EEPROM 布局变更：

- `HS_SETTINGS_VERSION` 从 1 递增到 2（兼容红线要求）。
- `HS_RGBREC_HEADER_SIZE` 从 8 改为 12；`hs_rgbrec_blob_t` 改为 `magic(2) + version(1) + reserved(1) + crc[4](8)`，后接 912 字节通道数据；`HS_RGBREC_DATA_SIZE` 不变（4 × 228 字节），`EECONFIG_USER_DATA_SIZE` 自动随 `config.h` 宏变为 40 + 12 + 912 = 964。
- 每个通道占 228 字节，228 是 4 的倍数；静态断言约束 `HS_RGBREC_DATA_SIZE % (RGBREC_CHANNEL_NUM * HS_RGB_CHUNK) == 0`。

提交逻辑：

- 每个通道的 CRC16 覆盖该通道 228 字节数据。
- `hs_store_rgb_commit()` 先写入 4 字节基础头（magic/version/reserved），随后对每个存在 dirty 块的通道：写该通道 dirty 的 4 字节数据块，最后写该通道的 2 字节 CRC。掉电发生在通道数据写入过程中时，该通道旧 CRC 与部分新数据不匹配，只使该通道失效；其他通道及其 CRC 不受影响。CRC 2 字节更新落在 wear leveling 的单个日志项内，可作为通道提交完成标记。
- `hs_store_init()` 读出头部后逐通道读取数据并校验 CRC：通过校验的通道保留；失败的通道用 `rgbrec_default_effects[channel]` 恢复并标记 dirty，随后提交修复。头部 magic/version 不匹配时才恢复全部通道默认值。
- 只有设置块校验失败时才执行 `dynamic_keymap_reset()` 与设置默认恢复；仅 RGB 块校验失败时不再调用 `dynamic_keymap_reset()`。`hs_store_reset_occurred()` 仅在设置块失效或显式复位时置位，避免 RGB 修复触发设置重刷与无线模式重写。
- `hs_store_rgb_defaults()` 保留为全部通道默认恢复；新增单通道默认恢复内部路径供初始化修复使用。`hs_store_rgb_crc()` 如无外部使用则删除或改为按通道查询；实现前用全仓搜索确认调用点。

备选：保持 8 字节头并把整个块一次写入（wear leveling 实际按 5 字节日志项拆分，不原子）；保留全局 CRC 并只修改顺序（仍无法局部恢复）。因此选择分通道 CRC + 版本递增，接受首次升级恢复默认设置这一兼容性代价。

### 5. 电池充满锁存状态机修复（问题 5）

`battery_full_update()` 在 `latched && (filtered == 0xFF || filtered < full_hysteresis)` 解除锁存时同时清零 `full_since_ms`，使再次满足 `full_signal && filtered >= full_min` 时重新从当前时间开始累计稳定窗口。`tests/firmware/test_battery_policy.c` 增加“充满→低于迟滞→再次充满”场景，验证稳定窗口未满足前不锁存、满足后才锁存。

### 6. RGB 录制调色槽位与入口可见性（问题 6、8、10）

**槽位映射**：`find_index()` 保持对 `rgbmatrix_buff` 中 16 个常用灯效返回槽位索引；对不在表中的灯效返回 `LASET_MOD_NO`（0xFF）而不是 0。`record_color_hsv()`：

- 合法槽位：读取保存索引；若索引 `>= temp`（例如旧版本遗留的 6 写入六档模式的槽位 0），先归一化为 `temp - 1` 再按 `(index + 1) % temp` 前进并写回槽位，保证六档灯效不会卡死。
- 不在常用表中的灯效：根据当前 `rgb_matrix_get_hsv()` 在 `rgb_hsvs[0..temp)` 中查找当前颜色档位，计算下一档并直接设置 HSV，不写任何 `rgbrec_hsv` 槽位；找不到时按下一档为 0 处理。`record_rgbmatrix_increase()` 仍先切换到常用灯效后再读取对应槽位，路径不受影响。

**入口可见性**：在 `hs/rgb.c` 增加内部辅助 `hs_rgbrec_ensure_visible()`：调用 `hs_power_rgb_user_enabled()`、`rgb_matrix_enable_noeeprom()`，并在需要时通过 `hs_led_power_update()` 打开 LED 供电。`hs_rgbrec_switch_channel()`、`hs_rgbrec_toggle_record()`、`hs_rgbrec_clear_current()`、`hs_rgbrec_copy_next()` 在操作前调用该辅助；`key_handlers.c` 的 `RP_END` 启动录制分支复用同一逻辑（可改为调用 `hs_rgbrec_toggle_record()` 或导出辅助），确保背光总开关/矩阵关闭时预览可见且 `RP_END` 不被模式检查拒绝。进入录制/预览可能把背光总开关置为开启（与亮度/灯效键一致），并在 `hs_settings` 中按既有 500ms 防抖持久化。

**输入边界与栈**：`rgbrec_register_record()` 在写入前检查 `row < MATRIX_ROWS && col < MATRIX_COLS`，不满足直接返回 false；`cycle_rgb_next_color()` 同样防御。清空使用文件级静态全零缓冲调用 `hs_store_rgb_write`；复制在 `store.c` 新增内部 `hs_store_rgb_copy(dst_offset, src_offset, size)` 直接在 `hs_rgb_blob.data` 上 `memmove` 并标记 dirty，再 `hs_store_rgb_commit()`，移除 912 字节局部数组。

### 7. 电源任务首次模式基线与保护防重入（问题 7、9）

- `hs_power_task()` 的 `!hs_power_devs_initialized` 分支补 `hs_last_devs = devs;`，使首轮直接同步，而非只置标志。
- `hs_bat_indicators_task()` 保护倒计时使用 `if (!hs_session_lower_sleep() && battery_process_time ...)` 结构：20 秒到期设置 `lower_sleep` 后立即停止重入；后续主循环只保持保护深睡已请求状态，不再重新计时、调用 `hs_bat_show()` 或重复发送 USB 模式命令。充电/充满分支继续将 `battery_process_time = 0`，允许充电恢复后重新具备保护能力。

### 8. 上位机托盘图标与 WPM 窗口（问题 11、12）

- `host/src-tauri/src/icon.rs`：内框坐标为 `x=7..22`，填充改为 `fill_rect(&mut pixels, 7, 12, 7 + fill_width - 1, 19, level_color(status))`；抽出填充边界计算辅助函数并增加 Rust 单测（若 `Image` 无法直接读取像素，则至少测试边界计算函数，确保 100% 时右边界为 22）。
- `host/src-tauri/src/wpm.rs`：`WpmTracker` 增加基于传入时间戳的窗口过滤（`snapshot_at(now)`），统计和返回的 `samples` 只包含 `t + WINDOW_SECONDS >= now` 的样本；`average5m` 仅用窗口内非零样本计算，无样本时为 0。`MonitorState::wpm_snapshot()` 调用时传入 `now_epoch()`；`mark_offline()` 仍把当前 WPM 置 0；`reset()` 不受影响。现有测试改为使用明确的 `now` 参数并新增“离线超过 5 分钟→空样本/平均 0”与“窗口内样本保留”用例。

## Risks / Trade-offs

- [侧灯物理链路顺序/坐标假设不成立] → 在 `keyboard.json` 追加条目后必须上机核对 6 颗侧灯实际点亮位置、键灯不受影响；若链路顺序不同，仅调整追加顺序或坐标，不改变索引公式与协议。
- [`HS_SETTINGS_VERSION` 从 1 升到 2 导致升级首次启动恢复默认设置与键位] → 符合 AGENTS 兼容性红线；在 README/CHANGELOG/CHANGELOG 说明升级行为，用户可在升级前记录 VIA 配置，升级后重新写入。
- [分通道 CRC 增加 EEPROM 数据区 4 字节] → `EECONFIG_USER_DATA_SIZE` 自动更新并加入静态断言，确保与 `EECONFIG_USER_DATA_VERSION` 一致；通过 `check_constraints.py` 校验。
- [新增 6 个 RGB Matrix LED 改变 `RGB_MATRIX_LED_COUNT` 与灯效空间分布] → 现有灯效对新增侧灯按坐标输出，需确认电量条/录制/自定义灯效显示符合预期；`rgbrec_led_map` 对 `NO_LED` 索引保持 `0xFFFF` 并跳过，不影响键灯录制。
- [WPM 过滤 API 变化影响既有测试] → 保留兼容的无参 `snapshot()`（按原逻辑返回全部样本）或统一更新所有调用点与测试；设计中优先统一使用 `snapshot_at(now)` 并更新测试，避免保留两套语义。
- [录制入口自动启用背光可能改变用户原有“关闭背光”状态] → 仅在用户主动进入录制通道/开始录制等操作时启用，与选择灯效键行为一致；文档说明。

## Migration Plan

1. 固件升级到本变更后首次启动：QMK 检测 `EECONFIG_USER_DATA_VERSION` 版本/大小变化，调用 `eeconfig_init_user_datablock()` → `hs_store_reset()`，按既有规则写入默认设置、默认 RGB 录制数据并重置动态键位。
2. 旧版本固件回退：新版本数据版本 2 对旧固件无效，旧固件同样会恢复默认设置；发布说明提示升级/回退均可能恢复默认配置。
3. 发布前运行现有协议/约束/VIA 校验、固件主机侧策略测试、Rust 单测与前端测试；发版时同步产品版本号与文档。
