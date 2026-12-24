# Design

## Context

当前 `host/` 保持 Tauri 2 + React 19 + Vite + TypeScript strict + Tailwind CSS 4 + Radix Dialog + TanStack Query + Zustand 的既有架构；Rust 侧只读监控核心、Tauri 命令面、托盘与通知实现均已稳定，CI 的 `verify`/`desktop`、协议脚本与约束脚本不依赖前端 UI 结构。用户已确认不迁移 Flutter，改为在原技术栈上引入 shadcn/ui 重做界面。具体行为要求见 `specs/`，动机见 `proposal.md`。

## Goals / Non-Goals

**Goals:**

- 用 shadcn/ui（Radix 底层）与 Tailwind CSS 4 CSS 变量重构 `host/src` 的表现层，做出 FlClash 风格的柔和表面层级、统一圆角与主题切换。
- 保留全部数据/查询/监控逻辑与只读命令面，只改组件、样式、外壳与新增外观页。
- 保留 Vitest/RTL、Playwright、Rust 单测与 CI 结构；只新增当前 UI 所需的小型依赖。
- 新增 32px 自绘标题栏与响应式侧栏/图标栏/底部 Dock，窗口最小尺寸支持到 420×560。

**Non-Goals:**

- 不迁移 Flutter、不引入 Flutter/`prism_ui` 相关文件，不改许可证（继续 GPL-2.0-or-later）。
- 不改 `host/src/lib/api.ts` 的 Tauri invoke 命令面、不新增 Tauri 命令、不改 Rust 后端与数据文件格式。
- 不引入重量级图表库（不采用 shadcn Charts/Recharts），不新增液态玻璃 WebGL/SVG 第三方组件库；玻璃感只做可选 CSS 近似。
- 不实现四套 ColorStyle 主题算法、不引入运行时主题生成库；主色预设以 CSS 变量预设实现。
- 不改动固件、VIA 定义、EEPROM 布局、状态快照协议与版本号。

## Decisions

### 1. shadcn/ui 初始化与底层选择

- 使用 shadcn CLI 初始化 `host/components.json`，选择 **Radix 底层**（shadcn 在 2026 年 7 月后新项目默认 Base UI，但 Radix 仍完全支持）。原因：当前项目已有 `@radix-ui/react-dialog`，继续用 Radix 可避免混用两套 primitive，且 Dialog 行为/焦点管理成熟。
- 在 `host/tsconfig.app.json` 与 `host/vite.config.ts` 增加 `@/*` → `src/*` 路径别名（`components.json` 的 aliases 使用 `@/components`、`@/lib/utils` 等）；把 `src/styles.css` 作为 shadcn 的 Tailwind 4 CSS 文件。
- 只添加当前确实使用的组件源码到 `host/src/components/ui/`：`button`、`card`、`badge`、`alert`、`dialog`、`switch`、`toggle-group`、`tooltip`、`separator`、`sonner`（Toast）、`input`（如外观页需要自定义输入则保留，否则不添加）。现有手写 `button.tsx`、`card.tsx`、`dialog.tsx`、`toast.tsx` 被替换或改造为这些组件；保持现有调用方尽量少改。
- 依赖新增：shadcn 组件所需的 Radix 包（`@radix-ui/react-slot`、`@radix-ui/react-switch`、`@radix-ui/react-toggle-group`、`@radix-ui/react-tooltip`、`@radix-ui/react-separator` 等）、`sonner`、`tw-animate-css`、`class-variance-authority` 已在现有依赖中。继续使用现有 `lucide-react` 图标、`clsx`/`tailwind-merge`、`@radix-ui/react-dialog`（升级/兼容到 shadcn Dialog 所需版本）。
- 不添加 `vaul`、`motion`、`recharts`；圆角/按压/悬停/对话框进入动画用 Tailwind 类与 `tw-animate-css` 完成；图表继续用现有手写 SVG 组件。

### 2. 设计 Token 与主题机制

