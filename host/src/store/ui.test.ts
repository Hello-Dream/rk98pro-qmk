import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useUiStore } from './ui';

const mocks = vi.hoisted(() => ({
  toast: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
}));

vi.mock('sonner', () => ({
  toast: Object.assign(mocks.toast, {
    success: mocks.success,
    error: mocks.error,
  }),
}));

describe('pushToast 到 Sonner 的映射', () => {
  beforeEach(() => {
    mocks.toast.mockClear();
    mocks.success.mockClear();
    mocks.error.mockClear();
  });

  it('success 映射到 toast.success', () => {
    useUiStore.getState().pushToast('已请求刷新', 'success');
    expect(mocks.success).toHaveBeenCalledWith('已请求刷新');
    expect(mocks.error).not.toHaveBeenCalled();
  });

  it('error 映射到 toast.error', () => {
    useUiStore.getState().pushToast('请求失败', 'error');
    expect(mocks.error).toHaveBeenCalledWith('请求失败');
    expect(mocks.success).not.toHaveBeenCalled();
  });

  it('默认与普通 tone 映射到普通 toast', () => {
    useUiStore.getState().pushToast('普通提示');
    useUiStore.getState().pushToast('说明信息', 'info');
    expect(mocks.toast).toHaveBeenNthCalledWith(1, '普通提示');
    expect(mocks.toast).toHaveBeenNthCalledWith(2, '说明信息');
  });
});
