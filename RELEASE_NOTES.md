# RK98PRO 三模 QMK 固件与上位机 v1.0.5-test.1

> **预发布测试版**：产品版本为 `1.0.5`，用于验证上位机 shadcn/ui 界面重设计；稳定版仍为 v1.0.5。

本次测试版重点验证上位机新界面（主题系统、外观页、自绘标题栏与三档响应式导航），固件与协议同 v1.0.5 保持一致；不改变 EEPROM 布局、状态快照版本（`1`，23 字节）、VIA 定义、键码顺序或灯效顺序。

---

## 本次变更

### 上位机界面重设计

- 前端保留 Tauri 2 + React 19 + Vite + TypeScript strict + Tailwind CSS 4，引入 shadcn/ui（Radix 底层，`components.json` 为 `radix-nova`）与 Tailwind CSS 4 CSS 变量主题；新增组件层（`alert`/`badge`/`button`/`card`/`dialog`/`separator`/`sonner`/`switch`/`toggle-group`/`tooltip`）。
- 建立四级表面层级（page/card/block/inset）、统一圆角与语义色 token；状态页电池环、电量曲线与 WPM 曲线随主题和主色即时更新。
- 新增外观页（`/appearance`）：跟随系统/亮/暗主题、5 种主色预设（蓝色/青绿/橙色/粉色/紫色）与纯黑模式，修改立即生效并保存在本机 `localStorage`（key `rk98pro-monitor.ui.v1`）；缺失或损坏偏好回退默认值。
- 重做状态页、电量页与通知设置对话框的视觉与布局；保留全部只读数据、文案、WPM、电量范围切换、离线空档、通知设置与测试通知行为；Toast 统一迁移到 Sonner，移除旧自绘 Toast。
- 新增 32px 自绘标题栏：居中标题“RK98PRO Monitor”，提供置顶/取消置顶、最小化、最大化/还原与关闭按钮；关闭按钮调用 Tauri `close()`，继续复用 Rust 关闭到托盘逻辑。标题栏仅在 `capabilities/default.json` 申请拖拽、最小化、最大化切换、关闭、`isMaximized` 与置顶所需窗口权限。
- 重做响应式导航：窗口宽度大于 840px 显示展开侧栏，601–840px 收起为图标栏，不超过 600px 显示底部 Dock；状态、电量、外观三个页面在最小 420×560 窗口下仍可访问、可纵向滚动且无横向溢出。
- 主窗口配置为隐藏原生标题栏（`decorations: false`）、初始 980×700 居中、最小 420×560、可调整大小。

### 保留不变

- 上位机保持严格只读：唯一对键盘请求仍为 VIA raw HID GET `0x22` 与 `0xE0` 状态事件；Tauri 命令面、Rust 监控核心、状态快照版本 1（23 字节）、历史/WPM 持久化、通知状态机、托盘与心跳行为均未改变。
- 外观偏好仅保存在本机客户端存储，不新增 Tauri 命令、不写入键盘；键盘配置仍由 VIA 完成。
- 固件、VIA 定义与硬件行为与 v1.0.5 相同；不修改 EEPROM 布局、`HS_SETTINGS_VERSION`（仍为 `1`）、`HS_STATUS_SNAPSHOT_VERSION`（仍为 `1`）、VIA ID 或键码/灯效顺序。

---

## 请重点验证

1. **自绘标题栏与窗口**：拖动标题栏移动窗口、缩放窗口，验证置顶/取消置顶、最小化、最大化/还原图标同步与关闭到托盘；托盘菜单“退出”应正常刷新历史并结束应用；确认最小尺寸 420×560 可用。
2. **响应式导航**：分别在大于 840px、601–840px 与不超过 600px 宽度下检查展开侧栏、图标栏（图标提示与可访问名称）和底部 Dock；状态/电量/外观切换后当前项高亮正确，刷新后仍停留在当前页面且无横向溢出。
3. **外观设置与持久化**：切换跟随系统/亮色/暗色、5 种主色与纯黑模式，确认按钮、选中态、图表与焦点环即时更新；重启或刷新后偏好保留；损坏偏好回退默认值；亮色主题下纯黑模式不生效。
4. **页面与通知**：检查状态页（电池环、指标、锁定键、灯光与功能、WPM、最近事件）、电量页（6 小时/24 小时/7 天、离线空档、统计与当前电池、空状态）和通知设置对话框（三个独立开关、测试通知、成功/失败 Toast）。
5. **只读与后端回归**：确认监控心跳、状态事件、历史、WPM 重置、桌面通知与托盘行为与 v1.0.5 一致，上位机不发送任何键盘写命令。

---

## 刷入说明

- 从 v1.0.4 / v1.0.5 升级不需要手动清空 EEPROM；`HS_SETTINGS_VERSION` 仍为 `1`。
- 本次为预发布测试版（GitHub Pre-release，不覆盖稳定版 latest）；验证通过后再发布正式版，如遇异常请保留日志并反馈。
- 固件、VIA 定义和上位机安装包均在本 Release 附件中。
- Linux deb/rpm 会自动安装 udev 规则；AppImage 用户需要按 README 手动安装规则并重新插拔设备。

## 下载

- `royalkludge_rk98pro_us_triple_mode_default.bin`：刷入键盘的固件（与 v1.0.5 相同）。
- `rk98pro_us_triple_mode.json`：VIA 定义。
- Windows 安装包 / 便携版：x64 与 ARM64。
- Linux AppImage / deb / rpm：amd64 与 arm64。

完整变更见 [CHANGELOG.md](CHANGELOG.md)，协议说明见 [host/README.md](host/README.md)。
