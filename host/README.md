# RK98PRO Monitor v1.0.6

RK98PRO 的只读桌面监控。上位机只显示电量、键盘功能状态和本机通知，不写键盘；键位、灯效、侧灯模式、电源和 RGB 录制仍由 VIA 配置。`Side Light` 持久模式当前只保存模式值，不驱动持久灯光；充电、连接和低电状态提示仍由固件通过 RGB Matrix 使用侧灯。

## 功能

- 电量、充电、链路、模式、电源阶段、层、锁定键、WPM、RGB/录制状态。
- 6 小时 / 24 小时 / 7 天电量历史，显示平滑并保留离线空档；历史按 30 秒防抖落盘，正常退出前刷新。
- WPM 当前、峰值、5 分钟平均和 5 分钟曲线；统计只保存在本机内存，可重置；读取时只保留最近 5 分钟窗口，离线超过 5 分钟后不再展示过期样本。
- 低电、充满、断连/重连桌面通知，可分别关闭。
- 托盘电池图标、状态摘要、打开面板、立即刷新和退出。
- 找设备失败时显示可操作诊断：旧固件不支持、Linux 权限/udev、未找到设备或 HID 访问异常。
- 状态、电量、外观三个页面与响应式桌面外壳；外观页支持跟随系统/亮/暗主题、5 种主色预设和纯黑模式，偏好仅保存在本机。

## 页面与路由

前端使用 Hash 路由，刷新后保持当前页面；三档响应式导航在桌面、窄窗口与最小 420×560 下均可访问全部入口。

- `/` 键盘状态（状态页）：电池环与充放电状态、连接摘要（在线/离线、模式、链路）、固件版本与更新时间；当前模式、链路状态、电源状态、当前层/默认层四项指标；锁定键与 macOS/Windows 布局；背光、亮度、RGB 录制通道或未录制、防连击、无线模块版本与空闲时间；WPM 统计卡片与最近 5 条历史事件（无事件显示“暂无事件”）。离线时显示未连接 Alert，并说明需使用 USB 有线或 2.4G 接收器、蓝牙模式不提供 raw HID。
- `/battery` 电量历史（电量页）：默认 24 小时，可切换 6 小时/24 小时/7 天；图表显示 100/50/0 参考刻度并保留离线空档，不把缺失数据连成直线；显示当前、区间平均、区间最低、采样点数、当前电池详情与记录说明；无数据时显示“还没有足够的采样数据”。
- `/appearance` 外观（外观页）：主题模式（跟随系统/亮色/暗色）、主色预设（蓝色/青绿/橙色/粉色/紫色）与纯黑模式开关，修改立即生效并持久化；页面注明“仅保存在本机，不会写入键盘。”。
- 页头通知设置按钮打开模态“通知设置”对话框（说明“只保存在本机，不会写入键盘。”），包含低电、充满、断连三个独立开关与“测试通知”；切换即保存并显示成功/失败 Toast。
- 页头“立即刷新”调用现有刷新接口：请求中按钮禁用并显示旋转忙碌图标，成功提示“已请求刷新”，失败显示错误 Toast。

## 桌面外壳与响应式导航

- 主窗口初始 980×700、居中、可缩放，最小尺寸 420×560；`tauri.conf.json` 设置 `decorations: false` 隐藏系统原生标题栏（不启用透明窗口）。
- 32px 自绘标题栏 `src/components/TitleBar.tsx`：居中标题“RK98PRO Monitor”，空白区域通过 `data-tauri-drag-region` 拖动；右侧为置顶/取消置顶、最小化、最大化/还原与关闭按钮，监听窗口 `onResized` 同步最大化状态与图标。
- 窗口权限最小化：`capabilities/default.json` 保留 `core:default`、`notification:default`，并只增加 `core:window:allow-start-dragging`、`allow-minimize`、`allow-toggle-maximize`、`allow-close`、`allow-is-maximized`、`allow-set-always-on-top`；不新增 Tauri 命令或键盘写接口。
- 关闭按钮调用 Tauri `close()`，与系统关闭请求一致，继续由 Rust `CloseRequested` 逻辑处理：托盘可用时隐藏到托盘并继续监控，托盘不可用时正常退出；托盘菜单“退出”仍先刷新未落盘历史数据再结束进程。
- 响应式断点：宽度大于 840px 显示展开侧栏（RK98PRO 品牌、三项导航、连接摘要）；601–840px 收起为仅图标栏（图标 + Tooltip/aria-label）；不超过 600px 隐藏侧栏并显示底部 Dock。所有页面在主区域内纵向滚动且不产生横向溢出，最小 420×560 可用。
- 页头显示眉题“RK98PRO 三模键盘”、当前页标题、在线/离线徽标、通知设置按钮与立即刷新按钮。

