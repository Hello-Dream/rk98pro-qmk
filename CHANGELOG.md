# 更新日志

本项目的版本号遵循 [语义化版本](https://semver.org/lang/zh-CN/)（SemVer），固件、VIA 定义与上位机版本号保持一致。

> [!NOTE]
> 自定义 EEPROM 设置（`hs_settings`、按键 RGB 录制、侧灯 HSV 槽位）带有版本号与 CRC。首次刷入或检测到版本/CRC 不符时，固件会恢复默认设置，并同步刷新 VIA 缓存，正常无需手动清空 EEPROM；降级或数据异常时仍可按 [README.md](README.md#upgrade-eeprom) 手动清空。

## [1.0.6] - 2026-12-24

### 测试版（v1.0.6-test.1）：代码审查问题修复

- 侧灯：在 `keyboard.json` 的 `rgb_matrix.layout` 末尾补齐 6 颗侧灯条目，`RGB_MATRIX_LED_COUNT` 变为 106，状态提示使用索引 100–105，不再覆盖 ESC/F1–F5 键灯。
- 电源：`Low Battery Warning = Off` 只关闭低电提示与亮度限制，3% 过放保护与 20 秒倒计时防重入独立保留；修复充满锁存解除后复满跳过稳定窗口、空闲恢复时侧灯快照覆盖主键亮度、首次启动模式基线误触发通道提示。
- 存储：RGB 录制块改为每通道 CRC16（头部 8→12 字节），单个通道损坏只恢复该通道；仅 RGB 块损坏不再重置动态键位。`HS_SETTINGS_VERSION` 由 1 递增到 2，`EECONFIG_USER_DATA_SIZE` 同步变为 964；升级后首次启动按既有规则恢复默认设置与键位。
- RGB 录制：修复自定义灯效与 `CYCLE_LEFT_RIGHT` 共用调色槽位导致六档调色卡死；录制入口在背光关闭时自动确保矩阵可见并允许 `RP_END` 启动；录制回调增加矩阵坐标边界检查，清空/复制通道移除 912 字节栈数组。
- 上位机：修复托盘电池图标满电填充覆盖右侧外框；WPM 统计离线超过 5 分钟后不再展示过期样本与旧平均值。
- 兼容性：固件、VIA 定义与上位机版本号统一为 `1.0.6`；状态快照版本保持 `1`（23 字节），VIA ID、键码顺序和灯效顺序不变；`HS_SETTINGS_VERSION` 由 1 递增到 2，从 v1.0.5 升级后首次启动会恢复默认设置与 VIA 键位一次。

## [1.0.5] - 2026-12-24

### 测试版（v1.0.5-test.1）：上位机界面重设计（shadcn/ui）

- 前端保留 Tauri 2 + React 19 + Vite + TypeScript strict + Tailwind CSS 4，引入 shadcn/ui（Radix 底层，`components.json` 为 `radix-nova`）与 Tailwind 4 CSS 变量主题；新增 `host/src/components/ui/` 组件层（`alert`/`badge`/`button`/`card`/`dialog`/`separator`/`sonner`/`switch`/`toggle-group`/`tooltip`）。
- 新增外观页（`/appearance`）：跟随系统/亮/暗主题、5 种主色预设（blue/teal/orange/pink/violet）与纯黑模式，偏好仅保存在本机 `localStorage`（key `rk98pro-monitor.ui.v1`），不新增 Tauri 命令、不写键盘。
- 重做状态页、电量页与通知设置对话框的视觉与布局；Toast 统一迁移到 Sonner，保留全部只读数据、文案、历史/WPM/通知行为。
- 新增 32px 自绘标题栏（置顶/最小化/最大化还原/关闭）与三档响应式导航（展开侧栏/图标栏/底部 Dock）；窗口隐藏原生标题栏、初始 980×700、最小 420×560，capability 仅增加所需窗口控制权限；关闭按钮继续走 Rust 关闭到托盘逻辑。
- 只读命令面、协议版本 1（23 字节快照）、Rust 监控核心、托盘/通知/历史持久化、Linux udev 规则与打包产物均保持不变；产品版本保持 1.0.5，测试版标签为 `v1.0.5-test.1`，稳定版仍为 `v1.0.5`。

### 2.4G 发送与卡键修复

- `wireless_send_nkro()` 移除发送队列的阻塞式等待，改为非阻塞地保留最新按键报告并在有空位/链路恢复后补发，避免 2.4G 模块/串口无响应时拖死主循环。
- 6KRO/NKRO 共用最新状态；链路恢复到 `CONNECTED` 时强制补发一次当前状态（无按键时为空报告），清理主机在断连期间残留的卡键。
- 断连重连命令增加节流和队列空位判断；周期电量/充电状态命令仅在链路就绪且队列空闲时下发，避免断连/弱信号时占满发送队列。
- 修复模块协议缓冲区容量不足、RAW 帧长度未校验和 `md_send_pkt()` 缺少长度上限的问题。

### 休眠唤醒修复

- STOP 模式清理 NVIC pending 中断时修正位运算笔误（`1UL << j`）。
- UART 唤醒统一进入正常唤醒流程，避免主循环被 UART 活动挡在休眠状态；低电保护的唤醒源限制保持原行为。

### 兼容性

- 固件、VIA 定义与上位机版本号统一为 `1.0.5`；上位机功能无变化，仅同步版本号。
- 不修改 EEPROM 布局、`HS_SETTINGS_VERSION`、`HS_STATUS_SNAPSHOT_VERSION`、VIA ID、键码顺序或灯效顺序；从 v1.0.4 升级无需手动清空 EEPROM。
- 本次修复不改变 2.4G 模块与接收器的配对算法；同办公室多套同型号设备仍建议区分接收器并避免同时进入配对。

## [1.0.4] - 2026-11-16

### 固件运行时状态封装

- `hs/indicators`、`hs/rgb`、`hs/wireless` 等模块的 `extern` 全局变量改为访问器函数，调用方不再直接读写共享状态。
- 状态灯、电量强制显示、无线指示、RGB 录制标记与侧灯模式分别由所属模块提供接口。
- 充电状态改用 `HS_CHARGING_DISCHARGING`、`HS_CHARGING_CHARGING`、`HS_CHARGING_FULL`、`HS_CHARGING_UNKNOWN` 命名常量，快照字节值不变。

### 协议契约校验

- 新增 `scripts/check_status_protocol.py`，校验 C 快照布局与关键赋值、raw HID 事件偏移、电池满电阈值、VIA `0x22` 分发，以及 Rust/TS 字段映射与充电降级逻辑。
- CI verify 任务与 AGENTS.md 提交前校验同步加入该脚本。

### 兼容性

- 固件、VIA 定义与上位机版本号统一为 `1.0.4`。
- 不改变键盘配置、状态快照协议、EEPROM 布局或现有用户设置；从 v1.0.3 升级无需手动清空 EEPROM。

## [1.0.3] - 2026-11-12

### 固件结构重构

- 板级文件 `rk98pro_us_triple_mode.c` 缩为 QMK hook 接线；GPIO/启动编排、设置、按键处理、会话与主循环分别迁入 `hs/board_init`、`hs/settings`、`hs/key_handlers`、`hs/session`、`hs/runtime`。
- `hs/wireless.c` 按职责拆为 `wireless_mode`、`wireless_blink`、`wireless_keys`、`wireless_sleep`、`wireless_indicator`，原文件只保留 base glue 与共享状态。
- `hs/power.c` 拆出 `power_config.c`（VIA 配置、默认值、睡眠超时）与 `power_report.c`（无线上报）；空闲调光/低电状态机仍留在 `power.c`，共享内部状态不变。
- 修复 `palcallback_cb` 中 `#ifdef` 与唤醒引脚不匹配的潜在编译问题；当前板型同时定义两个模式引脚，因此不影响现有行为。
- 不修改 EEPROM 布局、`HS_SETTINGS_VERSION`、`HS_STATUS_SNAPSHOT_VERSION`、VIA ID、键码顺序、灯效顺序或 `process_record_kb` 的调用链。

### 电源策略与测试

- 调光/关灯档位、低电状态机和充电提示抽取为 `hs/power_policy.c/h` 纯逻辑，新增 `tests/firmware/test_power_policy.c` 主机侧测试。
- CI 增加电源策略测试，与电池策略测试一起覆盖低电和空闲电源边界。

### 上位机

- 将原 `monitor.rs` 拆分为 `monitor/mod.rs`、`publisher.rs`、`runner.rs`、`tracker.rs`，行为与协议不变。
- 收敛 monitor 模块引用风格，减少重复的完整路径引用。

### 兼容性

- 固件、VIA 定义与上位机版本号统一为 `1.0.3`。
- 不改变键盘配置、状态快照协议、EEPROM 布局或现有用户设置；从 v1.0.2 升级无需手动清空 EEPROM。

## [1.0.2] - 2026-11-11

### 运行时与交付优化

- 固件状态检查改为自适应：最近 2 秒有状态 GET 时 250ms，否则 1 秒；托盘心跳期间不再固定 50ms 构建快照。
- 移除主循环中重复的电池采样调用，`hs_send_bat_status()` 内保留唯一采样点。
- `hs_power_set_config`、睡眠超时、侧灯模式、防连击和背光总开关增加“值未变不写 EEPROM”短路；同值侧灯仍重放硬件，同通道录制仍保留预览。
- 电池滤波、3% 停止阈值确认和充满锁存抽取为 `hs/battery_policy.c/h` 纯逻辑，新增 `tests/firmware/test_battery_policy.c` 主机侧测试。
- 上位机事件轮询改为聚焦 200ms、失焦/托盘 1 秒；`useStatus` 的 5 秒轮询改为 30 秒兜底，主路径仍是 `status-updated` 事件。
- 历史 JSON 改为内存更新 + 30 秒防抖落盘，正常退出时刷新，写入失败保留待写数据并延后重试。
- Linux deb/rpm 自动安装 `99-rk98pro.rules` 到 `/usr/lib/udev/rules.d/`；AppImage 文档给出手动安装步骤。
- 上位机新增只读 `get_monitor_error` 命令与 `monitor-error` 事件，区分钟不兼容、权限/udev、未找到设备和 HID 超时，并显示可操作提示。
- CI 增加 Rust `fmt`/`clippy`、Playwright e2e、固件策略测试和 tag/版本一致性校验；tag 构建也经过 `verify` 门禁。
- 不修改 EEPROM 布局、`HS_SETTINGS_VERSION`、`HS_STATUS_SNAPSHOT_VERSION`、VIA ID、键码顺序或灯效顺序。

### 测试版（v1.0.2-test.1）

- 上位机历史查询改为由后端 `history-updated` 事件驱动，历史未追加时不再随状态事件刷新。
- 托盘摘要增加去重缓存，状态摘要未变化时跳过菜单、tooltip 和电池图标重绘。
- WPM 统计查询回到 2 秒轮询，采样频率不变，当前值显示最多延迟 2 秒。
- 固件 RGB 录制预览建立 LED 索引到矩阵行列的查找表，移除每帧矩阵扫描。
- 不修改 EEPROM 布局、状态快照版本、VIA ID、键码顺序、灯效顺序或产品兼容版本。

## [1.0.1] - 2026-11-06

### 重新发布（版本模型精简）

- 产品版本保持 `1.0.1`；删除未使用的 `HS_HOST_PROTOCOL_VERSION` 和 `HS_STORE_LAYOUT`。
- 状态快照版本从 `3` 重置为 `1`，23 字节快照布局不变；后续快照字段或事件格式变化从 `2` 开始递增。
- 上位机只接受状态快照版本 `1`；快照版本 `3` 的旧固件需要同步更新，拒绝时会提示更新固件。
- 上位机主界面只显示固件版本，设置版本、快照版本和无线模块版本移到 tooltip；移除硬编码的 `Monitor 2.0`。
- 版本一致性校验覆盖 `keyboard.json`、`HS_FIRMWARE_VERSION_*`、`host/package.json` 和 `Cargo.toml`。

### 修复

- 修复关机重开后主键背光被侧灯恢复逻辑覆盖、变成单色常亮的问题；主键灯效、亮度、速度和颜色现在会跨重启保持。
- 修复自定义用户数据区版本标记未写入导致每次上电都恢复默认设置的问题；VIA 键位、宏、睡眠超时、防连击、背光开关、录制通道与按键 RGB 录制数据现在只在首次刷入或版本变化时初始化。
- 当前构建未启用独立侧灯驱动，`Lighting → Side Light` 仅保存模式值，不再影响主键灯效。

### 升级说明

- 升级到本版本后首次启动会执行一次默认恢复并写入有效版本标记；之后普通关机重开不再复位设置。

## [1.0.0] - 2026-11-06

首个版本，固件、VIA 定义与上位机版本号均为 `1.0.0`。

### 固件

- 三模连接：USB / 蓝牙 ×3 / 2.4G，支持无线配对、通道切换与状态提示。
- 98% 配列（100 键）RGB Matrix 背光 + 6 颗侧灯；20 个内置灯效、7 个自定义灯效与按键 RGB 录制。
- 6 层默认键位，Windows / macOS 双布局；VIA 改键、灯效、侧灯、电源与录制配置。
- 只读状态通道 `0x22`：23 字节快照、GET 续期 60 秒会话、raw HID 事件推送（`0xE0 0x01 len snapshot`）。
- 电量链路消抖与平滑：充电线 500ms、满电引脚 2s、原始电量 5 点中值 + EMA(1/4)。
- 充满判定要求稳定满电信号且平滑电量不低于 98%，拔线或低于 95% 时清除。
- 未知电量保持未知，不显示为 100%。
- 电源管理：空闲 30 秒调光、2 分钟关闭 RGB 与侧灯；低电 15% 限制亮度并提示；3% 进入保护深睡。
- 防连击短按键过滤（`Fn + Z`）、10ms 去抖、鼠标模式、动态宏与 Caps Word。
- 固件按 `hs/status`、`hs/power`、`hs/battery`、`hs/indicators`、`hs/keys`、`hs/rgb`、`hs/wireless`、`hs/via`、`hs/store` 模块拆分。
- VIA 自定义 ID `0x10`–`0x21`，与 `rk98pro_us_triple_mode.json` 配合使用。
- 首次刷入会初始化自定义设置、RGB 录制和动态键位，之后保持稳定。

### 上位机

- 只读仪表盘，展示电量/充电、模式/链路、电源阶段、层、锁定键、WPM、RGB/录制状态。
- 6 小时 / 24 小时 / 7 天电量历史，曲线平滑并在离线处断开。
- WPM 当前、峰值、5 分钟平均和 5 分钟曲线，统计保存在本机内存，可手动重置。
- 低电、充满、断连/重连桌面通知，可分别开关。
- 托盘提供电池图标、状态摘要、打开面板、立即刷新和退出。
- 只发送只读的 `GET 0x22`，不向键盘发送任何 SET 或控制命令。

### VIA

- `System` 菜单分为 `General` 和 `Power`，分别管理键盘行为与电源策略。
- 键位、灯效、侧灯、电源和 RGB 录制由 VIA 配置。
- `System → General` 提供睡眠超时、防连击、电量/连接状态和“在键盘上显示电量”。
