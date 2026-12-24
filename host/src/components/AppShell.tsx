import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  BatteryCharging,
  Bell,
  Gauge,
  Palette,
  RefreshCw,
  type LucideIcon,
} from 'lucide-react';
import { useRefresh, useStatus } from '../lib/queries';
import { useDeviceEvents } from '../lib/events';
import { isOnline, statusSummary } from '../lib/types';
import { useUiStore } from '../store/ui';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import NotificationSettingsDialog from '../features/notifications/NotificationSettingsDialog';
import MonitorErrorBanner from './MonitorErrorBanner';

type LayoutMode = 'expanded' | 'rail' | 'dock';

interface NavItem {
  to: string;
  label: string;
  title: string;
  icon: LucideIcon;
}

const NAV: NavItem[] = [
  { to: '/', label: '状态', icon: Gauge, title: '键盘状态' },
  { to: '/battery', label: '电量', icon: BatteryCharging, title: '电量历史' },
  { to: '/appearance', label: '外观', icon: Palette, title: '外观' },
];

function layoutModeForWidth(width: number): LayoutMode {
  if (width > 840) {
    return 'expanded';
  }
  if (width > 600) {
    return 'rail';
  }
  return 'dock';
}

function useLayoutMode(): LayoutMode {
  const [mode, setMode] = useState<LayoutMode>(() =>
    layoutModeForWidth(typeof window === 'undefined' ? 1024 : window.innerWidth),
  );

  useEffect(() => {
    const update = () => setMode(layoutModeForWidth(window.innerWidth));
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  return mode;
}

export default function AppShell() {
  useDeviceEvents();
  const location = useLocation();
  const status = useStatus().data ?? null;
  const refresh = useRefresh();
  const pushToast = useUiStore((state) => state.pushToast);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const mode = useLayoutMode();
  const page = NAV.find((item) => item.to === location.pathname) ?? NAV[0];

  const online = isOnline(status);
  const summary = statusSummary(status);

  const sidebarLinkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      'flex items-center rounded-xl text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface-card',
      mode === 'expanded' ? 'gap-3 px-3 py-2.5' : 'size-10 justify-center',
      isActive
        ? 'bg-accent text-accent-foreground'
        : 'text-muted-foreground hover:bg-surface-block hover:text-foreground',
    );

  return (
    <TooltipProvider>
      <div className="flex h-full min-h-0 min-w-0 overflow-hidden bg-background text-foreground">
        {mode !== 'dock' ? (
          <aside
            className={cn(
              'flex shrink-0 flex-col border-r border-border bg-surface-card',
              mode === 'expanded' ? 'w-52 p-3' : 'w-16 items-center p-2',
            )}
          >
            {mode === 'expanded' ? (
              <div className="flex items-center gap-2.5 px-2 pt-1 pb-5">
                <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary text-xs font-bold text-primary-foreground">
                  RK
                </div>
                <div className="min-w-0">
                  <div className="truncate text-sm leading-tight font-semibold">RK98PRO</div>
                  <div className="text-[11px] text-muted-foreground">Monitor</div>
                </div>
              </div>
            ) : (
              <div className="mb-3 grid size-9 shrink-0 place-items-center rounded-xl bg-primary text-xs font-bold text-primary-foreground">
                RK
              </div>
            )}

            <nav
              aria-label="主导航"
              className={cn(
                'flex flex-1 flex-col',
                mode === 'expanded' ? 'gap-1' : 'items-center gap-2',
              )}
            >
              {NAV.map(({ to, label, icon: Icon }) =>
                mode === 'expanded' ? (
                  <NavLink
                    key={to}
                    to={to}
                    end={to === '/'}
                    aria-label={label}
                    className={sidebarLinkClass}
                  >
                    <Icon className="size-4 shrink-0" aria-hidden="true" />
                    {label}
                  </NavLink>
                ) : (
                  <Tooltip key={to}>
                    <TooltipTrigger asChild>
                      <NavLink
                        to={to}
                        end={to === '/'}
                        aria-label={label}
                        className={sidebarLinkClass}
                      >
                        <Icon className="size-4 shrink-0" aria-hidden="true" />
                      </NavLink>
                    </TooltipTrigger>
                    <TooltipContent side="right">{label}</TooltipContent>
                  </Tooltip>
                ),
              )}
            </nav>

            <Separator className={mode === 'expanded' ? 'my-3' : 'my-2 w-8'} />

            {mode === 'expanded' ? (
              <div className="rounded-2xl bg-surface-block p-3 text-xs">
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      'size-2 shrink-0 rounded-full',
                      online ? 'bg-success' : 'bg-muted-foreground',
                    )}
                    aria-hidden="true"
                  />
                  <strong>{online ? '已连接' : '未连接'}</strong>
                </div>
                <p className="mt-1 line-clamp-2 text-muted-foreground">{summary}</p>
              </div>
            ) : (
              <Tooltip>
                <TooltipTrigger asChild>
                  <div
                    role="status"
                    aria-label={online ? '已连接' : '未连接'}
                    className="grid size-10 place-items-center rounded-xl bg-surface-block"
                  >
                    <span
                      className={cn(
                        'size-2.5 rounded-full',
                        online ? 'bg-success' : 'bg-muted-foreground',
                      )}
                      aria-hidden="true"
                    />
                  </div>
                </TooltipTrigger>
                <TooltipContent side="right">
                  {online ? `已连接 · ${summary}` : '未连接'}
                </TooltipContent>
              </Tooltip>
            )}
          </aside>
        ) : null}

        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
            <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 px-4 py-3 sm:gap-3 sm:px-6 sm:py-4">
              <div className="min-w-0">
                <p className="truncate text-[10px] font-medium tracking-[0.18em] text-muted-foreground uppercase sm:text-[11px]">
                  RK98PRO 三模键盘
                </p>
                <h1 className="mt-0.5 truncate text-lg font-semibold tracking-tight text-foreground sm:text-xl">
                  {page.title}
                </h1>
              </div>

              <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                <Badge variant={online ? 'success' : 'secondary'} className="gap-1.5">
                  <span
                    className={cn(
                      'size-1.5 rounded-full',
                      online ? 'bg-success' : 'bg-muted-foreground',
                    )}
                    aria-hidden="true"
                  />
                  {online ? '在线' : '离线'}
                </Badge>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label="通知设置"
                      title="通知设置"
                      onClick={() => setNotificationsOpen(true)}
                    >
                      <Bell className="size-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>通知设置</TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label="立即刷新"
                      title="立即刷新"
                      aria-busy={refresh.isPending}
                      disabled={refresh.isPending}
                      onClick={() => {
                        refresh.mutate(undefined, {
                          onSuccess: () => pushToast('已请求刷新', 'success'),
                          onError: (error) => pushToast(String(error), 'error'),
                        });
                      }}
                    >
                      <RefreshCw
                        className={cn('size-4', refresh.isPending && 'animate-spin')}
                      />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>立即刷新</TooltipContent>
                </Tooltip>
              </div>
            </header>

            <div className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto">
              <div className="mx-auto w-full max-w-6xl px-4 py-4 sm:px-6 sm:py-5">
                <MonitorErrorBanner />
                <Outlet />
              </div>
            </div>
          </main>

          {mode === 'dock' ? (
            <nav
              aria-label="主导航"
              className="flex shrink-0 items-center justify-around gap-1 border-t border-border bg-surface-card px-2 py-1.5"
            >
              {NAV.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={to === '/'}
                  aria-label={label}
                  className={({ isActive }) =>
                    cn(
                      'flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-xl px-2 py-1.5 text-[11px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring',
                      isActive
                        ? 'bg-accent text-accent-foreground'
                        : 'text-muted-foreground hover:bg-surface-block hover:text-foreground',
                    )
                  }
                >
                  <Icon className="size-4" aria-hidden="true" />
                  <span>{label}</span>
                </NavLink>
              ))}
            </nav>
          ) : null}
        </div>

        <NotificationSettingsDialog
          open={notificationsOpen}
          onOpenChange={setNotificationsOpen}
        />
      </div>
    </TooltipProvider>
  );
}