## 主题与设计系统

- 采用 shadcn/ui 设计语义与 Tailwind CSS 4 CSS 变量；`src/styles.css` 定义亮/暗两套完整色板、四级表面（`surface-page`、`surface-card`、`surface-block`、`surface-inset`）、统一圆角、系统字体栈与 `tabular-nums` 数字。电池环、电量曲线与 WPM 曲线使用主题变量 `var(--primary)`、`var(--border)`、`var(--surface-block)` 与 `currentColor`，随主题/主色即时更新。
- 默认外观偏好为 `{ themeMode: 'system', accent: 'blue', pureBlack: false }`；`themeMode` 支持 `system`（响应系统 `prefers-color-scheme` 变化）、`light`、`dark`；主色预设为 `blue`（默认）、`teal`、`orange`、`pink`、`violet` 共 5 个，通过 `[data-accent]` 切换 `--primary`、焦点环、选中态与图表色；`pureBlack` 默认关闭，仅在暗色主题下通过 `[data-pure-black='true'].dark` 将页面背景设为纯黑并保持卡片/块/嵌入层级。
- 外观偏好由 `src/theme/ThemeProvider.tsx` 管理，写入浏览器 `localStorage` 的 `rk98pro-monitor.ui.v1`；缺失、无法解析或字段非法时回退默认值。保存外观偏好不调用任何 Tauri 命令、不写入键盘；历史与通知偏好仍由 Rust 后端保存，互不影响。

## 组件层（shadcn/ui）

- 项目内可编辑的 shadcn/ui 组件位于 `src/components/ui/`，统一采用 **Radix 底层**（复用 `@radix-ui/react-dialog`，不混用 Base UI）；`components.json` 的 `style` 为 `radix-nova`，CSS 变量样式文件为 `src/styles.css`，`@/*` 映射到 `src/*`（`vite.config.ts`、`vitest.config.ts` 与 `tsconfig.app.json` 同步）。
- 当前组件清单：`alert`、`badge`、`button`、`card`、`dialog`、`separator`、`sonner`、`switch`、`toggle-group`、`tooltip`；`cn` 工具位于 `src/lib/utils.ts`。
- Toast 统一使用 Sonner：应用根节点挂载 `components/ui/sonner.tsx` 的 `<Toaster>`（随当前亮暗主题与语义色变量显示成功/错误状态），旧手写 `ToastViewport` 已移除；业务代码继续通过 `store/ui.ts` 的 `pushToast(message, tone)` 触发，内部映射到 `toast.success` / `toast.error` / `toast`。
- 不再新增或恢复旧自绘 Toast；如需新增控件，优先基于 Radix 添加 shadcn 组件源码到 `components/ui/`，不引入 Recharts、Vaul、Motion 等重量级依赖。

## 不做

- 不提供改键、灯光编辑、键盘设置、无线切换、备份恢复或诊断写入。
- 不发送任何键盘写命令；状态通道只实现 GET。
- 不支持蓝牙模式下的状态读取（蓝牙没有 raw HID 通道）。

## VIA

上位机不提供键盘配置写入；键位、灯效、侧灯模式、电源和 RGB 录制仍由 VIA 修改。VIA 的 `System` 菜单分为：

- `Lighting → Side Light`：保存 6 颗侧灯的模式值；当前构建未启用持久侧灯驱动，该选项只保存模式。充电、连接和低电状态提示仍由固件通过 RGB Matrix 使用侧灯。
- `System → General`：睡眠超时、防连击、电量/连接状态和“在键盘上显示电量”。
- `System → Power`：空闲调光/关灯、USB 省电、低电阈值与低电亮度、状态灯和电源状态。

## 开发

