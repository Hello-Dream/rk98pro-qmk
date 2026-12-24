# Tasks

## 1. 侧灯 RGB Matrix 映射

- [x] 1.1 在 `keyboard.json` 的 `rgb_matrix.layout` 末尾追加 6 个无 `matrix` 字段的侧灯条目（flags=2，左右两侧分布），并静态核对 `rgb_matrix.layout` 共 106 项、键灯索引 0–99 保持不变；验证：JSON 可解析且脚本统计条目数为 106，新增条目均不重复映射矩阵坐标。
- [x] 1.2 统一 `hs/indicators.c` 与 `rgb_record/rgb_rgblight.c` 的侧灯索引计算并补充注释，使侧灯映射到 100–105；验证：源码检索确认状态渲染只写 `RGB_MATRIX_LED_COUNT - RGBLED_NUM + i` 且不再命中 94–99，编译期无越界警告。
- [x] 1.3 调整 `rgb_record/rgb_record.c` 的 `rgbrec_play()`，对无矩阵映射的侧灯索引跳过或置黑，避免退出预览后侧灯残留最后状态色；验证：代码检查确认 `0xFFFF` 索引处理覆盖 106 颗 LED，不再复用旧颜色。
- [ ] 1.4 在具备硬件的环境核对 6 颗侧灯实际点亮顺序、状态提示与键灯互不干扰；验证：充电/连接/低电提示只亮侧灯，ESC/F1–F5 键灯显示正常灯效；若物理顺序与假设不符，调整追加条目顺序/坐标后复测。

## 2. 电源与电池策略

- [x] 2.1 修复 `hs/battery_policy.c` 的 `battery_full_update()`，解除充满锁存时清零 `full_since_ms`；验证：在 `tests/firmware/test_battery_policy.c` 新增“充满→低于迟滞→再次充满需重新稳定”用例并运行通过。
- [x] 2.2 调整 `hs/indicators.c` 的 `hs_bat_indicators_task()`：将 3% 过放保护与 `low_bat_level` 解耦并增加 `hs_session_lower_sleep()` 一次性防重入；验证：代码走查确认 `Off` 下 3% 仍进入 20 秒保护深睡流程、休眠延迟时不重复计时，且 `tests/firmware/test_power_policy.c` 补充/通过 `low_bat_level=0` 无警告/cap 断言。
- [x] 2.3 在 `hs/power.c` 中用 `#ifdef RGBLIGHT_ENABLE` 隔离全部侧灯快照/恢复/调光/关灯/低电 cap 分支与侧灯静态变量；验证：`rgbrec` 之外的 `rgblight_` 引用均位于条件编译内，`RGBLIGHT_ENABLE=false` 构建无未使用变量警告，且低电解除后恢复路径只写 `hs_saved_rgb_hsv`。
- [x] 2.4 修复 `hs_power_task()` 首次设备模式基线同步（初始化分支更新 `hs_last_devs`）；验证：代码走查确认首轮仅记录基线，启动/复位后的模式扫描不再触发 `HS_STATUS_CONNECT` 侧灯提示。
- [x] 2.5 更新 `README.md`、`快捷键说明.md` 中 `Low Battery Warning = Off` 与低电保护说明，明确 `Off` 关闭提示和亮度限制但保留 3% 过放保护；验证：文档检索确认表述与代码行为一致且无“Off 关闭保护”的歧义。

## 3. EEPROM 存储一致性

- [x] 3.1 在 `config.h` 与 `hs/store.h` 更新 RGB 录制头布局为 12 字节分通道 CRC（4×uint16），将 `HS_SETTINGS_VERSION` 递增为 2，并加入通道大小对齐/结构体尺寸静态断言；验证：`HS_RGBREC_HEADER_SIZE`、`HS_RGBREC_DATA_SIZE`、`EECONFIG_USER_DATA_SIZE` 计算一致，结构体静态断言通过编译检查。
- [x] 3.2 实现 `hs/store.c` 分通道 CRC 提交（基础头→dirty 数据块→通道 CRC）、逐通道启动校验与单通道默认恢复，并确保仅 RGB 块损坏不调用 `dynamic_keymap_reset()`、仅设置块失效时置 `hs_store_reset_occurred()`；验证：代码走查覆盖单通道损坏/全块损坏/设置块损坏三条路径，且 `hs_store_rgb_crc()` 调用点已处理或移除。
- [x] 3.3 在 `hs/store.c/h` 增加内部通道复制接口 `hs_store_rgb_copy()` 并在 `rgb_record/rgb_record.c` 使用，清空通道使用文件级静态零缓冲，移除 912 字节局部数组；验证：代码检索确认录制清空/复制路径不再出现 912 字节栈数组。
- [x] 3.4 更新 `README.md` 的 EEPROM 设置版本表与升级说明、`CHANGELOG.md` 记录 `HS_SETTINGS_VERSION` 1→2 的首次升级恢复默认行为；验证：文档版本号与实际 `config.h` 一致，并按 AGENTS 说明升级/回退影响。
- [x] 3.5 运行 `python scripts/check_status_protocol.py` 与 `python scripts/validate_via_json.py`，确认状态快照 v1、VIA 定义未被存储变更破坏；验证：两条脚本均输出校验通过且无协议字段变更。

