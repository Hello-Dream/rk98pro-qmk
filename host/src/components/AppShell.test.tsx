import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import AppShell from './AppShell';

const mocks = vi.hoisted(() => ({
  status: {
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
  } as Record<string, unknown> | null,
  refreshPending: false,
  refreshMutate: vi.fn(),
  saveMutate: vi.fn(),
  toast: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock('../lib/queries', () => ({
  useStatus: () => ({ data: mocks.status }),
  useMonitorError: () => ({ data: null }),
  useRefresh: () => ({ mutate: mocks.refreshMutate, isPending: mocks.refreshPending }),
  usePreferences: () => ({
    data: { notifyLowBattery: true, notifyFull: true, notifyDisconnect: false },
    isLoading: false,
  }),
  useSavePreferences: () => ({ mutate: mocks.saveMutate, isPending: false }),
}));

vi.mock('../lib/events', () => ({
  useDeviceEvents: vi.fn(),
}));

vi.mock('sonner', () => ({
  toast: Object.assign(mocks.toast, {
    success: mocks.toastSuccess,
    error: mocks.toastError,
  }),
}));

function setWidth(width: number) {
  Object.defineProperty(window, 'innerWidth', {
    configurable: true,
    writable: true,
    value: width,
  });
}

function renderShell(initialEntries: string[] = ['/']) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<div>状态内容</div>} />
          <Route path="battery" element={<div>电量内容</div>} />
          <Route path="appearance" element={<div>外观内容</div>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

describe('响应式桌面外壳', () => {
  beforeEach(() => {
    setWidth(1200);
    mocks.status = {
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
    };
    mocks.refreshPending = false;
    mocks.refreshMutate.mockClear();
    mocks.saveMutate.mockClear();
    mocks.toastSuccess.mockClear();
    mocks.toastError.mockClear();
  });

  it('桌面宽度显示展开侧栏、品牌、连接摘要与当前选中项', () => {
    renderShell();

    expect(document.querySelector('aside')).toHaveClass('w-52');
    expect(screen.getByText('RK98PRO')).toBeInTheDocument();
    expect(screen.getByText('Monitor')).toBeInTheDocument();
    expect(screen.getByText('RK98PRO 三模键盘')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '键盘状态' })).toBeInTheDocument();
    expect(screen.getByText('在线')).toBeInTheDocument();
    expect(screen.getByText('已连接')).toBeInTheDocument();

    const nav = screen.getByRole('navigation', { name: '主导航' });
    expect(within(nav).getAllByRole('link')).toHaveLength(3);
    expect(within(nav).getByRole('link', { name: '状态' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(within(nav).getByRole('link', { name: '电量' })).not.toHaveAttribute(
      'aria-current',
    );
    expect(within(nav).getByRole('link', { name: '外观' })).toBeInTheDocument();
  });

  it('中等宽度收起为图标栏并保留可访问名称', () => {
    setWidth(700);
    renderShell();

    const aside = document.querySelector('aside');
    expect(aside).toHaveClass('w-16');
    expect(screen.queryByText('RK98PRO')).not.toBeInTheDocument();
    expect(screen.getByText('RK')).toBeInTheDocument();

    const nav = screen.getByRole('navigation', { name: '主导航' });
    const links = within(nav).getAllByRole('link');
    expect(links).toHaveLength(3);
    expect(within(nav).getByRole('link', { name: '状态' })).toHaveAccessibleName('状态');
    expect(within(nav).getByRole('link', { name: '电量' })).toHaveAccessibleName('电量');
    expect(within(nav).getByRole('link', { name: '外观' })).toHaveAccessibleName('外观');
  });

  it('窄宽度隐藏侧栏并显示底部 Dock，导航可切换页面标题', () => {
    setWidth(500);
    renderShell();

    expect(document.querySelector('aside')).toBeNull();
    const nav = screen.getByRole('navigation', { name: '主导航' });
    expect(nav).toHaveClass('border-t');
    expect(within(nav).getByRole('link', { name: '状态' })).toHaveAttribute(
      'aria-current',
      'page',
    );

    fireEvent.click(within(nav).getByRole('link', { name: '电量' }));
    expect(screen.getByText('电量内容')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '电量历史' })).toBeInTheDocument();
    expect(within(nav).getByRole('link', { name: '电量' })).toHaveAttribute(
      'aria-current',
      'page',
    );

    fireEvent.click(within(nav).getByRole('link', { name: '外观' }));
    expect(screen.getByText('外观内容')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '外观' })).toBeInTheDocument();
    expect(within(nav).getByRole('link', { name: '外观' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  it('窗口缩放时在展开侧栏、图标栏与底部 Dock 之间切换', () => {
    renderShell();
    expect(document.querySelector('aside')).toHaveClass('w-52');

    act(() => {
      setWidth(700);
      window.dispatchEvent(new Event('resize'));
    });
    expect(document.querySelector('aside')).toHaveClass('w-16');

    act(() => {
      setWidth(500);
      window.dispatchEvent(new Event('resize'));
    });
    expect(document.querySelector('aside')).toBeNull();
    expect(screen.getByRole('navigation', { name: '主导航' })).toHaveClass('border-t');

    act(() => {
      setWidth(900);
      window.dispatchEvent(new Event('resize'));
    });
    expect(document.querySelector('aside')).toHaveClass('w-52');
  });

  it('页头刷新按钮请求期间禁用并反馈成功或失败', () => {
    mocks.refreshPending = true;
    const first = renderShell();
    const pendingButton = screen.getByRole('button', { name: '立即刷新' });
    expect(pendingButton).toBeDisabled();
    expect(pendingButton).toHaveAttribute('aria-busy', 'true');
    expect(pendingButton.querySelector('svg')).toHaveClass('animate-spin');
    first.unmount();

    mocks.refreshPending = false;
    renderShell();
    fireEvent.click(screen.getByRole('button', { name: '立即刷新' }));
    expect(mocks.refreshMutate).toHaveBeenCalledTimes(1);
    const [argument, options] = mocks.refreshMutate.mock.calls[0] as [
      undefined,
      { onSuccess: () => void; onError: (error: Error) => void },
    ];
    expect(argument).toBeUndefined();
    options.onSuccess();
    expect(mocks.toastSuccess).toHaveBeenCalledWith('已请求刷新');
    options.onError(new Error('刷新失败'));
    expect(mocks.toastError).toHaveBeenCalledWith('Error: 刷新失败');
  });

  it('页头通知按钮打开通知设置对话框', async () => {
    renderShell();
    fireEvent.click(screen.getByRole('button', { name: '通知设置' }));

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('通知设置')).toBeInTheDocument();
    expect(within(dialog).getByText('只保存在本机，不会写入键盘。')).toBeInTheDocument();
  });

  it('离线时页头徽标与侧栏摘要显示未连接', () => {
    mocks.status = {
      ...mocks.status,
      online: false,
      link: 0,
      battery: null,
    };
    renderShell();

    expect(screen.getByText('离线')).toBeInTheDocument();
    expect(screen.getByText('未连接')).toBeInTheDocument();
  });
});
