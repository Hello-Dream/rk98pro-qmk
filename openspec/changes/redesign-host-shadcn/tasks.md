# Tasks

## 1. shadcn 基础设施与主题系统

- [x] 1.1 初始化 shadcn/ui 配置并接入依赖：新增 `host/components.json`（Radix 底层、Tailwind 4、CSS 指向 `src/styles.css`、`@/*` aliases），在 `host/tsconfig.app.json` 与 `host/vite.config.ts` 增加 `@` → `src` 别名，加入所需 Radix 包、`sonner`、`tw-animate-css` 并更新锁文件。验证：`pnpm typecheck`、`pnpm test` 与 `pnpm build` 通过，`@/` 导入可解析且未引入与界面无关的依赖。
- [x] 1.2 重写 `host/src/styles.css` 设计 token：引入 Tailwind 4 与 `tw-animate-css`，配置 `@custom-variant dark`、`@theme inline` 语义变量与四级表面变量，定义亮/暗完整色板、至少 5 个 `[data-accent]` 主色预设和 `[data-pure-black]` 纯黑覆盖，设置统一圆角与系统字体栈、`tabular-nums`，删除旧径向渐变、青色选区/滚动条与 slate/cyan 硬编码样式。验证：`pnpm build` 通过，`styles.css` 中可检出所有 CSS 变量分支且不再包含 `radial-gradient`、`cyan` 旧主题值。
- [x] 1.3 实现 `ThemeProvider` 与偏好持久化：新增 `host/src/theme/ThemeProvider.tsx`（`themeMode: system|light|dark`、`accent`、`pureBlack`、`useTheme()`），在 `document.documentElement` 同步 `.dark`、`data-accent`、`data-pure-black` 与 `color-scheme`，监听 `prefers-color-scheme` 并在卸载时清理，按 `rk98pro-monitor.ui.v1` 读写 `localStorage`、校验枚举与损坏回退默认值；在 `main.tsx` 接入 Provider。验证：新增 `ThemeProvider` 单元测试覆盖默认值、手动切换、系统亮暗变化、持久化、损坏 JSON 回退与不调用 Tauri，且 `pnpm test` 通过。
- [x] 1.4 更新 `host/README.md` 前端技术栈与主题章节：记录 shadcn/ui + Radix 底层、Tailwind 4 CSS 变量、四级表面、主色预设、纯黑与 `localStorage` 外观偏好说明。验证：文档中的默认值、存储 key、主色数量与 `ThemeProvider` 实现及测试一致。

## 2. 基础组件与实际反馈迁移

- [x] 2.1 添加并迁移 shadcn 基础组件源码：在 `host/src/components/ui/` 新增/替换 `button`、`card`、`badge`、`alert`、`dialog`、`switch`、`toggle-group`、`tooltip`、`separator`、`sonner` 组件，统一 `cn` 工具到 `@/lib/utils`，调整现有调用方以保持现有按钮/卡片/对话框行为兼容。验证：`pnpm lint`、`pnpm typecheck`、`pnpm test` 通过，现有页面测试不因组件替换而失败。
- [x] 2.2 将 Toast 迁移到 Sonner：在应用根节点挂载 `<Toaster>`，改造 `host/src/store/ui.ts` 的 `pushToast`（保留 `success`/`error`/普通 tone 语义）内部调用 Sonner，移除旧 `ToastViewport` 自绘样式并更新引用点。验证：新增或更新单元测试确认成功/错误提示映射到 Sonner 且原调用方文案不变，`pnpm test` 通过。
- [x] 2.3 用 shadcn Alert 重写 `MonitorErrorBanner`：保留 `role="alert"`、四类错误标题/修复提示/原始错误消息，改用统一 Alert 颜色与图标布局。验证：`MonitorErrorBanner.test.tsx` 覆盖四类错误与隐藏态并通过。
- [x] 2.4 用 shadcn Dialog + Switch + Sonner 重写 `NotificationSettingsDialog`：保留标题“通知设置”、说明“只保存在本机，不会写入键盘。”、三个开关与提示文案、读取中状态和“测试通知”，沿用现有保存/测试通知接口与成功/失败提示。验证：`NotificationSettingsDialog.test.tsx` 的开关保存、测试通知与错误提示用例通过。
- [x] 2.5 更新 `host/README.md` 组件层说明：记录 `components/ui` 的 shadcn 组件清单、Sonner Toast 用法与不再维护旧自绘 Toast 的约定。验证：文档组件名与 `components/ui` 目录实际文件一致。

