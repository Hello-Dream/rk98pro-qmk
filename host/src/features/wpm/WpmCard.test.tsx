import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import WpmCard from './WpmCard';

const mocks = vi.hoisted(() => ({
  stats: {
    current: 64,
    peak: 92,
    average5m: 58.4,
    samples: [
      { t: 1, wpm: 50 },
      { t: 2, wpm: 64 },
      { t: 3, wpm: 58 },
    ],
  },
  resetMutate: vi.fn(),
  toast: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock('../../lib/queries', () => ({
  useWpmStats: () => ({ data: mocks.stats }),
  useResetWpmStats: () => ({ mutate: mocks.resetMutate, isPending: false }),
}));

vi.mock('sonner', () => ({
  toast: Object.assign(mocks.toast, {
    success: mocks.toastSuccess,
    error: mocks.toastError,
  }),
}));

describe('WPM 统计卡片', () => {
  beforeEach(() => {
    mocks.stats = {
      current: 64,
      peak: 92,
      average5m: 58.4,
      samples: [
        { t: 1, wpm: 50 },
        { t: 2, wpm: 64 },
        { t: 3, wpm: 58 },
      ],
    };
    mocks.resetMutate.mockClear();
    mocks.toastSuccess.mockClear();
    mocks.toastError.mockClear();
  });

  it('显示当前、峰值和 5 分钟平均与曲线', () => {
    render(<WpmCard />);
    expect(screen.getByText('64')).toBeInTheDocument();
    expect(screen.getByText('92')).toBeInTheDocument();
    expect(screen.getByText('58')).toBeInTheDocument();
    expect(document.querySelector('polyline')).not.toBeNull();
    expect(screen.getByText(/窗口聚焦时按 1 秒采样/)).toBeInTheDocument();
  });

  it('没有采样时显示空状态', () => {
    mocks.stats = { current: 0, peak: 0, average5m: 0, samples: [] };
    render(<WpmCard />);
    expect(screen.getByText('还没有打字数据')).toBeInTheDocument();
    expect(document.querySelector('polyline')).toBeNull();
  });

  it('点击重置调用本机命令并反馈成功或失败', () => {
    render(<WpmCard />);
    fireEvent.click(screen.getByRole('button', { name: /重置统计/ }));
    expect(mocks.resetMutate).toHaveBeenCalledTimes(1);
    expect(mocks.resetMutate.mock.calls[0][0]).toBeUndefined();

    const options = mocks.resetMutate.mock.calls[0][1] as {
      onSuccess: () => void;
      onError: (error: Error) => void;
    };
    options.onSuccess();
    expect(mocks.toastSuccess).toHaveBeenCalledWith('WPM 统计已重置');

    options.onError(new Error('重置失败'));
    expect(mocks.toastError).toHaveBeenCalledWith('Error: 重置失败');
  });
});
