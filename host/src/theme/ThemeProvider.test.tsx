import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ACCENT_PRESETS,
  DEFAULT_THEME_PREFERENCES,
  THEME_STORAGE_KEY,
  ThemeProvider,
  parseThemePreferences,
  useTheme,
} from './ThemeProvider';

function createMatchMedia(initialDark: boolean) {
  let matches = initialDark;
  const listeners = new Set<(event: MediaQueryListEvent) => void>();
  const media = {
    get matches() {
      return matches;
    },
    media: '(prefers-color-scheme: dark)',
    onchange: null,
    addEventListener: vi.fn((event: string, listener: (event: MediaQueryListEvent) => void) => {
      if (event === 'change') {
        listeners.add(listener);
      }
    }),
    removeEventListener: vi.fn((event: string, listener: (event: MediaQueryListEvent) => void) => {
      if (event === 'change') {
        listeners.delete(listener);
      }
    }),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  };

  const matchMedia = vi.fn(() => media as unknown as MediaQueryList);
  vi.stubGlobal('matchMedia', matchMedia);

  return {
    matchMedia,
    media,
    listenerCount: () => listeners.size,
    setDark(next: boolean) {
      matches = next;
      for (const listener of [...listeners]) {
        listener({ matches: next } as MediaQueryListEvent);
      }
    },
  };
}

function ThemeProbe() {
  const theme = useTheme();
  return (
    <div>
      <output data-testid="state">
        {`${theme.themeMode}|${theme.accent}|${String(theme.pureBlack)}|${theme.resolvedTheme}`}
      </output>
      <button type="button" onClick={() => theme.setThemeMode('light')}>
        亮色
      </button>
      <button type="button" onClick={() => theme.setThemeMode('dark')}>
        暗色
      </button>
      <button type="button" onClick={() => theme.setThemeMode('system')}>
        跟随系统
      </button>
      <button type="button" onClick={() => theme.setAccent('orange')}>
        橙色主色
      </button>
      <button type="button" onClick={() => theme.setPureBlack(true)}>
        开启纯黑
      </button>
      <button type="button" onClick={() => theme.setPureBlack(false)}>
        关闭纯黑
      </button>
    </div>
  );
}

function renderProvider() {
  return render(
    <ThemeProvider>
      <ThemeProbe />
    </ThemeProvider>,
  );
}