- 在 `host/src/styles.css` 中以 Tailwind CSS 4 `@import "tailwindcss"`、`@custom-variant dark (&:is(.dark *))`、`@theme inline` 建立 shadcn 语义变量（`--background`、`--foreground`、`--card`、`--card-foreground`、`--popover`、`--primary`、`--primary-foreground`、`--secondary`、`--muted`、`--muted-foreground`、`--accent`、`--accent-foreground`、`--destructive`、`--border`、`--input`、`--ring`、`--radius` 等），并额外定义四级表面变量映射到 `--color-surface-page`、`--color-surface-card`、`--color-surface-block`、`--color-surface-inset`，供 `bg-surface-*` 工具类使用。
- 采用浅色/深色两套完整 CSS 变量：浅色以近白页面 + 白卡片 + 浅灰块/嵌入层；深色以低彩度深灰页面 + 逐级提亮的卡片/块/嵌入层；不依赖边框分隔卡片，仅在必要处使用 `--border`。圆角 token 统一设置基础 `--radius`（卡片约 20–24px，块约 16–20px，胶囊 full），文字使用系统字体栈（Inter/Segoe UI 等现有字体），数字指标加 `tabular-nums`。
- 主色预设至少五个：blue（默认）、teal、orange、pink、violet；每个预设通过 `[data-accent="..."]` 在亮/暗主题下覆盖 `--primary`、`--primary-foreground`、`--ring`、`--accent` 及图表相关变量。预设色直接写成 oklch/hex CSS 变量，不引入 `@material/material-color-utilities` 运行时依赖。
- 纯黑模式通过 `[data-pure-black="true"].dark` 覆盖页面背景为 `#000`，卡片/块/嵌入层仍用提亮的深灰保持层级；亮色模式下该属性不生效。
- `ThemeProvider`（`host/src/theme/ThemeProvider.tsx`）维护 `themeMode`（`system`/`light`/`dark`）、`accent`、`pureBlack`，通过 React Context + `useTheme()` 暴露；统一在 `document.documentElement` 上设置 `.dark`、`data-accent`、`data-pure-black` 与 `color-scheme`。`system` 模式通过 `window.matchMedia('(prefers-color-scheme: dark)')` 监听系统变化并在卸载时清理监听器。
- 外观偏好持久化到 `localStorage`，key 使用 `rk98pro-monitor.ui.v1`，内容为 `{ themeMode, accent, pureBlack }`；读取时校验枚举/布尔并忽略非法字段，解析失败或存储不可用时回退默认值 `{ themeMode: 'system', accent: 'blue', pureBlack: false }`。`ThemeProvider` 放进 `main.tsx` 的 Provider 树（`QueryClientProvider` 内或外均可），包裹 Router；写入只操作浏览器存储，不调用 Tauri。
- 迁移旧样式：移除 `styles.css` 的径向渐变背景、青色选区/滚动条、旧 slate/cyan 颜色；移除组件里所有 `slate-*`、`cyan-*`、`rose-*` 等硬编码颜色与渐变发光，改用语义 token；图表元素使用 `currentColor`/`var(--primary)`/`var(--border)` 等，确保主题/主色/纯黑切换即时生效。

### 3. 桌面外壳与响应式导航

