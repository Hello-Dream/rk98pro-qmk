# Proposal

## Why

对固件与上位机实现做静态审查后，确认了 12 个可复现或可从代码路径直接推导的问题，覆盖侧灯映射、低电保护语义、电源恢复、EEPROM 落盘一致性、RGB 录制状态机、无线/键盘状态初始化以及上位机展示逻辑。这些问题会导致侧灯提示落到错误 LED、低电保护被关闭、掉电清空键位、灯效调色卡死、录制预览失效或状态显示失真，应在下一次发布前修复并补齐回归验证。

本变更的 12 项均已按代码、QMK 基座语义和用户文档逐项确认；仅侧灯物理链路顺序、EEPROM 版本升级的首次启动复位属于需要在实现与验收中明确记录的假设/兼容性影响。

## What Changes

- 修复侧灯状态提示索引：在 `keyboard.json` 的 `rgb_matrix.layout` 末尾补齐 6 颗侧灯条目，使 `RGB_MATRIX_LED_COUNT` 与实际 106 颗 WS2812 一致，并统一侧灯索引计算，避免覆盖 ESC/F1–F5 键灯。
- 拆分低电提示与低电保护：`Low Battery Warning = Off` 只关闭侧灯提示与亮度限制，3% 过放保护深睡始终生效；`Off` 时不再触发低电状态提示。
- 隔离 `RGBLIGHT_ENABLE=false` 下的 `rgblight_*` 宏，避免侧灯快照/恢复分支把主键矩阵亮度写回低电 cap 值。
- 改进 RGB 录制存储一致性与恢复粒度：RGB 块改为按通道校验/提交并更新 EEPROM 布局版本（**BREAKING**：`HS_SETTINGS_VERSION` 递增，升级后首次启动按既有版本规则恢复默认设置），同时仅在设置块损坏时重置动态键位，RGB 块损坏只恢复对应通道默认数据。
- 修复电池充满锁存状态机：解除锁存时清零 `full_since_ms`，重新充满必须重新满足稳定时间窗口，并补充主机侧测试。
- 修复 RGB 录制调色槽位冲突：自定义灯效不再回退占用 `CYCLE_LEFT_RIGHT` 槽位，6 档灯效在越界槽位状态下仍可正常循环。
- 修复 `hs_power_task()` 首次启动基线同步，避免启动/复位后的模式扫描被误报为用户切换通道。
- 修复背光关闭时 RGB 录制预览与 `RP_END` 无法进入的问题，让录制入口与灯效选择一样确保矩阵可见。
- 防止低电保护 20 秒倒计时在休眠被延迟时重复触发。
- 为 `rgbrec_register_record()` 增加矩阵坐标边界检查，并移除录制清空/复制路径上的大栈数组。
- 上位机：修正托盘电池图标满电填充越界一列；让 WPM 统计在离线后按 5 分钟窗口过滤过期样本。
- 同步更新用户文档中低电保护/提示语义、EEPROM 设置版本说明与变更记录。

## Capabilities

### New Capabilities

- `firmware-lighting`: 侧灯 LED 在 RGB Matrix 中的可寻址映射与状态提示渲染行为。
- `firmware-power`: 低电提示/过放保护语义、空闲恢复、充满锁存稳定窗口与无线设备模式基线初始化。
- `firmware-storage`: 自定义设置与 RGB 录制数据的校验、提交粒度和损坏恢复行为。
- `firmware-rgb-record`: RGB 录制预览进入条件、HSV 槽位映射、录制输入边界与内存使用安全。
- `host-monitor`: 只读上位机的托盘图标绘制与 WPM 离线窗口行为。

### Modified Capabilities

（无已落库主规范；全部行为通过上述新能力描述。）

## Impact

- 固件：`keyboards/royalkludge/rk98pro_us_triple_mode/keyboard.json`、`config.h`、`hs/indicators.c`、`hs/power.c`、`hs/power_policy.c/h`、`hs/store.c/h`、`hs/battery_policy.c`、`rgb_record/rgb_record.c/h`、`rgb_record/rgb_rgblight.c`、`tests/firmware/test_battery_policy.c`、`tests/firmware/test_power_policy.c`。
- 兼容性：`HS_SETTINGS_VERSION` 从 1 递增到 2，`HS_RGBREC_*` 布局与 `EECONFIG_USER_DATA_SIZE` 同步更新；升级后首次启动按既有机制恢复默认设置/键位。状态快照协议不变。
- 上位机：`host/src-tauri/src/icon.rs`、`host/src-tauri/src/wpm.rs`。
- 文档：`README.md`、`快捷键说明.md`、`host/README.md`（如涉及）、`CHANGELOG.md`、`RELEASE_NOTES.md`（发版时）。
- 校验：现有 `scripts/check_constraints.py`、`scripts/check_status_protocol.py`、`scripts/validate_via_json.py` 需继续通过；新增/更新策略单测与 Rust 单测。
