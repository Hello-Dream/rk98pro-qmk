# RK98PRO 三模 QMK 固件

Royal Kludge **RK98PRO**（QMK 路径 `royalkludge/rk98pro_us_triple_mode`）的 QMK 固件、VIA 定义与只读桌面监控。

本仓库以 overlay 形式提供键盘固件：需要叠加到官方 `qmk/qmk_firmware` 的固定提交后编译，不包含完整 QMK 源码树。当前测试版本 **v1.0.6-test.1**（产品版本 `1.0.6`），是 v1.0.5 的代码审查问题修复版本；固件、VIA 定义与上位机版本号一致。

## 特性

- 98% 配列（100 键），三模：USB / 蓝牙 ×3 / 2.4G
- RGB Matrix 逐键背光 + 6 颗状态侧灯；20 个内置灯效、7 个自定义灯效（`HS_*`）与按键 RGB 录制
- 6 层默认键位，Windows / macOS 双布局；VIA 改键、灯效、侧灯模式、电源与录制配置

> 6 颗侧灯当前用于充电、连接和低电状态提示；`Lighting → Side Light` 的持久模式只保存模式值，不驱动持久灯光，也不影响主键背光。
- 实用功能：`Fn + M` 鼠标模式、`Fn + X/C/V` 动态宏、`Fn + Caps Lock` Caps Word
- 防连击：`Fn + Z` 开关短按键过滤（同键松开后 20ms 内的重复按下会被忽略）
- 去抖固定 **10ms**
- 配套上位机 [host/](host/README.md)：Tauri 2 + React 19 + shadcn/ui 只读监控，托盘 + 状态 / 电量 / WPM 统计 / 通知 / 外观设置；不写键盘，配置仍由 VIA 完成

### 电源与续航

- 空闲 30 秒调光，2 分钟关闭 RGB 与状态侧灯；USB / 无线默认启用，按键立即恢复
- 低电 15% 时限制亮度，并用侧灯状态提示
- 电量降到 3% 时数字排显示电量条，侧灯红色闪烁约 20 秒后进入保护深睡；深睡后按键和模式开关无效，插入充电线 / USB 才能唤醒
- 电量链路消抖与平滑：充电线 500ms、满电引脚 2s、原始电量 5 点中值 + EMA(1/4)；充满判定要求稳定满电信号且平滑电量不低于 98%
- 未知电量保持未知，不显示为 100%

## 版本号说明

| 名称 | 当前值 | 递增条件 | 维护位置 |
| --- | --- | --- | --- |
| 产品发布版本 | `1.0.6` | 每次发布 | `keyboard.json`、`HS_FIRMWARE_VERSION_*`、上位机 `package.json` / `Cargo.toml`、git tag |
| EEPROM 设置版本 | `2` | 设置块、RGB 录制或侧灯 HSV 布局变化 | `HS_SETTINGS_VERSION` |
| 状态快照版本 | `1` | 状态快照字段或事件格式变化 | `HS_STATUS_SNAPSHOT_VERSION` |

状态快照版本本次从 `3` 重置为 `1`：23 字节快照布局没有变化，后续布局或事件格式变化时从 `2` 开始递增。上位机只接受当前快照版本 `1`，升级上位机时需同步刷入本次固件。

`usb.device_version 0.0.1` 是 USB 描述符版本，无线模块版本来自外部无线模块；两者都不是产品发布版本，不随产品版本递增。`EECONFIG_USER_DATA_VERSION` 由设置版本和数据区大小派生，不需要单独维护。

## 下载