- `host/src-tauri/tauri.conf.json`：主窗口 `decorations` 设为 `false`，保留 `width: 980`、`height: 700`、`minWidth: 420`、`minHeight: 560`、`resizable: true`、`center: true`；不启用透明窗口，避免 Linux 合成器与性能问题。
- `host/src-tauri/capabilities/default.json` 在现有 `core:default` 与 `notification:default` 基础上补充窗口权限：`core:window:allow-start-dragging`、`core:window:allow-minimize`、`core:window:allow-toggle-maximize`、`core:window:allow-close`、`core:window:allow-is-maximized`、`core:window:allow-set-always-on-top`；如实际测试发现无边框窗口边缘缩放需要显式拖拽权限，再补充对应 permission（最小权限原则，不放开无关权限）。
- `host/src/components/TitleBar.tsx`：高度 32px，整条使用 `data-tauri-drag-region`（子按钮排除拖拽），中间显示“RK98PRO Monitor”；左侧/右侧放置顶、最小化、最大化/还原、关闭按钮。使用 `@tauri-apps/api/window` 的 `getCurrentWindow()`：
  - 拖拽由 `data-tauri-drag-region` 处理，必要时在空区域调用 `startDragging()`；
  - 置顶调用 `setAlwaysOnTop(!pinned)`，本地维护状态；
  - 最小化 `minimize()`；最大化/还原 `toggleMaximize()`，监听窗口 `onResized` 并用 `isMaximized()` 同步图标/`aria-label`；
  - 关闭调用 `close()`，沿用 Rust `WindowEvent::CloseRequested` 的隐藏到托盘逻辑（有托盘隐藏，无托盘放行）；不直接 `destroy()`。
  - 为便于测试，把窗口调用封装成可注入的 `windowActions` 接口（默认实现调用 Tauri API），Vitest 可 mock。
- `AppShell` 使用 `useMediaQuery`/`ResizeObserver`（监听窗口尺寸变化）按宽度分三档：
  - `> 840px`：左侧展开侧栏（约 204px），包含 RK98PRO / Monitor 品牌、导航“状态/电量/外观”、底部连接摘要卡片；页头显示当前页标题/眉题、在线徽标、通知按钮、刷新按钮；主内容区最大宽度约 1200px 居中。
  - `601–840px`：左侧收起为图标栏（约 64px），导航项使用 lucide 图标 + Tooltip/`aria-label`，保留可访问名称“状态/电量/外观”。
  - `≤ 600px`：隐藏侧栏，底部固定 Dock，三项导航显示图标+短标签；页头保持紧凑。
  - 根容器 `min-w-0` 与卡片 `min-w-0`/网格自适应，保证 420×560 下无横向溢出；页面主区域 `overflow-y-auto`。
- 路由：沿用 `createHashRouter`；`AppShell` 的导航项配置为 `/`（键盘状态）、`/battery`（电量历史）、`/appearance`（外观）；`AppShell` 页头根据当前 pathname 取标题与眉题；新增 `AppearancePage` 懒加载路由 `/appearance`。Playwright 现有用例断言 `RK98PRO` 文本可见、heading“键盘状态”、链接“电量”可点击并出现 heading“电量历史”，改造时必须保留品牌文本、链接可访问名称与标题。
- 页头：在线/离线徽标使用 Badge 样式；通知按钮为带 `aria-label="通知设置"` 的图标按钮（Tooltip 可选）；刷新按钮沿用 `useRefresh` 逻辑，进行中禁用且图标旋转，成功/失败沿用 Toast 文案；保留现有 `MonitorErrorBanner` 在内容顶部渲染。

### 4. 页面与组件重构

- `components/ui/`：采用 shadcn 组件源码（`Button`、`Card`、`Badge`、`Alert`、`Dialog`、`Switch`、`ToggleGroup`、`Tooltip`、`Separator`、`Sonner`），保留现有导出的兼容别名或在调用点同步更新，保持 `cn` 工具统一到 `@/lib/utils`。
- Toast：移除自绘 `ToastViewport` 样式，引入 `sonner` 的 `<Toaster>` 并放在 `App` 根节点；`useUiStore.pushToast` 保留原方法签名（`message`, `tone`）但内部改为调用 `toast.success` / `toast.error` / `toast`，减少调用点改动；如 store 状态不再需要可保留兼容或简化为纯函数封装。
- `MonitorErrorBanner`：改为 `Alert`（warning/destructive 风格）并保留 `role="alert"`、现有四类 `TITLES`/`HINTS` 与原始错误消息文本。
- `OverviewPage`：
  - 顶部离线提示改为带图标的 `Alert` 或 `Card` 提示样式。
  - 电池环改为卡片内自定义 SVG，轨道用 `--surface-block`/`--border`，进度用 `var(--primary)`（可配 `text-primary` + `currentColor`），中心数字使用 `tabular-nums`；保留原数值、单位、充放电文案。
  - 连接摘要、固件版本与更新时间保留原文本；按钮“查看电量历史”使用 shadcn Button + Link/Link asChild。
  - 四项指标卡片使用统一 Card/块表面；锁定键与布局使用 Badge 变体（激活态使用 primary 柔和背景，未激活使用 block 表面）；灯光与功能用两列表面块；最近事件列表用统一列表行表面。
  - 保留所有测试依赖文本：`82`、`2.4G`、`已连接`、`2 / 0`、`Caps`、`WPM 统计卡片`（mock）、`RK98PRO 电量低`、`固件 1.0.1`、`title="设置 1 · 快照 1 · 无线模块 1"`，不引入“设置版本”等新文案。