## 4. RGB 录制行为

- [x] 4.1 修复 `rgb_record/rgb_record.c` 的 `find_index()` 与 `record_color_hsv()`：不在常用表中的灯效不再回退槽位 0，读取到 `>= temp` 的旧槽位索引时归一化并继续循环，未知灯效按当前 HSV 推导下一档且不写 `rgbrec_hsv`；验证：静态走查覆盖自定义灯效→`CYCLE_LEFT_RIGHT` 与旧槽位值为 6 两条路径，确认调色不会返回永久 `0xFF`。
- [x] 4.2 在 `hs/rgb.c` 增加录制入口可见性辅助并接入 `hs_rgbrec_switch_channel()`、`hs_rgbrec_toggle_record()`、`hs_rgbrec_clear_current()`、`hs_rgbrec_copy_next()` 与 `RP_END` 启动分支，确保背光/矩阵关闭时能进入 `RGBR_PLAY` 预览并允许 `RP_END` 开始录制；验证：代码走查确认各入口先启用矩阵与 LED 供电，退出预览仍恢复 `last_rgb_mode`。
- [x] 4.3 为 `rgbrec_register_record()` 增加矩阵行列边界检查并防御 `cycle_rgb_next_color()` 越界；验证：代码走查确认越界坐标在任何缓冲区写入前返回，正常录制按键仍按原逻辑改色。
- [ ] 4.4 运行或安排固件构建检查（`python scripts/check_constraints.py --base origin/main --strict`，以及可用环境下的 QMK 编译/CI 构建），确认录制、灯光与供电模块无编译错误或警告；验证：约束脚本通过且构建日志无新增错误/警告。

## 5. 上位机监控与图标

- [x] 5.1 修复 `host/src-tauri/src/icon.rs` 满电填充边界（`7 .. 7 + fill_width - 1`），并抽出填充边界计算供单元测试覆盖 0/50/100% 边界；验证：`cargo test --locked --manifest-path host/src-tauri/Cargo.toml` 中相关单测通过且 100% 右边界不超过 22。
- [x] 5.2 为 `host/src-tauri/src/wpm.rs` 增加按传入时间窗口过滤的 `snapshot_at(now)`，`MonitorState::wpm_snapshot()` 传入 `now_epoch()`，离线超过 5 分钟后 `average5m == 0` 且 `samples` 为空；验证：新增/更新 Rust 单测覆盖窗口内样本保留、超窗口样本清空与离线当前值归零，`cargo test --locked --manifest-path host/src-tauri/Cargo.toml` 通过。
- [x] 5.3 如 `host/README.md` 有 WPM/托盘行为描述需同步补充离线窗口说明；验证：文档与实现一致且后续 lint/typecheck 不受影响。

## 6. 集成验证

- [ ] 6.1 按仓库 AGENTS.md 执行完整提交前校验：`python scripts/check_status_protocol.py`、`python scripts/check_constraints.py --base origin/main --strict`、`python scripts/validate_via_json.py`、`git diff --check`、固件策略主机测试、`pnpm lint/typecheck/test/build`、`cargo fmt --check`、`cargo clippy --locked --all-targets -- -D warnings`、`cargo test --locked`；验证：全部命令成功退出。
- [x] 6.2 检查 `git status` 仅包含本变更相关源码、测试与文档改动，确认没有意外修改生成产物、日志或临时文件；验证：差异文件清单与 proposal Impact 范围一致。
