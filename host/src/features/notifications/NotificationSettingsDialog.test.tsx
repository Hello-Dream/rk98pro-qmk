import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import NotificationSettingsDialog from './NotificationSettingsDialog';
import { api } from '../../lib/api';

const mocks = vi.hoisted(() => ({
  preferences: {
    notifyLowBattery: true,
    notifyFull: true,
    notifyDisconnect: false,
  },
  saveMutate: vi.fn(),
  loading: false,
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
  toast: vi.fn(),
}));

vi.mock('../../lib/queries', () => ({
  usePreferences: () => ({
    data: mocks.loading ? undefined : mocks.preferences,
    isLoading: mocks.loading,
  }),
  useSavePreferences: () => ({ mutate: mocks.saveMutate, isPending: false }),
}));

vi.mock('../../lib/api', () => ({
  api: {
    testNotification: vi.fn(async () => undefined),
  },
}));

vi.mock('sonner', () => ({
  toast: Object.assign(mocks.toast, {
    success: mocks.toastSuccess,
    error: mocks.toastError,
  }),
}));

describe('通知设置对话框', () => {
  beforeEach(() => {
    mocks.saveMutate.mockClear();
    mocks.loading = false;
    mocks.toastSuccess.mockClear();
    mocks.toastError.mockClear();
    vi.mocked(api.testNotification).mockClear();
    vi.mocked(api.testNotification).mockResolvedValue(undefined);
  });

  it('显示标题、只读说明与三个独立开关', () => {
    render(<NotificationSettingsDialog open onOpenChange={() => undefined} />);
    expect(screen.getByText('通知设置')).toBeInTheDocument();
    expect(screen.getByText('只保存在本机，不会写入键盘。')).toBeInTheDocument();
    expect(screen.getByText('低电提醒')).toBeInTheDocument();
    expect(screen.getByText('充满提醒')).toBeInTheDocument();
    expect(screen.getByText('断连提醒')).toBeInTheDocument();
    expect(screen.getAllByRole('switch')).toHaveLength(3);
  });

  it('读取中显示提示文案', () => {
    mocks.loading = true;
    render(<NotificationSettingsDialog open onOpenChange={() => undefined} />);
    expect(screen.getByText('读取通知设置…')).toBeInTheDocument();
    expect(screen.queryAllByRole('switch')).toHaveLength(0);
  });

  it('切换低电提醒只保存本机偏好并在成功后提示', () => {
    render(<NotificationSettingsDialog open onOpenChange={() => undefined} />);
    const toggle = screen.getByRole('switch', { name: '低电提醒' });
    fireEvent.click(toggle);

    expect(mocks.saveMutate).toHaveBeenCalledWith(
      { ...mocks.preferences, notifyLowBattery: false },
      expect.any(Object),
    );

    const options = mocks.saveMutate.mock.calls[0][1] as { onSuccess: () => void };
    options.onSuccess();
    expect(mocks.toastSuccess).toHaveBeenCalledWith('通知设置已保存');
  });

  it('保存失败时提示错误', () => {
    render(<NotificationSettingsDialog open onOpenChange={() => undefined} />);
    fireEvent.click(screen.getByRole('switch', { name: '充满提醒' }));
    const options = mocks.saveMutate.mock.calls[0][1] as { onError: (error: Error) => void };
    options.onError(new Error('磁盘只读'));

    expect(mocks.toastError).toHaveBeenCalledWith('Error: 磁盘只读');
  });

  it('测试通知调用本机通知命令并反馈成功', async () => {
    render(<NotificationSettingsDialog open onOpenChange={() => undefined} />);
    fireEvent.click(screen.getByRole('button', { name: /测试通知/ }));
    expect(api.testNotification).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(mocks.toastSuccess).toHaveBeenCalledWith('测试通知已发送'));
  });

  it('测试通知失败时提示错误', async () => {
    vi.mocked(api.testNotification).mockRejectedValueOnce(new Error('通知服务不可用'));
    render(<NotificationSettingsDialog open onOpenChange={() => undefined} />);
    fireEvent.click(screen.getByRole('button', { name: /测试通知/ }));
    await waitFor(() =>
      expect(mocks.toastError).toHaveBeenCalledWith('Error: 通知服务不可用'),
    );
  });
});