前端使用 Tauri 2 + React 19 + Vite + TypeScript strict + Tailwind CSS 4 + shadcn/ui（Radix 底层），Rust 侧使用 hidapi。

```text
host/
├── components.json           shadcn/ui 配置（radix-nova、@/* 别名、CSS 变量）
├── src/
│   ├── components/           应用外壳、标题栏、错误提示与基础 UI
│   │   └── ui/               shadcn/ui 组件源码（见“组件层”）
│   ├── features/
│   │   ├── overview/         状态页（电池环、指标、锁定键、事件）
│   │   ├── battery/          电量历史与显示平滑
│   │   ├── wpm/              WPM 统计
│   │   ├── notifications/    通知设置对话框
│   │   └── appearance/       外观设置页
│   ├── theme/                ThemeProvider 与外观偏好持久化
│   ├── lib/api.ts            唯一 Tauri invoke 入口
│   ├── lib/queries.ts        TanStack Query
│   ├── lib/types.ts          状态快照类型与标签
│   ├── lib/utils.ts          cn 工具
│   └── store/ui.ts           Toast 封装（内部调用 Sonner）
└── src-tauri/src/
    ├── device.rs           打开 VIA HID、GET 0x22、读取 0xE0 事件
    ├── status.rs           快照解析与显示归一化
    ├── monitor/
    │   ├── mod.rs          共享状态与命令侧方法
    │   ├── tracker.rs      低电/充满/断连通知状态机
    │   ├── runner.rs       心跳、事件循环与重连
    │   └── publisher.rs    状态、历史、WPM 发布与落盘
    ├── wpm.rs              WPM 统计
    ├── history.rs          电量采样与事件
    ├── preferences.rs      通知偏好
    └── tray.rs / icon.rs / storage.rs
```

### 验证

```bash
cd host
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm exec playwright install --with-deps chromium
pnpm test:e2e
cargo fmt --manifest-path src-tauri/Cargo.toml -- --check
cargo clippy --manifest-path src-tauri/Cargo.toml --locked --all-targets -- -D warnings
cargo test --manifest-path src-tauri/Cargo.toml
```

固件电源/电池纯逻辑测试在仓库根目录运行：

```bash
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
```

## Linux 安装与 HID 权限

- deb / rpm 会把 `99-rk98pro.rules` 安装到 `/usr/lib/udev/rules.d/`，安装后重新插拔键盘或接收器即可。
- AppImage 不会自动安装系统规则，需要手动执行：

```bash
sudo cp 99-rk98pro.rules /etc/udev/rules.d/99-rk98pro.rules
sudo udevadm control --reload-rules
sudo udevadm trigger
```

然后重新插拔键盘或 2.4G 接收器。规则文件位于仓库 `host/packaging/99-rk98pro.rules`，匹配 VID `342d`、PID `e451`，并给本地活动会话用户授予 hidraw 访问权限（`TAG+="uaccess"`）。

## 协议

传输使用 VIA raw HID：32 字节报告，`usage_page=0xFF60`、`usage=0x61`。2.4G 模式由接收器透传；USB 模式由键盘自身提供。

上位机只发送一个只读请求：

```text
[CMD_CUSTOM_GET_VALUE, 0, 0x22]
```

固件不实现 `0x22` 的 SET；如果收到写请求会返回 `unhandled`。VIA 自己的 `0x10`–`0x21` 配置 ID 不受影响。

### 状态快照

GET 响应的 `value_data[3..]` 和事件 payload 使用同一份 23 字节快照：

```text
[0]  version             快照协议版本，当前 1（上位机只接受 1）
[1]  seq                 状态变化序号
[2]  fw_major            固件发布版本主版本（与 keyboard.json version 一致，当前 1.0.6）
[3]  fw_minor            固件发布版本次版本
[4]  fw_patch            固件发布版本修订号
[5]  settings_version    HS_SETTINGS_VERSION（EEPROM 设置布局版本，当前 2）
[6]  battery             0~100，0xFF 未知
[7]  charging            0=放电 1=充电 2=充满 0xFF 未知
[8]  link                0=none 1=pairing 2=connected 3=disconnected 4=reject
[9]  mode                0=USB 1~3=BT 6=2.4G
[10] power_state         0=Active 1=Charging 2=Full 3=Low 4=Dim 5=Off
[11] flags               online/low_bat/usb/rgbrec/rgb_on/anti_bounce/mac
[12] locks               caps/num/scroll/win/caps_word
[13] layer
[14] default_layer
[15] wpm
[16] idle_seconds_lo
[17] idle_seconds_hi
[18] rgbrec_channel      0~3，0xFF 未录制
[19] rgb_mode
[20] rgb_brightness
[21] wireless_version
[22] reserved
```