- `WpmCard`：Card + 三个指标块 + 重置按钮（Button）；曲线 SVG 使用 `var(--primary)` 与 `var(--border)`；保留采样说明、空状态文案、重置成功/失败 Toast 调用。
- `BatteryPage`：
  - 范围切换使用 `ToggleGroup`（或等价 segmented 组件），为每个按钮保留可访问名称“6 小时/24 小时/7 天”与选中态（`aria-pressed`/`data-state="on"`）；更新 `BatteryPage.test.tsx` 中对旧类名 `bg-cyan-400/15` 的断言为对选中态/语义属性的断言，保留范围切换、统计与空档测试逻辑。
  - 图表 SVG 用 `currentColor` 或 CSS 变量（primary 曲线、填充用同色低透明度、参考线 `var(--border)`）；保留 `battery.ts` 的平滑/分段/统计函数与测试不动。
  - 统计卡片、当前电池详情、记录说明改用 Card/表面块排版，保留全部文案与数值。
- `NotificationSettingsDialog`：使用 shadcn Dialog（保留 `title="通知设置"`、`description="只保存在本机，不会写入键盘。"`），三个开关用 `Switch` + label 行布局（保留“低电提醒/充满提醒/断连提醒”与提示文案），保存/测试按钮用 Button；沿用现有 `usePreferences`/`useSavePreferences` 与 Toast 文案及错误处理。
- `AppearancePage`：新增页面标题“外观”，包含主题模式 `ToggleGroup`（跟随系统/亮/暗）、主色预设色板（至少 5 个圆形色块按钮，带可访问名称与选中环）、纯黑模式 `Switch`；所有交互调用 `useTheme()`，即时生效并自动持久化；辅以简短说明“仅保存在本机，不会写入键盘。”。
- 图标继续使用 `lucide-react`（现有依赖）；不改 `lib/queries.ts`、`lib/events.ts`、`lib/types.ts`、`store/ui.ts` 的数据逻辑（仅 toast 内部实现调整）。

### 5. 测试、构建与文档

- Vitest/RTL：
  - 新增 `ThemeProvider` 测试：默认值（system/blue/false）、手动切换 light/dark、修改 `matchMedia` 触发跟随系统切换、写入/读取 `localStorage`、损坏 JSON 回退、无 Tauri 调用（mock/断言）。
  - 新增 `AppearancePage` 测试：渲染三个主题选项/至少 5 个预设/纯黑开关，点击后状态与 `document.documentElement` 属性/偏好变化。
  - 新增 `TitleBar` 测试：注入伪造 `windowActions`，验证置顶/最小化/最大化/关闭调用及最大化图标同步。
  - 更新 `AppShell`/页面测试：mock `matchMedia`/`ResizeObserver` 或窗口宽度验证三档导航；保留并更新 `OverviewPage`、`WpmCard`、`NotificationSettingsDialog`、`MonitorErrorBanner`、`BatteryPage` 测试断言。
  - Playwright 现有用例仍须通过；可补充进入“外观”页的导航断言，但避免在 jsdom 不可用 API 上写脆弱测试。