## 3. 桌面外壳：标题栏与响应式导航

- [x] 3.1 配置无边框窗口与权限：在 `host/src-tauri/tauri.conf.json` 将主窗口 `decorations` 设为 `false`、最小尺寸改为 `420×560`，保持初始 `980×700`、居中与可缩放；在 `host/src-tauri/capabilities/default.json` 按生成的 desktop schema 增加拖拽、最小化、最大化切换、关闭、`isMaximized`、置顶所需最小权限并保留现有 `core:default`/`notification:default`。验证：`cargo check --locked --manifest-path host/src-tauri/Cargo.toml` 通过且 `tauri.conf.json`/capability JSON 可解析，权限名与生成 schema 匹配。
- [x] 3.2 实现自绘 `TitleBar`：新增 `host/src/components/TitleBar.tsx`（32px 高、`data-tauri-drag-region`、居中标题“RK98PRO Monitor”、置顶/最小化/最大化还原/关闭按钮），封装可注入的 `windowActions` 调用 Tauri `getCurrentWindow()` 的方法，监听 `onResized` 同步最大化状态图标与 `aria-label`，关闭按钮调用 `close()` 以触发既有隐藏到托盘流程。验证：新增 `TitleBar` 单元测试验证置顶/最小化/最大化/关闭调用与最大化状态同步，且 `pnpm typecheck`/`pnpm test` 通过。
- [x] 3.3 重写 `AppShell` 与响应式导航：按窗口宽度实现 >840px 展开侧栏、601–840px 图标栏、≤600px 底部 Dock 三档布局，导航含“状态”“电量”“外观”并保留 `RK98PRO` 品牌、可访问链接名与当前项选中标识；重做页头（眉题/当前页标题、在线离线 Badge、通知按钮、立即刷新按钮与忙碌/成功/失败反馈），在路由加入 `/appearance` 占位页并确保 420×560 无横向溢出。验证：`AppShell` 相关测试覆盖三档宽度、选中态、页头刷新与导航；`pnpm test` 与现有 Playwright 导航用例保持通过。
- [x] 3.4 更新 `host/README.md` 桌面外壳章节：记录自绘标题栏与窗口权限、三档响应式断点、三路由与页头操作，说明关闭到托盘与既有 Rust 行为的关系。验证：文档尺寸、断点、路由与 3.1–3.3 配置/测试一致。

## 4. 页面重构与外观设置