`fw_*` 仅用于显示固件发布版本，不用于协议兼容判断；协议兼容性看 `version`（快照协议版本）。`settings_version` 是 EEPROM 设置布局版本，与发布版本无关。上位机只接受快照版本 `1`；快照版本 `3` 的旧固件会被拒绝并提示更新固件。

### 事件

```text
[0] 0xE0
[1] 0x01（状态事件）
[2] 23
[3..25] snapshot
```

GET `0x22` 同时把主机会话续期 60 秒。只有会话有效时固件才推送事件；主机停止请求 60 秒后停止推送。

事件触发字段：充电、链路、模式、电源阶段、flags、锁定键、层、录制通道、RGB 模式/亮度；电量变化在 60 秒节流窗口允许时推送。其他状态事件会携带最新电量，WPM 和空闲秒数不单独触发事件。

上位机处理规则：

- GET 响应永远采纳，并把 `seq` 设为新基线；
- 事件只在 `seq` 比基线新时采纳；
- 事件丢失时由下一次心跳 GET 校正；
- 窗口聚焦时电量在 5 秒内通过事件或 1 秒心跳校正；失焦或托盘隐藏时由 30 秒心跳校正。

### 心跳

- 窗口聚焦：每 1 秒一次 GET，同时为 WPM 提供采样；
- 窗口失焦或托盘隐藏：每 30 秒一次 GET；
- 事件轮询：聚焦时最多等待 200ms，失焦/托盘时最多 1 秒；立即刷新会打断等待；
- `status-updated` 是 UI 主路径，React Query 的 30 秒读取只作事件丢失/重连兜底；
- `useWpmStats` 的 2 秒查询只读本机内存，不产生 HID 或磁盘 I/O，托盘态保留该节拍；
- 断连判定：连续 60 秒无响应。

状态 GET 不重置空闲计时器、无线 blink 计时器，也不按用户活动处理；监控不会阻止键盘调光、关灯或休眠。

### 只读约束

Tauri 命令只有：

```text
get_status
get_monitor_error
refresh
get_history
get_wpm_stats
reset_wpm_stats
get_preferences
set_preferences
test_notification
```

`reset_wpm_stats` 和 `set_preferences` 只写本机内存/JSON，不写键盘。`get_monitor_error` 与 `monitor-error` 事件只读本机诊断状态，不改变协议；`status-updated` payload 保持不变。

## 故障排查

- **旧固件**：提示“固件不支持只读状态通道”或快照版本不兼容时，刷入与上位机同版本的固件；不要降级上位机硬连旧快照。
- **Linux 权限/udev**：提示无法访问 HID 接口时，确认 deb/rpm 已安装规则，或按上面的 AppImage 步骤手动安装；运行 `sudo udevadm control --reload-rules` 后重新插拔。
- **未找到设备**：确认使用 USB 有线或 2.4G 接收器；蓝牙模式没有 raw HID。接收器未插入、键盘处于蓝牙模式或接口被其他程序独占时都会显示该提示。
- **HID 超时**：重新插拔键盘/接收器；若仍失败，检查是否有其他 VIA/监控程序占用 `usage_page=0xFF60, usage=0x61` 接口。

## 已知限制

- 蓝牙模式没有 raw HID，上位机显示离线；请使用 USB 或 2.4G。
- WPM 在窗口聚焦时按 1 秒采样；失焦或托盘隐藏时降为 30 秒，曲线会变稀疏。读取统计时按当前时间过滤最近 5 分钟窗口；离线超过 5 分钟后 5 分钟平均归零且样本列表为空，当前 WPM 归零。
- 历史按 30 秒防抖落盘；存储可写且进程持续调度时，异常退出最多丢失 30 秒未落盘采样。
- 充满判定由固件统一处理；上位机在电量低于 98% 时会把 `FULL` 降级为充电中作为第二道防线。
