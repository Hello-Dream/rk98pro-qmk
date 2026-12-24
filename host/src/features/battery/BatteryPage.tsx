import { useMemo, useState } from 'react';
import { format } from 'date-fns';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useHistory, useStatus } from '../../lib/queries';
import {
  MODE_UNKNOWN,
  batteryLabel,
  chargingLabel,
  effectiveCharging,
  modeLabel,
} from '../../lib/types';
import { batteryStats, buildBatterySegments, smoothBatterySeries } from './battery';

const RANGES = [
  { label: '6 小时', seconds: 6 * 3600 },
  { label: '24 小时', seconds: 24 * 3600 },
  { label: '7 天', seconds: 7 * 86400 },
];

export default function BatteryPage() {
  const history = useHistory().data;
  const status = useStatus().data ?? null;
  const [range, setRange] = useState(24 * 3600);

  const rawSamples = useMemo(() => history?.samples ?? [], [history]);
  const latest = rawSamples.at(-1)?.t ?? 0;
  const start = latest - range;

  const rangeSamples = useMemo(
    () => rawSamples.filter((sample) => sample.t >= start && sample.t <= latest),
    [rawSamples, start, latest],
  );

  const smoothed = useMemo(() => smoothBatterySeries(rangeSamples), [rangeSamples]);
  const segments = useMemo(
    () => buildBatterySegments(smoothed, start, latest),
    [smoothed, start, latest],
  );
  const stats = useMemo(() => batteryStats(rangeSamples), [rangeSamples]);
  const hasData = segments.some((segment) => segment.points.length > 0);

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader className="flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <CardTitle>电量历史</CardTitle>
            <CardDescription>每 5 分钟或状态变化时采样，最多保留 7 天</CardDescription>
          </div>
          <ToggleGroup
            type="single"
            value={String(range)}
            aria-label="电量范围"
            onValueChange={(value) => {
              if (value) {
                setRange(Number(value));
              }
            }}
          >
            {RANGES.map((item) => (
              <ToggleGroupItem
                key={item.seconds}
                value={String(item.seconds)}
                aria-label={item.label}
              >
                {item.label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </CardHeader>

        <div className="relative h-72 overflow-hidden rounded-2xl bg-surface-inset">
          {hasData ? (
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="h-full w-full text-primary"
              aria-label="电量历史曲线"
            >
              {[25, 50, 75].map((line) => (
                <line
                  key={line}
                  x1="0"
                  y1={line}
                  x2="100"
                  y2={line}
                  stroke="var(--border)"
                  strokeWidth="0.4"
                />
              ))}
              {segments.map((segment, index) =>
                segment.points.length === 1 ? (
                  <circle
                    key={index}
                    cx={segment.points[0].x}
                    cy={segment.points[0].y}
                    r="0.8"
                    fill="currentColor"
                  />
                ) : (
                  <polyline
                    key={index}
                    points={segment.points
                      .map((point) => `${point.x.toFixed(2)},${point.y.toFixed(2)}`)
                      .join(' ')}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.2"
                    vectorEffect="non-scaling-stroke"
                  />
                ),
              )}
            </svg>
          ) : (
            <div className="grid h-full place-items-center px-4 text-center text-sm text-muted-foreground">
              还没有足够的采样数据
            </div>
          )}
          <div className="pointer-events-none absolute inset-y-0 left-1.5 flex flex-col justify-between py-2 text-[10px] text-muted-foreground tabular-nums">
            <span>100%</span>
            <span>50%</span>
            <span>0%</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
          {[
            ['当前', stats.current == null ? '--' : `${stats.current}%`],
            ['区间平均', stats.average == null ? '--' : `${stats.average}%`],
            ['区间最低', stats.minimum == null ? '--' : `${stats.minimum}%`],
            ['采样点', String(stats.count)],
          ].map(([label, value]) => (
            <div key={label} className="min-w-0 rounded-xl bg-surface-block px-3.5 py-3">
              <p className="text-xs text-muted-foreground">{label}</p>
              <strong className="mt-1 block text-lg font-semibold text-foreground tabular-nums">
                {value}
              </strong>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>当前电池</CardTitle>
              <CardDescription>来自键盘的最新读数</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              {[
                ['电量', batteryLabel(status?.battery ?? stats.current)],
                ['充电', chargingLabel(effectiveCharging(status))],
                ['模式', modeLabel(status?.mode ?? MODE_UNKNOWN)],
                [
                  '最后更新',
                  status?.updatedAt
                    ? format(status.updatedAt * 1000, 'yyyy-MM-dd HH:mm:ss')
                    : '--',
                ],
              ].map(([label, value]) => (
                <div key={label} className="rounded-xl bg-surface-block px-3.5 py-3">
                  <dt className="text-xs text-muted-foreground">{label}</dt>
                  <dd className="mt-1 font-medium text-foreground tabular-nums">{value}</dd>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>记录说明</CardTitle>
              <CardDescription>数据仅保存在本机</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-sm leading-relaxed text-muted-foreground">
              上位机启动后开始记录；键盘休眠或断连时会留下空档，不会把缺失数据补成直线。
              曲线只做显示平滑，统计仍使用原始采样值。历史文件位于应用数据目录，卸载程序不会自动删除。
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