describe('ThemeProvider', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.className = '';
    document.documentElement.removeAttribute('data-accent');
    document.documentElement.removeAttribute('data-pure-black');
    document.documentElement.style.colorScheme = '';
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('首次启动默认跟随系统并回退亮色', () => {
    const media = createMatchMedia(false);
    renderProvider();

    expect(screen.getByTestId('state')).toHaveTextContent('system|blue|false|light');
    expect(DEFAULT_THEME_PREFERENCES).toEqual({
      themeMode: 'system',
      accent: 'blue',
      pureBlack: false,
    });
    expect(ACCENT_PRESETS.length).toBeGreaterThanOrEqual(5);
    expect(document.documentElement).not.toHaveClass('dark');
    expect(document.documentElement.dataset.accent).toBe('blue');
    expect(document.documentElement.dataset.pureBlack).toBe('false');
    expect(document.documentElement.style.colorScheme).toBe('light');
    expect(media.matchMedia).toHaveBeenCalledWith('(prefers-color-scheme: dark)');
  });

  it('手动切换亮暗立即应用到根元素并持久化', () => {
    createMatchMedia(false);
    renderProvider();

    fireEvent.click(screen.getByRole('button', { name: '暗色' }));
    expect(screen.getByTestId('state')).toHaveTextContent('dark|blue|false|dark');
    expect(document.documentElement).toHaveClass('dark');
    expect(document.documentElement.style.colorScheme).toBe('dark');

    fireEvent.click(screen.getByRole('button', { name: '亮色' }));
    expect(screen.getByTestId('state')).toHaveTextContent('light|blue|false|light');
    expect(document.documentElement).not.toHaveClass('dark');
    expect(document.documentElement.style.colorScheme).toBe('light');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe(
      JSON.stringify({ themeMode: 'light', accent: 'blue', pureBlack: false }),
    );
  });

  it('跟随系统时响应系统亮暗变化并在卸载时移除监听', () => {
    const media = createMatchMedia(false);
    const { unmount } = renderProvider();
    expect(screen.getByTestId('state')).toHaveTextContent('system|blue|false|light');

    act(() => media.setDark(true));
    expect(screen.getByTestId('state')).toHaveTextContent('system|blue|false|dark');
    expect(document.documentElement).toHaveClass('dark');

    act(() => media.setDark(false));
    expect(screen.getByTestId('state')).toHaveTextContent('system|blue|false|light');
    expect(document.documentElement).not.toHaveClass('dark');

    expect(media.listenerCount()).toBe(1);
    unmount();
    expect(media.media.removeEventListener).toHaveBeenCalled();
  });

  it('切换主色与纯黑模式立即生效并写入本机存储', () => {
    createMatchMedia(false);
    renderProvider();

    fireEvent.click(screen.getByRole('button', { name: '暗色' }));
    fireEvent.click(screen.getByRole('button', { name: '橙色主色' }));
    fireEvent.click(screen.getByRole('button', { name: '开启纯黑' }));

    expect(screen.getByTestId('state')).toHaveTextContent('dark|orange|true|dark');
    expect(document.documentElement.dataset.accent).toBe('orange');
    expect(document.documentElement.dataset.pureBlack).toBe('true');
    expect(document.documentElement).toHaveClass('dark');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe(
      JSON.stringify({ themeMode: 'dark', accent: 'orange', pureBlack: true }),
    );
  });

  it('重新挂载后恢复已保存的外观偏好', () => {
    createMatchMedia(false);
    window.localStorage.setItem(
      THEME_STORAGE_KEY,
      JSON.stringify({ themeMode: 'dark', accent: 'violet', pureBlack: true }),
    );

    renderProvider();
    expect(screen.getByTestId('state')).toHaveTextContent('dark|violet|true|dark');
    expect(document.documentElement).toHaveClass('dark');
    expect(document.documentElement.dataset.accent).toBe('violet');
    expect(document.documentElement.dataset.pureBlack).toBe('true');
  });

  it('偏好损坏时回退默认值，非法字段逐项忽略', () => {
    expect(parseThemePreferences('{broken')).toEqual(DEFAULT_THEME_PREFERENCES);
    expect(parseThemePreferences('[]')).toEqual(DEFAULT_THEME_PREFERENCES);
    expect(
      parseThemePreferences('{"themeMode":"neon","accent":"green","pureBlack":"yes"}'),
    ).toEqual(DEFAULT_THEME_PREFERENCES);
    expect(
      parseThemePreferences('{"themeMode":"light","accent":"teal","pureBlack":"yes"}'),
    ).toEqual({ themeMode: 'light', accent: 'teal', pureBlack: false });

    createMatchMedia(false);
    window.localStorage.setItem(THEME_STORAGE_KEY, '{broken');
    renderProvider();
    expect(screen.getByTestId('state')).toHaveTextContent('system|blue|false|light');
    expect(document.documentElement.dataset.accent).toBe('blue');
  });

  it('修改外观设置不调用任何 Tauri 命令', () => {
    const invoke = vi.fn();
    (window as unknown as { __TAURI_INTERNALS__?: { invoke: typeof invoke } }).__TAURI_INTERNALS__ = {
      invoke,
    };
    createMatchMedia(false);
    renderProvider();

    fireEvent.click(screen.getByRole('button', { name: '暗色' }));
    fireEvent.click(screen.getByRole('button', { name: '橙色主色' }));
    fireEvent.click(screen.getByRole('button', { name: '开启纯黑' }));

    expect(invoke).not.toHaveBeenCalled();
    delete (window as unknown as { __TAURI_INTERNALS__?: unknown }).__TAURI_INTERNALS__;
  });
});