- 验证命令保持现有脚本：`pnpm lint`、`pnpm typecheck`、`pnpm test`、`pnpm build`、`pnpm test:e2e`；Rust 侧 `cargo fmt --check`、`cargo clippy --locked --all-targets -- -D warnings`、`cargo test --locked` 与协议/约束/只读 grep 均不改动。CI workflow 结构不变（依赖锁文件更新即可）。
- 文档：更新 `host/README.md`（前端技术栈改为 shadcn/ui + Radix + Tailwind 4 tokens，补充外观页/主题本地存储、标题栏与响应式断点、自定义标题栏权限）；更新 `AGENTS.md` 代码地图/验证说明中的 host 前端描述与只读入口说明；更新根 `README.md` 对 host 的“Tauri 2 + React 19 + shadcn/ui”描述；在 `CHANGELOG.md`/`RELEASE_NOTES.md` 记录本次 UI 重设计（不改变产品版本号，除非发版流程要求）。

## Risks / Trade-offs

- [shadcn/ui 默认外观较素，仅安装组件不会自动得到 FlClash 风格] → 先把 CSS 变量/四级表面/圆角/主色与排版做好，再迁移页面；用截图/手工对比与「旧样式不残留」场景复核。
- [shadcn 新项目默认 Base UI，而本项目选 Radix] → 初始化/添加组件时显式使用 Radix 选项，统一只使用 Radix primitive；不混用 Base UI 组件。
- [无边框窗口在 Linux 桌面环境上的拖拽/缩放/贴边行为可能与 Windows 不同] → 先改配置/权限并做 Windows、Ubuntu 手工回归；若 Linux 无法边缘缩放，增加显式 resize 热区并只申请最小窗口权限；必要时保留 `decorations: true` 回退方案在文档中记录。
- [旧测试断言样式类名或依赖旧 DOM 结构] → 统一改用 `aria-pressed`/`data-state`/role/文本断言；保留所有用户可见文案与语义角色，Playwright 用例先跑通再提交。
- [WebKitGTK（Linux WebView）对 oklch/color-mix/backdrop-filter 支持差异] → 主题变量使用常规 hex/rgb/hsl 或带降级的颜色；不把 `color-mix`/现代 `@property` 作为唯一实现；避免透明窗口与重度 blur；在 Ubuntu 22.04 WebView 环境验证。
- [`localStorage` 可能被 WebView 清理或与 Tauri 数据目录分离] → 仅存外观偏好，损坏/清空时回退默认值，不影响历史/通知偏好；README 明确说明。
- [引入 shadcn 复制源码增加维护面] → 只引入必需组件，保持 `components/ui` 集中且尽量少改上游结构，后续可重新生成对比；不引入无关的 registry/主题包。
- [移除旧 Toast 自绘组件可能影响现有调用方] → 保留 `pushToast` 兼容封装映射到 Sonner，先全量检索调用点并跑现有测试。

## Migration Plan

1. 初始化 shadcn（组件配置、路径别名、依赖、`tw-animate-css`、Sonner）并补充 CSS 变量/主题 Provider；旧页面暂保持功能，先通过现有测试与新主题测试。
2. 先迁移基础组件（Button/Card/Alert/Dialog/Switch/ToggleGroup/Tooltip/Separator/Toast），再改 `MonitorErrorBanner`、`NotificationSettingsDialog`、`WpmCard`，同步更新相关测试。
3. 迁移 `AppShell` 与新增 `TitleBar`/外观路由与 `AppearancePage`；随后改造 `OverviewPage`、`BatteryPage` 的布局与 SVG 主题色，清除旧 slate/cyan/渐变样式。
4. 修改 `tauri.conf.json` 与 capabilities，完成 Windows/Linux 窗口与响应式手工回归；更新 README/AGENTS/CHANGELOG/RELEASE_NOTES。
5. 回滚策略：全部改动在前端表现层与两个 Tauri 配置，不改 Rust/数据/协议；如需回退直接回退提交即可，旧版忽略新增 `localStorage` 外观偏好，历史与通知偏好不受影响。
