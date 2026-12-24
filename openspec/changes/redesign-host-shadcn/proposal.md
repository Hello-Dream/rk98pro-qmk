# Proposal

## Why

当前 RK98PRO 只读上位机沿用 Tauri 2 + React 19 + Tailwind CSS 4，但界面是手写的 slate/cyan 渐变仪表盘风格，视觉陈旧、缺少统一组件与主题系统。用户已选择不迁移 Flutter，而是在原技术栈上采用 shadcn/ui 重做设计系统与界面，以较低风险获得接近 FlClash 的柔和表面层级和统一交互质感，同时保留现有 Rust 只读核心、协议、测试与打包流程。

## What Changes

- **BREAKING**：桌面窗口改为自绘 32px 标题栏并隐藏系统原生标题栏，提供置顶、最小化、最大化/还原、关闭按钮与可拖拽区域；窗口最小尺寸从 760×560 调整为 420×560 以支持窄窗口响应式导航。
- 引入 shadcn/ui 作为项目内可编辑组件层（采用 Radix 底层以复用现有 `@radix-ui/react-dialog` 生态），新增 `components.json`、`@/*` 路径别名、Tailwind 4 CSS 变量主题与所需组件源码（Button、Card、Badge、Alert、Dialog、Switch、ToggleGroup、Tooltip、Separator、Sonner Toast 等），替换现有手写 `components/ui`。
- 建立 FlClash 风格设计系统：单一主色、四级表面层级（page/card/block/inset）、大圆角卡片、胶囊控件、清楚字阶与按压/悬停反馈；移除旧版径向渐变光晕、slate/cyan 霓虹与厚重描边样式。
- 重做桌面外壳：展开侧栏 / 收起图标栏 / 底部 Dock 三段响应式导航，提供“状态”“电量”“外观”三个入口；页头保留在线徽标、通知设置入口、立即刷新与反馈提示。
- 重做状态页与电量页：使用 Card / Badge / Alert / ToggleGroup / Sonner 等组件重构视觉，保留现有电池环、指标、锁定键与布局、灯光与功能、WPM 卡片、最近事件、监控错误提示、电量范围切换、空档曲线、统计与记录说明的全部文案和行为。
- 新增外观页与主题系统：跟随系统/亮/暗主题、主色预设（至少 5 个）、纯黑模式即时切换并持久化在本机（`localStorage`），不新增 Tauri 命令、不写入键盘。
- 通知设置改用 shadcn Dialog + Switch 与 Sonner 提示，保留三个独立开关、即时保存、失败反馈与测试通知行为。
- 保留以下内容完全不变：Tauri 2 / Rust `hidapi` 只读核心与命令面、唯一 VIA raw HID GET `0x22`、23 字节快照版本 1、心跳/事件规则、历史/WPM 持久化与通知状态机、托盘与关闭到托盘行为、Linux udev 规则与打包产物、CI 流程结构、GPL-2.0-or-later 许可、固件源码与 EEPROM 布局。
- 更新 Vitest/RTL 测试以覆盖新组件、主题/外观持久化、标题栏与响应式导航；保留 Playwright 导航用例；同步更新 `host/README.md`、`AGENTS.md` 与 `README.md` 前端技术栈说明。

## Capabilities

### New Capabilities

- `host-design-system`: 基于项目内可编辑 shadcn 组件层的设计 token、四级表面、亮暗/纯黑主题、主色预设、外观设置页与本地持久化契约
- `host-desktop-shell`: 自绘标题栏与窗口控制、响应式侧栏/图标栏/底部 Dock 导航、页头操作与保留只读/托盘行为的桌面外壳契约
- `host-monitor-views`: 状态页、电量历史页、通知设置界面与 WPM/事件/错误/空状态在新设计系统下的展示与交互契约

### Modified Capabilities

（无：当前仓库尚未建立既有 OpenSpec 能力规格。）

## Impact

- 前端代码：`host/src/styles.css`、`host/src/components/AppShell.tsx`、`host/src/components/MonitorErrorBanner.tsx`、`host/src/components/ui/*`、`host/src/features/overview/OverviewPage.tsx`、`host/src/features/battery/BatteryPage.tsx`、`host/src/features/wpm/WpmCard.tsx`、`host/src/features/notifications/NotificationSettingsDialog.tsx`、`host/src/router.tsx` 及新增外观页/主题 Provider；`host/src/lib/api.ts` 与 Rust 后端不改。
- 工程配置：`host/components.json`、`host/vite.config.ts`（`@` 别名）、`host/tsconfig.app.json`、`host/package.json` 与锁文件、`host/src-tauri/tauri.conf.json`（`decorations: false`、最小尺寸）、`host/src-tauri/capabilities/default.json`（窗口控制权限）。
- 依赖：新增 shadcn 组件所需 Radix 包、`sonner`、`tw-animate-css`；继续使用现有 React 19、Tailwind CSS 4、Radix Dialog、lucide-react、TanStack Query、zustand；不引入 shadcn Charts/Recharts。
- 测试与文档：Vitest/RTL 与 Playwright 更新；`host/README.md`、`AGENTS.md`、`README.md`、`CHANGELOG.md` 与 `RELEASE_NOTES.md` 技术栈/界面说明更新。
- 不受影响：Rust/Tauri 后端逻辑与命令面、数据文件、协议脚本与约束脚本、CI workflow 结构（仅锁文件变更）、Linux 打包与 udev 规则、许可证、固件与 VIA 定义。
