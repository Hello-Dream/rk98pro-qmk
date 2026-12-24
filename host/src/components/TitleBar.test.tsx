import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import TitleBar, { type WindowActions } from './TitleBar';

function createWindowActions(initialMaximized = false) {
  let maximized = initialMaximized;
  let resizeHandler: (() => void) | undefined;
  const unlisten = vi.fn();

  const actions: WindowActions = {
    minimize: vi.fn(async () => undefined),
    toggleMaximize: vi.fn(async () => {
      maximized = !maximized;
    }),
    close: vi.fn(async () => undefined),
    setAlwaysOnTop: vi.fn(async () => undefined),
    isMaximized: vi.fn(async () => maximized),
    onResized: vi.fn(async (handler: () => void) => {
      resizeHandler = handler;
      return unlisten;
    }),
  };

  return {
    actions,
    unlisten,
    setMaximized(next: boolean) {
      maximized = next;
    },
    emitResize() {
      resizeHandler?.();
    },
  };
}

describe('自绘标题栏', () => {
  it('显示居中标题与可拖拽区域', () => {
    const { actions } = createWindowActions();
    const { container } = render(<TitleBar windowActions={actions} />);

    expect(screen.getByText('RK98PRO Monitor')).toBeInTheDocument();
    expect(container.firstElementChild).toHaveAttribute('data-tauri-drag-region');
    expect(container.firstElementChild).toHaveClass('h-8');
  });

  it('置顶、最小化与关闭调用窗口动作', async () => {
    const { actions } = createWindowActions();
    render(<TitleBar windowActions={actions} />);

    fireEvent.click(screen.getByRole('button', { name: '置顶' }));
    expect(actions.setAlwaysOnTop).toHaveBeenCalledWith(true);
    expect(await screen.findByRole('button', { name: '取消置顶' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    fireEvent.click(screen.getByRole('button', { name: '取消置顶' }));
    expect(actions.setAlwaysOnTop).toHaveBeenLastCalledWith(false);

    fireEvent.click(screen.getByRole('button', { name: '最小化' }));
    expect(actions.minimize).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: '关闭窗口' }));
    expect(actions.close).toHaveBeenCalledTimes(1);
  });

  it('最大化/还原图标随窗口状态与尺寸变化同步', async () => {
    const { actions, setMaximized, emitResize, unlisten } = createWindowActions();
    const { unmount } = render(<TitleBar windowActions={actions} />);

    await waitFor(() => expect(actions.isMaximized).toHaveBeenCalled());
    const maximize = screen.getByRole('button', { name: '最大化' });
    fireEvent.click(maximize);

    expect(actions.toggleMaximize).toHaveBeenCalledTimes(1);
    await waitFor(() =>
      expect(screen.getByRole('button', { name: '还原窗口' })).toBeInTheDocument(),
    );

    setMaximized(false);
    act(() => emitResize());
    await waitFor(() =>
      expect(screen.getByRole('button', { name: '最大化' })).toBeInTheDocument(),
    );

    unmount();
    expect(unlisten).toHaveBeenCalledTimes(1);
  });
});
