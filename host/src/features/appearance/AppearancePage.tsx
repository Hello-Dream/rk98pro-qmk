import { Check, Monitor, Moon, Palette, Sun, SunMoon } from 'lucide-react';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { cn } from '@/lib/utils';
import {
  ACCENT_PRESETS,
  type ThemeMode,
  useTheme,
} from '@/theme/ThemeProvider';

const THEME_OPTIONS: Array<{
  value: ThemeMode;
  label: string;
  icon: typeof Monitor;
}> = [
  { value: 'system', label: '跟随系统', icon: Monitor },
  { value: 'light', label: '亮色', icon: Sun },
  { value: 'dark', label: '暗色', icon: Moon },
];

export default function AppearancePage() {
  const { themeMode, accent, pureBlack, resolvedTheme, setThemeMode, setAccent, setPureBlack } =
    useTheme();

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader>
          <div>
            <CardTitle>主题模式</CardTitle>
            <CardDescription>选择亮色、暗色，或跟随系统外观自动切换。</CardDescription>
          </div>
          <CardAction>
            <SunMoon className="size-5 text-primary" />
          </CardAction>
        </CardHeader>
        <CardContent>
          <ToggleGroup
            type="single"
            value={themeMode}
            aria-label="主题模式"
            onValueChange={(value) => {
              if (value) {
                setThemeMode(value as ThemeMode);
              }
            }}
          >
            {THEME_OPTIONS.map(({ value, label, icon: Icon }) => (
              <ToggleGroupItem
                key={value}
                value={value}
                aria-label={label}
                className="gap-1.5 px-4"
              >
                <Icon className="size-3.5" aria-hidden="true" />
                {label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>主色</CardTitle>
            <CardDescription>按钮、选中态、图表与焦点环会同步使用所选主色。</CardDescription>
          </div>
          <CardAction>
            <Palette className="size-5 text-primary" />
          </CardAction>
        </CardHeader>
        <CardContent>
          <div role="group" aria-label="主色预设" className="flex flex-wrap gap-3">
            {ACCENT_PRESETS.map((preset) => {
              const selected = accent === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  data-accent={preset.id}
                  aria-label={`主色：${preset.label}`}
                  aria-pressed={selected}
                  onClick={() => setAccent(preset.id)}
                  className={cn(
                    'group flex min-w-[76px] flex-1 flex-col items-center gap-2 rounded-2xl px-3 py-3 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring',
                    selected
                      ? 'bg-accent text-accent-foreground'
                      : 'bg-surface-block text-muted-foreground hover:bg-surface-inset',
                  )}
                >
                  <span
                    className={cn(
                      'grid size-9 place-items-center rounded-full bg-primary text-primary-foreground shadow-sm transition-transform group-active:scale-95',
                      selected && 'ring-2 ring-ring ring-offset-2 ring-offset-surface-card',
                    )}
                  >
                    {selected ? <Check className="size-4" /> : null}
                  </span>
                  <span className="text-xs font-medium">{preset.label}</span>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>纯黑模式</CardTitle>
            <CardDescription>
              暗色主题下把页面背景设为纯黑，卡片与块仍保持层级；亮色主题不生效。
            </CardDescription>
          </div>
          <Switch
            aria-label="纯黑模式"
            checked={pureBlack}
            onCheckedChange={setPureBlack}
          />
        </CardHeader>
        <CardContent>
          <p className="text-xs text-muted-foreground">
            当前主题：{resolvedTheme === 'dark' ? '暗色' : '亮色'}
            {pureBlack ? '（已开启纯黑模式）' : ''}
          </p>
        </CardContent>
      </Card>

      <p className="px-1 text-xs text-muted-foreground">仅保存在本机，不会写入键盘。</p>
    </div>
  );
}
