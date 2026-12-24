import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import OverviewPage from './OverviewPage';

const mocks = vi.hoisted(() => ({
  historyData: {
    samples: [] as unknown[],
    events: [] as Array<{ t: number; kind: string; title: string; message: string }>,
  },
  statusData: null as Record<string, unknown> | null,
}));

vi.mock('../../lib/queries', () => ({
  useStatus: () => ({ data: mocks.statusData }),
  useHistory: () => ({ data: mocks.historyData }),
}));

vi.mock('../wpm/WpmCard', () => ({
  default: () => <div>WPM 统计卡片</div>,
}));

function renderPage() {
  return render(
    <MemoryRouter>
      <OverviewPage />
    </MemoryRouter>,
  );
}

function baseStatus(overrides: Record<string, unknown> = {}) {
  return {
    seq: 1,
    version: 1,
    firmwareVersion: '1.0.1',
    settingsVersion: 1,
    battery: 82,
    charging: 0,
    link: 2,
    mode: 6,
    powerState: 0,
    flags: 1,
    locks: 1,
    layer: 2,
    defaultLayer: 0,
    wpm: 64,
    idleSeconds: 3,
    rgbrecChannel: null,
    rgbMode: 0,
    rgbBrightness: 90,
    wirelessVersion: 1,
    online: true,
    updatedAt: 1_700_000_000,
    ...overrides,
  };
}

describe('键盘状态仪表盘', () => {
  beforeEach(() => {
    mocks.statusData = baseStatus();
    mocks.historyData.events = [
      {
        t: 1_700_000_000,
        kind: 'low_battery',
        title: 'RK98PRO 电量低',
        message: '电量已降至 15%',
      },
    ];
  });

  it('显示电量、连接、层、锁定键和 WPM 卡片', () => {
    renderPage();

    expect(screen.getByText('82')).toBeInTheDocument();
    expect(screen.getAllByText(/2.4G/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/已连接/).length).toBeGreaterThan(0);
    expect(screen.getByText('2 / 0')).toBeInTheDocument();
    expect(screen.getByText('Caps')).toBeInTheDocument();
    expect(screen.getByText('WPM 统计卡片')).toBeInTheDocument();
    expect(screen.getByText('RK98PRO 电量低')).toBeInTheDocument();
    expect(screen.getByText('固件 1.0.1')).toBeInTheDocument();
    expect(screen.getByTitle('设置 1 · 快照 1 · 无线模块 1')).toBeInTheDocument();
    expect(screen.queryByText(/设置版本/)).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /查看电量历史/ })).toHaveAttribute(
      'href',
      '/battery',
    );
  });

  it('离线时显示未连接提示与蓝牙说明', () => {
    mocks.statusData = null;
    renderPage();

    expect(screen.getAllByText(/等待键盘连接/).length).toBeGreaterThan(0);
    expect(screen.getByText(/蓝牙模式不提供 raw HID/)).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('键盘当前未连接');
  });

  it('锁定键与布局按快照标志展示激活态', () => {
    mocks.statusData = baseStatus({
      flags: 1 | (1 << 3) | (1 << 4) | (1 << 5) | (1 << 6),
      locks: 1 | 2,
      rgbrecChannel: 2,
    });
    renderPage();

    const capsBadge = screen.getByText('Caps').closest('[data-slot="badge"]');
    const numBadge = screen.getByText('Num').closest('[data-slot="badge"]');
    const scrollBadge = screen.getByText('Scroll').closest('[data-slot="badge"]');
    expect(capsBadge).toHaveClass('bg-primary-soft');
    expect(numBadge).toHaveClass('bg-primary-soft');
    expect(scrollBadge).toHaveClass('bg-surface-block');
    expect(screen.getByText('macOS 布局')).toBeInTheDocument();
    expect(screen.getByText('通道 3')).toBeInTheDocument();
    expect(screen.getAllByText('开启')).toHaveLength(2);
    expect(screen.getByText('90')).toBeInTheDocument();
    expect(screen.getByText('3s')).toBeInTheDocument();
  });

  it('最近事件按时间倒序最多展示 5 条', () => {
    mocks.historyData.events = Array.from({ length: 6 }, (_, index) => ({
      t: 1_700_000_000 + index,
      kind: 'link',
      title: `事件 ${index + 1}`,
      message: `消息 ${index + 1}`,
    }));
    renderPage();

    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(5);
    expect(items[0]).toHaveTextContent('事件 6');
    expect(items[1]).toHaveTextContent('事件 5');
    expect(items[4]).toHaveTextContent('事件 2');
  });

  it('没有事件时显示空状态', () => {
    mocks.historyData.events = [];
    renderPage();
    expect(screen.getByText('暂无事件')).toBeInTheDocument();
  });
});
