import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import AppearancePage from './AppearancePage';
import { ACCENT_PRESETS, THEME_STORAGE_KEY, ThemeProvider } from '@/theme/ThemeProvider';

function stubMatchMedia(initialDark: boolean) {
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
  vi.stubGlobal('matchMedia', vi.fn(() => media as unknown as MediaQueryList));
  return {
    setDark(next: boolean) {
      matches = next;
      for (const listener of [...listeners]) {
        listener({ matches: next } as MediaQueryListEvent);
      }
    },
  };
}

function renderPage() {
  return render(
    <ThemeProvider>
      <AppearancePage />
    </ThemeProvider>,
  );
}

describe('外观设置页', () => {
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

  it('默认显示跟随系统、蓝色主色与关闭的纯黑模式', () => {
    stubMatchMedia(false);
    renderPage();

    expect(screen.getByRole('radio', { name: '跟随系统' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    expect(screen.getByRole('radio', { name: '亮色' })).toHaveAttribute(
      'aria-checked',
      'false',
    );
    expect(screen.getByRole('radio', { name: '暗色' })).toHaveAttribute(
      'aria-checked',
      'false',
    );

    const presetGroup = screen.getByRole('group', { name: '主色预设' });
    const presetButtons = presetGroup.querySelectorAll('button');
    expect(presetButtons).toHaveLength(ACCENT_PRESETS.length);
    expect(presetButtons.length).toBeGreaterThanOrEqual(5);
    expect(screen.getByRole('button', { name: '主色：蓝色' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    const pureBlack = screen.getByRole('switch', { name: '纯黑模式' });
    expect(pureBlack).toHaveAttribute('aria-checked', 'false');
    expect(screen.getByText('仅保存在本机，不会写入键盘。')).toBeInTheDocument();
    expect(document.documentElement).not.toHaveClass('dark');
    expect(document.documentElement.dataset.accent).toBe('blue');
    expect(document.documentElement.dataset.pureBlack).toBe('false');
  });

  it('切换主题、主色与纯黑模式立即生效并写入本机存储', () => {
    stubMatchMedia(false);
    renderPage();

    fireEvent.click(screen.getByRole('radio', { name: '暗色' }));
    expect(screen.getByRole('radio', { name: '暗色' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    expect(document.documentElement).toHaveClass('dark');
    expect(document.documentElement.style.colorScheme).toBe('dark');

    fireEvent.click(screen.getByRole('button', { name: '主色：橙色' }));
    expect(screen.getByRole('button', { name: '主色：橙色' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('button', { name: '主色：蓝色' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    expect(document.documentElement.dataset.accent).toBe('orange');

    fireEvent.click(screen.getByRole('switch', { name: '纯黑模式' }));
    expect(screen.getByRole('switch', { name: '纯黑模式' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    expect(document.documentElement.dataset.pureBlack).toBe('true');
    expect(document.documentElement).toHaveClass('dark');

    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe(
      JSON.stringify({ themeMode: 'dark', accent: 'orange', pureBlack: true }),
    );

    fireEvent.click(screen.getByRole('radio', { name: '亮色' }));
    expect(document.documentElement).not.toHaveClass('dark');
    expect(document.documentElement.dataset.pureBlack).toBe('true');
    expect(screen.getByText(/当前主题：亮色/)).toBeInTheDocument();
  });

  it('跟随系统模式下响应系统亮暗变化', () => {
    const media = stubMatchMedia(false);
    renderPage();
    expect(document.documentElement).not.toHaveClass('dark');

    act(() => media.setDark(true));
    expect(document.documentElement).toHaveClass('dark');
    expect(screen.getByText(/当前主题：暗色/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('radio', { name: '亮色' }));
    act(() => {
      media.setDark(false);
      media.setDark(true);
    });
    expect(document.documentElement).not.toHaveClass('dark');
  });
});