- [x] 4.1 重做状态页总览区：离线提示改为 Alert，电池环改为主题 token SVG（`currentColor`/`var(--primary)` 与表面轨道），连接摘要、固件版本、相对更新时间、四项指标与“查看电量历史”按钮用 Card/Badge/Button 排版，保留现有全部数据文案与测试锚点。验证：更新后的 `OverviewPage.test.tsx` 在线/离线/电量/跳转用例通过。
- [x] 4.2 重做状态页功能区块：锁定键与 macOS/Windows 布局改为 Badge 激活态，灯光与功能改为表面块网格，最近事件改为统一列表行并保留“暂无事件”空状态与最多 5 条倒序；保留 `Caps` 等测试文本与 `title="设置 1 · 快照 1 · 无线模块 1"`。验证：补充/更新页面测试覆盖激活态、事件顺序与空状态并通过。
- [x] 4.3 重做 `WpmCard`：使用 Card、三个主题指标块、Button 重置按钮与主题色 SVG 曲线，保留采样说明、空状态文案、清空成功/失败 Toast 行为。验证：`WpmCard.test.tsx` 覆盖数值展示、重置成功/失败与空状态并通过。
- [x] 4.4 重做 `BatteryPage`：范围切换改用 ToggleGroup 并暴露可访问选中态（`aria-pressed`/`data-state="on"`），图表曲线/填充/参考线改用主题 token，统计、当前电池详情、记录说明与空状态使用统一表面排版；保留 `battery.ts` 计算与测试不动。验证：更新 `BatteryPage.test.tsx` 用语义选中态替换 `bg-cyan-400/15` 断言，范围切换/空档/空状态/统计用例全部通过。
- [x] 4.5 实现 `AppearancePage`：新增 `host/src/features/appearance/AppearancePage.tsx`，提供主题模式 ToggleGroup（跟随系统/亮/暗）、至少 5 个主色预设色板按钮（带可访问名称与选中标识）、纯黑模式 Switch 和“仅保存在本机，不会写入键盘。”说明，全部绑定 `useTheme()` 即时生效并持久化。验证：新增 `AppearancePage.test.tsx` 覆盖默认状态、主题/主色/纯黑切换、`document.documentElement` 属性与 `localStorage` 写入并通过。
- [x] 4.6 更新 Playwright 端到端测试：保留现有“状态 → 电量”导航断言，增加进入“外观”页并看到标题“外观”的断言，并补充 420×560 视口下无横向滚动且底部 Dock 可见的检查。验证：`pnpm test:e2e` 全部通过。
- [x] 4.7 更新 `host/README.md` 功能/页面章节与根 `README.md` 的 host 技术栈描述：加入状态/电量/通知/外观页面说明、主题切换行为与“Tauri 2 + React 19 + shadcn/ui”描述。验证：文档页面列表、路由、主题能力与 4.1–4.6 实现及测试一致。

## 5. 样式清理、文档与集成验证

- [x] 5.1 清理残留旧样式：全局检索 `host/src` 中 `slate-`、`cyan-`、`rose-`、`radial-gradient`、旧青色硬编码 SVG 颜色与不再使用的旧自绘 Toast 样式并替换为主题 token/语义类；确认无多余依赖或死文件。验证：检索无旧主题残留（历史文案/测试夹具除外），`pnpm lint`、`pnpm typecheck`、`pnpm test`、`pnpm build` 通过。
- [x] 5.2 更新 `AGENTS.md`、`CHANGELOG.md`、`RELEASE_NOTES.md` 中的上位机技术栈/界面说明与只读约束说明（`AGENTS.md` 仅做相关段落增量更新，不覆盖无关内容）；确认产品版本仍与 `keyboard.json` 一致（本次不要求升版本，发版时再同步）。验证：`git diff --check` 通过，文档不再把当前 host 前端描述为仅手写 Tailwind 组件或 Flutter 重写方案。
- [x] 5.3 运行完整验证套件：`python3 scripts/check_status_protocol.py`、`python3 scripts/check_constraints.py --base origin/main --strict`、`python3 scripts/validate_via_json.py`、固件策略 C 测试、`host` 下 `pnpm lint`/`pnpm typecheck`/`pnpm test`/`pnpm build`/`pnpm test:e2e`、`cargo fmt --check`/`cargo clippy --locked --all-targets -- -D warnings`/`cargo test --locked` 与只读 API grep。验证：全部命令通过并记录摘要。
- [x] 5.4 桌面手工回归（Windows 与可用 Linux 环境）：启动应用验证自绘标题栏拖拽与窗口缩放、置顶/最小化/最大化/关闭到托盘与托盘菜单、420×560 响应式 Dock 无横向溢出、主题/主色/纯黑切换在重启后保留、通知弹窗与 Sonner 提示、焦点/刷新/历史/通知后端行为无回归。验证：逐项记录结果；不可用的平台注明由 CI 或人工补验。

## Workflow follow-up

- 实现完成并通过评审后归档 `redesign-host-shadcn`，归档前确认所有任务与验收场景满足。
- 下次发版时按版本同步流程更新产品版本、CHANGELOG、RELEASE_NOTES 与 tag。
