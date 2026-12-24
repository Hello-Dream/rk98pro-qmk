import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import BatteryPage from './BatteryPage';

const defaultSamples = [
  { t: 0, battery: 80, charging: 0, link: 2, mode: 6, online: true },
  { t: 60, battery: null, charging: 0, link: 255, mode: 255, online: false },
  { t: 120, battery: 79, charging: 0, link: 2, mode: 6, online: true },
];

const mocks = vi.hoisted(() => ({
  history: {
    samples: [] as Array<{
      t: number;
      battery: number | null;
      charging: number;
      link: number;
      mode: number;
      online: boolean;
    }>,
    events: [],
  },
  status: {
    seq: 1,
    version: 1,
    firmwareVersion: '1.0.1',
    settingsVersion: 1,
    battery: 79,
    charging: 0,
    link: 2,
    mode: 6,
    powerState: 0,
    flags: 1,
    locks: 0,
    layer: 0,
    defaultLayer: 0,
    wpm: 0,
    idleSeconds: 0,
    rgbrecChannel: null,
    rgbMode: 0,
    rgbBrightness: 90,
    wirelessVersion: 1,
    online: true,
    updatedAt: 1_700_000_000,
  },
}));

vi.mock('../../lib/queries', () => ({
  useHistory: () => ({ data: mocks.history }),
  useStatus: () => ({ data: mocks.status }),
}));

describe('电量历史页', () => {
  beforeEach(() => {
    mocks.history.samples = defaultSamples.map((sample) => ({ ...sample }));
  });

  it('默认 24 小时并展示统计与离线断线', () => {
    render(<BatteryPage />);

    expect(screen.getByText('电量历史')).toBeInTheDocument();
    expect(screen.getAllByText('79%').length).toBeGreaterThan(0);
    expect(screen.getAllByText('2').length).toBeGreaterThan(0);
    expect(document.querySelectorAll('circle').length).toBe(2);
    expect(screen.getByRole('radio', { name: '24 小时' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    expect(screen.getByText(/仅保存在本机/)).toBeInTheDocument();
  });

  it('切换 6 小时与 7 天时更新语义选中态', () => {
    render(<BatteryPage />);

    const sixHours = screen.getByRole('radio', { name: '6 小时' });
    const twentyFourHours = screen.getByRole('radio', { name: '24 小时' });
    const sevenDays = screen.getByRole('radio', { name: '7 天' });

    fireEvent.click(sixHours);
    expect(sixHours).toHaveAttribute('aria-checked', 'true');
    expect(twentyFourHours).toHaveAttribute('aria-checked', 'false');

    fireEvent.click(sevenDays);
    expect(sevenDays).toHaveAttribute('aria-checked', 'true');
    expect(sevenDays).toHaveAttribute('data-state', 'on');
  });

  it('没有采样数据时显示空状态', () => {
    mocks.history.samples = [];
    render(<BatteryPage />);

    expect(screen.getByText('还没有足够的采样数据')).toBeInTheDocument();
    expect(document.querySelectorAll('circle')).toHaveLength(0);
    expect(screen.getAllByText('--').length).toBeGreaterThanOrEqual(3);
  });
});
