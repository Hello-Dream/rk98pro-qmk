import { BatteryCharging, Link2, Radio, WifiOff } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useHistory, useStatus } from '../../lib/queries';
import { cn } from '@/lib/utils';
import WpmCard from '../wpm/WpmCard';
import {
  FLAG_ANTI_BOUNCE,
  FLAG_MAC,
  FLAG_RGBREC,
  FLAG_RGB_ON,
  LINK_UNKNOWN,
  MODE_UNKNOWN,
  POWER_UNKNOWN,
  batteryLabel,
  chargingLabel,
  effectiveCharging,
  hasFlag,
  isOnline,
  linkLabel,
  lockLabels,
  modeLabel,
  powerLabel,
  statusSummary,
} from '../../lib/types';

export default function OverviewPage() {
  const status = useStatus().data ?? null;
  const history = useHistory().data;
  const online = isOnline(status);
  const battery = status?.battery ?? null;
  const charging = effectiveCharging(status);
  const events = history?.events.slice(-5).reverse() ?? [];
  const locks = lockLabels(status);

  return (
    <div className="space-y-5">
      {!online ? (
        <Alert variant="warning">
          <WifiOff />
          <div className="min-w-0">
            <AlertTitle>键盘当前未连接</AlertTitle>
            <AlertDescription>
              请使用 USB 有线或 2.4G 接收器；蓝牙模式不提供 raw HID 状态通道。
            </AlertDescription>
          </div>
        </Alert>
      ) : null}

      <Card>
        <div className="grid items-center gap-6 md:grid-cols-[220px_minmax(0,1fr)]">
          <div className="flex items-center justify-center">
            <div className="relative grid size-44 place-items-center sm:size-48">
              <svg
                viewBox="0 0 200 200"
                className="absolute inset-0 size-full -rotate-90 text-primary"
                aria-hidden="true"
              >
                <circle
                  cx="100"
                  cy="100"
                  r="86"
                  fill="none"
                  stroke="var(--surface-block)"
                  strokeWidth="10"
                />
                {battery != null && battery > 0 ? (
                  <circle
                    cx="100"
                    cy="100"
                    r="86"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="10"
                    strokeLinecap="round"
                    pathLength="100"
                    strokeDasharray={`${battery} 100`}
                    className="transition-[stroke-dasharray] duration-500"
                  />
                ) : null}
              </svg>
              <div className="relative text-center">
                <div className="text-5xl font-semibold tracking-tight tabular-nums">
                  {batteryLabel(battery).replace('%', '')}
                  <span className="ml-0.5 text-lg font-medium text-muted-foreground">%</span>
                </div>
                <div className="mt-1 text-xs text-muted-foreground">{chargingLabel(charging)}</div>
              </div>
            </div>
          </div>

          <div className="flex min-w-0 flex-col justify-center">
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  'size-2.5 shrink-0 rounded-full',
                  online ? 'bg-success' : 'bg-muted-foreground',
                )}
                aria-hidden="true"
              />
              <strong className="truncate text-lg font-semibold tracking-tight">
                {statusSummary(status)}
              </strong>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              {online
                ? `${modeLabel(status?.mode ?? MODE_UNKNOWN)} · ${linkLabel(status?.link ?? LINK_UNKNOWN)}`
                : '等待键盘唤醒或插入接收器'}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Button asChild>
                <Link to="/battery">
                  <BatteryCharging className="size-4" />
                  查看电量历史
                </Link>
              </Button>
              <span
                className="text-xs text-muted-foreground"
                title={`设置 ${status?.settingsVersion ?? '--'} · 快照 ${status?.version ?? '--'} · 无线模块 ${status?.wirelessVersion ?? '--'}`}
              >
                固件 {status?.firmwareVersion ?? '--'}
              </span>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              更新于{' '}
              {status?.updatedAt
                ? formatDistanceToNow(status.updatedAt * 1000, { addSuffix: true, locale: zhCN })
                : '--'}
            </p>
          </div>
        </div>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ['当前模式', modeLabel(status?.mode ?? MODE_UNKNOWN), 'USB / 2.4G / 蓝牙'],
          ['链路状态', linkLabel(status?.link ?? LINK_UNKNOWN), '接收器或蓝牙连接'],
          ['电源状态', powerLabel(status?.powerState ?? POWER_UNKNOWN), '空闲调光 / 休眠阶段'],
          [
            '当前层 / 默认层',
            `${status?.layer ?? '--'} / ${status?.defaultLayer ?? '--'}`,
            '键盘当前活动层',
          ],
        ].map(([label, value, hint]) => (
          <Card key={label} className="gap-0 p-4 sm:p-5">
            <p className="text-xs font-medium text-muted-foreground">{label}</p>
            <strong className="mt-2 block text-2xl font-semibold tracking-tight text-foreground tabular-nums">
              {value}
            </strong>
            <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>锁定键与布局</CardTitle>
              <CardDescription>来自键盘状态快照</CardDescription>
            </div>
            <CardAction>
              <Link2 className="size-5 text-primary" />
            </CardAction>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {locks.map((lock) => (
              <Badge
                key={lock.label}
                variant={lock.active ? 'soft' : 'secondary'}
                className="gap-2 px-3 py-1.5 text-sm"
              >
                {lock.label}
                <span className="text-xs opacity-70">{lock.active ? '开' : '关'}</span>
              </Badge>
            ))}
            <Badge
              variant={hasFlag(status, FLAG_MAC) ? 'soft' : 'secondary'}
              className="px-3 py-1.5 text-sm"
            >
              {hasFlag(status, FLAG_MAC) ? 'macOS 布局' : 'Windows 布局'}
            </Badge>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>灯光与功能</CardTitle>
              <CardDescription>背光、录制与防连击状态</CardDescription>
            </div>
            <CardAction>
              <Radio className="size-5 text-primary" />
            </CardAction>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              {[
                ['背光', hasFlag(status, FLAG_RGB_ON) ? '开启' : '关闭'],
                ['亮度', status?.rgbBrightness == null ? '--' : String(status.rgbBrightness)],
                [
                  'RGB 录制',
                  hasFlag(status, FLAG_RGBREC)
                    ? `通道 ${status?.rgbrecChannel == null ? '?' : status.rgbrecChannel + 1}`
                    : '未录制',
                ],
                ['防连击', hasFlag(status, FLAG_ANTI_BOUNCE) ? '开启' : '关闭'],
                ['无线模块', status?.wirelessVersion ? String(status.wirelessVersion) : '--'],
                ['空闲时间', status == null ? '--' : `${status.idleSeconds}s`],
              ].map(([label, value]) => (
                <div key={label} className="rounded-xl bg-surface-block px-3.5 py-3">
                  <dt className="text-xs text-muted-foreground">{label}</dt>
                  <dd className="mt-1 font-medium text-foreground tabular-nums">{value}</dd>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>
      </div>

      <WpmCard />

      <Card>
        <CardHeader>
          <div>
            <CardTitle>最近事件</CardTitle>
            <CardDescription>低电、充满与连接变化</CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          {events.length ? (
            <ul className="space-y-2">
              {events.map((event) => (
                <li
                  key={`${event.t}-${event.title}`}
                  className="rounded-xl bg-surface-block px-3.5 py-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <strong className="min-w-0 text-sm font-medium text-foreground">
                      {event.title}
                    </strong>
                    <span className="shrink-0 text-[11px] text-muted-foreground">
                      {formatDistanceToNow(event.t * 1000, { addSuffix: true, locale: zhCN })}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{event.message}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">暂无事件</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
