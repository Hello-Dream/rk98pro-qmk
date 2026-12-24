import { useEffect, useState } from 'react';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { Copy, Minus, Pin, PinOff, Square, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface WindowActions {
  minimize: () => Promise<void>;
  toggleMaximize: () => Promise<void>;
  close: () => Promise<void>;
  setAlwaysOnTop: (pinned: boolean) => Promise<void>;
  isMaximized: () => Promise<boolean>;
  onResized: (handler: () => void) => Promise<() => void>;
}

function hasTauriWindow() {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

const tauriWindowActions: WindowActions = {
  async minimize() {
    if (hasTauriWindow()) {
      await getCurrentWindow().minimize();
    }
  },
  async toggleMaximize() {
    if (hasTauriWindow()) {
      await getCurrentWindow().toggleMaximize();
    }
  },
  async close() {
    if (hasTauriWindow()) {
      await getCurrentWindow().close();
    }
  },
  async setAlwaysOnTop(pinned) {
    if (hasTauriWindow()) {
      await getCurrentWindow().setAlwaysOnTop(pinned);
    }
  },
  async isMaximized() {
    if (!hasTauriWindow()) {
      return false;
    }
    return getCurrentWindow().isMaximized();
  },
  async onResized(handler) {
    if (!hasTauriWindow()) {
      return () => undefined;
    }
    return getCurrentWindow().onResized(() => handler());
  },
};

const controlClass =
  'grid size-7 place-items-center rounded-lg text-muted-foreground outline-none transition-colors hover:bg-surface-block hover:text-foreground focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50';

/**
 * 32px 自绘标题栏，提供置顶、最小化、最大化/还原与关闭。
 * 关闭通过 Tauri close() 触发既有 Rust 关闭到托盘逻辑。
 */
export default function TitleBar({
  windowActions = tauriWindowActions,
}: {
  windowActions?: WindowActions;
}) {
  const [pinned, setPinned] = useState(false);
  const [maximized, setMaximized] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let dispose: (() => void) | undefined;

    const syncMaximized = () => {
      void windowActions
        .isMaximized()
        .then((value) => {
          if (!cancelled) {
            setMaximized(value);
          }
        })
        .catch(() => undefined);
    };

    syncMaximized();
    void Promise.resolve(windowActions.onResized(syncMaximized))
      .then((off) => {
        if (cancelled) {
          off();
        } else {
          dispose = off;
        }
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
      dispose?.();
    };
  }, [windowActions]);

  const togglePin = () => {
    const next = !pinned;
    setPinned(next);
    void windowActions.setAlwaysOnTop(next).catch(() => setPinned(!next));
  };

  const toggleMaximize = () => {
    void windowActions
      .toggleMaximize()
      .then(() => windowActions.isMaximized())
      .then((value) => setMaximized(value))
      .catch(() => undefined);
  };

  return (
    <header
      data-tauri-drag-region
      className="relative flex h-8 shrink-0 select-none items-center border-b border-border bg-surface-card px-1.5"
    >
      <div data-tauri-drag-region className="min-w-0 flex-1 self-stretch" />
      <div
        data-tauri-drag-region
        className="pointer-events-none absolute top-1/2 left-1/2 max-w-[45%] -translate-x-1/2 -translate-y-1/2 truncate text-xs font-medium tracking-tight text-muted-foreground"
      >
        RK98PRO Monitor
      </div>
      <div className="flex items-center gap-0.5">
        <button
          type="button"
          className={cn(controlClass, pinned && 'bg-accent text-accent-foreground')}
          aria-label={pinned ? '取消置顶' : '置顶'}
          aria-pressed={pinned}
          title={pinned ? '取消置顶' : '置顶'}
          onClick={togglePin}
        >
          {pinned ? <PinOff className="size-3.5" /> : <Pin className="size-3.5" />}
        </button>
        <button
          type="button"
          className={controlClass}
          aria-label="最小化"
          title="最小化"
          onClick={() => {
            void windowActions.minimize().catch(() => undefined);
          }}
        >
          <Minus className="size-3.5" />
        </button>
        <button
          type="button"
          className={controlClass}
          aria-label={maximized ? '还原窗口' : '最大化'}
          title={maximized ? '还原窗口' : '最大化'}
          onClick={toggleMaximize}
        >
          {maximized ? <Copy className="size-3.5" /> : <Square className="size-3.5" />}
        </button>
        <button
          type="button"
          className={cn(controlClass, 'hover:bg-destructive hover:text-destructive-foreground')}
          aria-label="关闭窗口"
          title="关闭窗口"
          onClick={() => {
            void windowActions.close().catch(() => undefined);
          }}
        >
          <X className="size-4" />
        </button>
      </div>
    </header>
  );
}