当前测试版：**[v1.0.6-test.1](https://github.com/Hello-Dream/rk98pro-qmk/releases/tag/v1.0.6-test.1)**（预发布）

稳定版：**[v1.0.5](https://github.com/Hello-Dream/rk98pro-qmk/releases/tag/v1.0.5)**

| 文件 | 用途 |
| --- | --- |
| `royalkludge_rk98pro_us_triple_mode_default.bin` | 刷入键盘的固件 |
| `rk98pro_us_triple_mode.json` | VIA 定义，可在 VIA 中直接加载 |
| Windows 安装包 / 便携版（x64、ARM64） | `host/` 只读桌面监控 |
| Linux AppImage / deb / rpm（amd64、arm64） | `host/` 只读桌面监控 |

固件、VIA JSON 和桌面端安装包都在 [Releases](https://github.com/Hello-Dream/rk98pro-qmk/releases/latest) 的附件里。普通 push 的 Actions 只做校验和编译，不上传产物；推送 `v*` tag 时才生成发布附件。

> ℹ️ 从厂商原版固件或其他固件刷入时，固件会在首次启动自动识别并初始化设置，正常无需手动清空 EEPROM；详见[刷入说明](#upgrade-eeprom)。

## 文档

| 文档 | 内容 |
| --- | --- |
| [快捷键说明.md](快捷键说明.md) | Fn 组合键、无线连接、灯光、RGB 录制、鼠标模式与 VIA 菜单 |
| [CHANGELOG.md](CHANGELOG.md) | 版本变更记录 |
| [RELEASE_NOTES.md](RELEASE_NOTES.md) | 当前版本发布说明（GitHub Release 正文） |
| [host/README.md](host/README.md) | 上位机功能、协议与开发说明 |
| [AGENTS.md](AGENTS.md) | 仓库维护与兼容性约定 |

## 分支说明

- `main`：固件、VIA 定义与上位机的开发与发布分支。
- [`vendor`](https://github.com/Hello-Dream/rk98pro-qmk/tree/vendor)：厂商原版 RK98PRO 与 linker 无线模块（未修改），用于对比、排查差异和回退参考，不参与构建。

## 目录结构

```
.
├── README.md
├── CHANGELOG.md                # 版本变更记录
├── RELEASE_NOTES.md            # 当前版本发布说明（GitHub Release 正文）
├── 快捷键说明.md               # Fn 组合键与 VIA 菜单说明
├── AGENTS.md                   # 仓库维护与兼容性约定
├── LICENSE
├── .gitignore
├── .gitattributes
├── .github/workflows/build.yml # CI：校验、编译与发布
├── scripts/                    # 约束检查与 VIA JSON 校验
├── host/                       # Tauri 2 + React 19 + shadcn/ui 只读监控（状态 / 电量 / WPM / 通知 / 外观）
└── keyboards/
    ├── linker/wireless/        # 无线模块（随仓库提供）
    └── royalkludge/
        └── rk98pro_us_triple_mode/
            ├── keyboard.json               # QMK 键盘配置（去抖 / 矩阵 / 引脚 / RGB…）
            ├── config.h / halconf.h / mcuconf.h
            ├── post_rules.mk
            ├── rk98pro_us_triple_mode.c    # 键盘主逻辑
            ├── rgb_matrix_user.inc         # 自定义灯效（HS_*）
            ├── rk98pro_us_triple_mode.json # VIA 定义
            ├── keymaps/default/            # 默认键位
            ├── hs/                         # 状态 / 电源 / 指示灯 / 按键 / RGB / 无线 / VIA / 存储模块
            └── rgb_record/                 # 按键 RGB 录制
```

## 依赖

- 无线模块：`keyboards/linker/wireless/`，由 `post_rules.mk` 通过 `include keyboards/linker/wireless/wireless.mk` 引入，已随本仓库提供。
- QMK 的 WB32 支持（`platforms/chibios/boards/GENERIC_WB32_FQ95XX`、`bootloaders/wb32_dfu.c`）由官方 `qmk_firmware` 提供。
- QMK 基座固定在上游 `qmk/qmk_firmware` 的 `f5db9621`（2026-10-29），包含 NVM 重构；键盘侧适配新的 EEPROM / GPIO / `eeconfig` / raw HID 接口。

## 编译

将 `keyboards/` 目录放入 QMK 源码树后，在 QMK 根目录执行：

```
make royalkludge/rk98pro_us_triple_mode:default
```

## 云端编译（GitHub Actions）

仓库自带 `.github/workflows/build.yml`：push 或在 Actions 页手动触发后，会在 QMK 官方容器（`ghcr.io/qmk/qmk_cli`）里检出 **`qmk/qmk_firmware`** 的固定提交 `f5db9621`、叠加本仓库的 `keyboards/` 并编译固件；同时运行上位机的 lint、类型检查、生产构建、单元测试与 Rust 测试。

推送 `v*` tag 时，workflow 额外在 Windows / Linux 的 x64 与 ARM64 上构建桌面安装包，并把固件、VIA JSON 和全部上位机产物作为 Release 附件发布。普通 push 不上传固件或安装包。

> 该基座包含 QMK 的 NVM 重构；从厂商原版固件刷入时，首次启动会自动初始化一次自定义设置（RGB 录制、电源配置、VIA 缓存），之后保持稳定。本仓库另带无线模块 `keyboards/linker/wireless/`。

## 烧录

### 进入 bootloader

本键盘**没有 Reset 按键**，按优先级任选一种：

1. **软复位（推荐）**：按住 `Fn` + `右Shift`，再点一下 `Esc` → 直接重启进入 bootloader（保留当前设置）。
   （对应默认 keymap：`MO(_DEFA)` = Fn+右Shift，`_DEFA` 层左上角是 `QK_BOOT`。）
2. **Bootmagic**：按住 `Esc` 键再插 USB 线（会同时清除持久设置）。
3. **兜底**：拆开 PCB，找到标 `RST` / `RESET` 的两个焊盘（或圆孔），插着 USB 时短接一下。

进入后设备管理器会出现 DFU 设备：**`VID:PID = 342D:DFA0`**。

### 刷入

```
make royalkludge/rk98pro_us_triple_mode:default:flash
```

或用烧录工具（QMK Toolbox / `wb32-dfu-updater_cli`）刷入 `royalkludge_rk98pro_us_triple_mode_default.bin`。
刷完若仍停在 DFU（`342D:DFA0`），**拔插一次 USB** 即可进入应用模式。

## 刷入说明：EEPROM 自动处理

<a id="upgrade-eeprom"></a>

本固件会为自定义持久化设置（`hs_settings`、按键 RGB 录制数据与侧灯 HSV 槽位）写入版本号和有效性标记。设置版本为 2（`HS_SETTINGS_VERSION = 2`），按键 RGB 录制块按 4 个通道分别保存 CRC16。上位机显示的固件版本来自 `config.h` 的 `HS_FIRMWARE_VERSION_*`，发版时与 `keyboard.json` 的 `version` 保持一致。首次启动或检测到版本 / CRC 不符时，固件会自动：

- 恢复 QMK 灯效模式 / 亮度、睡眠超时、侧灯模式、背光开关、录制通道等默认设置；
- 恢复按键 RGB 录制的默认数据（仅单个通道校验失败时只恢复该通道）；
- 让 VIA 的键位缓存失效并恢复默认键位（仅设置块失效时触发，RGB 录制块修复不会清空键位）。

普通关机重开不会触发复位：只有在首次刷入、设置版本 / 数据区大小变化、CRC 校验失败或手动清空时，固件才会恢复默认。升级到本修复版本时 `HS_SETTINGS_VERSION` 从 1 变为 2，首次启动会复位一次，之后设置会稳定保留。

从厂商原版固件首次刷入本固件时**不需要手动清空 EEPROM**。只有降级或 EEPROM 数据异常时，才建议手动清空（任选其一）：

1. **Bootmagic（最稳）**：按住 `Esc` 键再插 USB 线（会一并清除持久设置）。
2. **Fn + Space 按住 3 秒**（`EE_CLR` 键在 Fn 层的空格；背光关闭时同样有效）。
3. **VIA**：用 VIA 里的 EEPROM Reset 复位。

> 首次刷入本固件时，VIA 键位会恢复默认；如有自定义键位，请先记录。

## VIA

用 `keyboards/royalkludge/rk98pro_us_triple_mode/rk98pro_us_triple_mode.json` 作为 VIA 定义加载，即可改键与调节灯效。`System` 菜单分为 `General` 和 `Power` 两个分组；`General → Sleep Timeout` 可直接设置睡眠超时（无需重新编译）。

VIA 中还提供：

- `Lighting → Side Light`：保存 6 颗侧灯的模式值或选择 `Off`；当前构建未启用独立侧灯驱动，该选项的持久模式只保存模式，不会驱动灯光，也不会改变主键背光。充电、连接和低电状态提示仍由固件通过 RGB Matrix 使用侧灯，不受该选项影响。
- `Lighting → Key RGB Record`：选择录制通道（1~4）、开始/结束录制、清空当前通道、复制到下一通道。
- `System → General`：睡眠超时、防连击、电量/连接状态和“在键盘上显示电量”。
- `System → General → Anti-Bounce Filter`：开 / 关短按键过滤（等同 `Fn + Z`）。
- `System → Power`：空闲调光/关灯、USB 省电、低电阈值与低电亮度、状态侧灯开关；默认 30 秒调光、2 分钟关灯，USB 和无线都启用。`Low Battery Warning` 选 `Off` 会同时关闭低电提示与亮度限制，但不会关闭 3% 过放保护深睡。
- `System → General → Battery / Connection`：只读显示电量与当前连接状态；`System → General → Show Battery on Keyboard` 等同 `Fn + Enter`。

> 建议使用支持自定义标签的 VIA 版本；不支持时可能不显示 `Battery` / `Connection` 这类只读字段。

## 上位机

`host/` 提供 Tauri 2 + React 19 + shadcn/ui 只读桌面监控（Windows / Linux），通过 VIA raw HID 读取并显示：

- 电量、充电、模式/链路、电源阶段、层、锁定键、WPM、RGB/录制状态；
- 6 小时 / 24 小时 / 7 天电量历史，曲线平滑并保留离线空档；历史按 30 秒防抖写入，正常退出前刷新；
- WPM 当前、峰值、5 分钟平均和曲线，统计只保存在本机内存，可手动重置；
- 低电、充满、断连/重连桌面通知，可在上位机中分别开关；
- 托盘电池图标、状态摘要、打开面板、立即刷新和退出；
- 找不到设备时区分旧固件不兼容、Linux 权限/udev、未找到设备或 HID 超时，并给出处理建议；
- 状态、电量、外观三个页面与自绘标题栏；外观页支持跟随系统/亮/暗、5 种主色预设与纯黑模式，偏好仅保存在本机且不写键盘。

上位机不提供改键、灯光、键盘设置、无线切换、备份或诊断写入；这些配置仍由 VIA 完成。上位机只发送只读的 `GET 0x22`，不向键盘发送任何 SET 或控制命令。

2.4G 模式下，键盘把 raw HID 报告经无线模块转发给接收器，上位机直接和接收器的 `usage_page=0xFF60` / `usage=0x61` 接口通信。USB 有线模式下则由键盘自身暴露同一接口。蓝牙模式只提供标准 HID 键盘报告，没有 VIA raw HID 通道，因此上位机无法通过蓝牙读取状态；需要改用 USB 线或 2.4G 接收器。

固件在最近 2 秒收到过状态 GET 时每 250ms 检查一次变化，否则降到每 1 秒，降低无线主循环和空闲 CPU 开销。电量事件保持 60 秒节流；其他状态事件会携带最新电量，窗口聚焦时电量仍会在 5 秒内通过事件或 1 秒心跳校正，失焦或托盘隐藏时由 30 秒心跳校正。上位机事件轮询在聚焦时最多等待 200ms，失焦/托盘 1 秒；界面状态主要依赖 `status-updated` 事件，5 秒轮询已移除，30 秒读取只作兜底。

### Linux HID 权限

- **deb / rpm**：安装包自动把 `99-rk98pro.rules` 安装到 `/usr/lib/udev/rules.d/`，安装后重新插拔键盘或接收器即可。
- **AppImage**：需要手动安装规则，然后重新加载 udev：

```bash
sudo cp 99-rk98pro.rules /etc/udev/rules.d/99-rk98pro.rules
sudo udevadm control --reload-rules
sudo udevadm trigger
```

规则文件位于 `host/packaging/99-rk98pro.rules`，匹配 VID `342d`、PID `e451`。若上位机提示无法访问 HID 接口，先确认规则已安装并重新插拔；仍失败时检查是否有其他 VIA/监控程序占用该接口。

v1.0.6 固件与上位机使用只读状态通道 `0x22` 和 raw HID 事件推送，上位机只发送 GET，不写键盘。`HS_FIRMWARE_VERSION_*` 与 `keyboard.json` 的 `version` 同步，上位机显示发布版本；`HS_SETTINGS_VERSION` 是 EEPROM 布局版本，与发布版本无关。首次刷入会初始化自定义设置、RGB 录制和动态键位；VIA 自定义 ID `0x10`–`0x21` 与 `rk98pro_us_triple_mode.json` 配合使用。协议说明见 [host/README.md](host/README.md)。

## 自定义灯效

| 宏 | 名称 | 直达键 |
| --- | --- | --- |
| `HS_PLASMA` | Plasma 等离子 | Fn+4 |
| `HS_SPARKLE` | Sparkle 星光 | Fn+5 |
| `HS_RIPPLE` | Ripple 涟漪 | Fn+6 |
| `HS_BREATH_GRADIENT` | Breath Gradient 彩虹呼吸 | Fn+7 |
| `HS_FIRE` | Fire 火焰 | Fn+8 |
| `HS_CYBER_SCAN` | Cyber Scan 赛博扫描 | Fn+9 |
| `HS_RAINDROPS` | Raindrops 雨滴 | Fn+0 |

- 直达键位于 Fn 层（Windows `_FL` / macOS `_MFL`），可在 VIA 中改绑到其它键。
- 另有 **20 个经典内置动效**（单色常亮 / 呼吸 / 渐变 / 彩虹 / 按键反应等），全部可在 VIA 的 Lighting → Effect 里选择；其中常用动效也可用 `RGB_MOD`（Fn+PrtSc）循环。
- 背光开关快捷键：**Fn+Backspace**（Windows `_FL` / macOS `_MFL`）。
- **电量显示**：按一下 **Fn+Enter**（`HS_BATQ`）→ 点亮 LED 64–73 共 10 颗电量灯，约 3 秒后自动熄灭（有线 / 无线均可用）。

## 快捷键

完整的 Fn 组合键与使用说明（无线连接、灯光、RGB 录制、电量、刷机等）见 [快捷键说明.md](快捷键说明.md)。

## 许可

GPL-2.0-or-later，详见 [LICENSE](LICENSE)。
