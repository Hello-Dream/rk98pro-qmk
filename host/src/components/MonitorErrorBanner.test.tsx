import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import MonitorErrorBanner from './MonitorErrorBanner';
import type { MonitorError } from '../lib/types';

const mocks = vi.hoisted(() => ({
  error: null as MonitorError | null,
}));

vi.mock('../lib/queries', () => ({
  useMonitorError: () => ({ data: mocks.error }),
}));

describe('键盘诊断提示', () => {
  beforeEach(() => {
    mocks.error = null;
  });

  it('旧固件提示更新固件', () => {
    mocks.error = { kind: 'unsupported', message: '快照版本 3 不受支持' };
    render(<MonitorErrorBanner />);
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('固件不支持只读状态通道')).toBeInTheDocument();
    expect(screen.getByText(/更新固件/)).toBeInTheDocument();
    expect(screen.getByText('快照版本 3 不受支持')).toBeInTheDocument();
  });

  it('权限失败提示 udev 与重新插拔', () => {
    mocks.error = { kind: 'access_denied', message: 'Permission denied' };
    render(<MonitorErrorBanner />);
    expect(screen.getByText('无法访问键盘 HID 接口')).toBeInTheDocument();
    expect(screen.getByText(/udev/)).toBeInTheDocument();
  });

  it('未找到设备提示 USB 或 2.4G', () => {
    mocks.error = { kind: 'not_found', message: '没有接口' };
    render(<MonitorErrorBanner />);
    expect(screen.getByText('未找到键盘')).toBeInTheDocument();
    expect(screen.getByText(/2\.4G/)).toBeInTheDocument();
  });

  it('HID 异常提示重新插拔并展示原始错误', () => {
    mocks.error = { kind: 'hid', message: '设备被其他程序占用' };
    render(<MonitorErrorBanner />);
    expect(screen.getByText('HID 访问异常')).toBeInTheDocument();
    expect(screen.getByText(/重新插拔键盘或接收器/)).toBeInTheDocument();
    expect(screen.getByText('设备被其他程序占用')).toBeInTheDocument();
  });

  it('未知错误使用兜底标题与原始消息', () => {
    mocks.error = { kind: 'other', message: '未知失败' };
    render(<MonitorErrorBanner />);
    expect(screen.getByText('键盘连接异常')).toBeInTheDocument();
    expect(screen.getAllByText('未知失败').length).toBeGreaterThan(0);
  });

  it('没有错误时不渲染', () => {
    const { container } = render(<MonitorErrorBanner />);
    expect(container).toBeEmptyDOMElement();
  });
});
