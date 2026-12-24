/* eslint-disable react-refresh/only-export-components -- Provider 同时导出主题常量、解析器与 useTheme。 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

export const THEME_STORAGE_KEY = 'rk98pro-monitor.ui.v1';

export const THEME_MODES = ['system', 'light', 'dark'] as const;
export type ThemeMode = (typeof THEME_MODES)[number];

export const ACCENT_PRESETS = [
  { id: 'blue', label: '蓝色' },
  { id: 'teal', label: '青绿' },
  { id: 'orange', label: '橙色' },
  { id: 'pink', label: '粉色' },
  { id: 'violet', label: '紫色' },
] as const;
export type Accent = (typeof ACCENT_PRESETS)[number]['id'];

export interface ThemePreferences {
  themeMode: ThemeMode;
  accent: Accent;
  pureBlack: boolean;
}

export const DEFAULT_THEME_PREFERENCES: ThemePreferences = {
  themeMode: 'system',
  accent: 'blue',
  pureBlack: false,
};

export interface ThemeContextValue extends ThemePreferences {
  resolvedTheme: 'light' | 'dark';
  setThemeMode: (mode: ThemeMode) => void;
  setAccent: (accent: Accent) => void;
  setPureBlack: (pureBlack: boolean) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function isThemeMode(value: unknown): value is ThemeMode {
  return typeof value === 'string' && (THEME_MODES as readonly string[]).includes(value);
}

function isAccent(value: unknown): value is Accent {
  return typeof value === 'string' && ACCENT_PRESETS.some((preset) => preset.id === value);
}

/** 解析本机外观偏好；缺失、损坏或字段非法时逐项回退默认值。 */
export function parseThemePreferences(raw: string | null): ThemePreferences {
  if (!raw) {
    return { ...DEFAULT_THEME_PREFERENCES };
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ...DEFAULT_THEME_PREFERENCES };
    }

    const record = parsed as Record<string, unknown>;
    return {
      themeMode: isThemeMode(record.themeMode)
        ? record.themeMode
        : DEFAULT_THEME_PREFERENCES.themeMode,
      accent: isAccent(record.accent) ? record.accent : DEFAULT_THEME_PREFERENCES.accent,
      pureBlack:
        typeof record.pureBlack === 'boolean'
          ? record.pureBlack
          : DEFAULT_THEME_PREFERENCES.pureBlack,
    };
  } catch {
    return { ...DEFAULT_THEME_PREFERENCES };
  }
}

function readThemePreferences(): ThemePreferences {
  if (typeof window === 'undefined') {
    return { ...DEFAULT_THEME_PREFERENCES };
  }
  try {
    return parseThemePreferences(window.localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return { ...DEFAULT_THEME_PREFERENCES };
  }
}

function writeThemePreferences(preferences: ThemePreferences) {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(preferences));
  } catch {
    // 存储不可用时只影响外观偏好持久化，界面继续使用当前会话值。
  }
}

function getSystemPrefersDark(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

/**
 * 维护外观偏好（主题模式、主色、纯黑），同步到 documentElement 并写入 localStorage。
 * 不调用任何 Tauri 命令，也不会写入键盘。
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [preferences, setPreferences] = useState<ThemePreferences>(readThemePreferences);
  const [systemDark, setSystemDark] = useState<boolean>(getSystemPrefersDark);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }

    const media = window.matchMedia('(prefers-color-scheme: dark)');

    const handleChange = (event: MediaQueryListEvent) => {
      setSystemDark(event.matches);
    };

    if (typeof media.addEventListener === 'function') {
      media.addEventListener('change', handleChange);
      return () => media.removeEventListener('change', handleChange);
    }

    media.addListener(handleChange);
    return () => media.removeListener(handleChange);
  }, []);

  const resolvedTheme: 'light' | 'dark' =
    preferences.themeMode === 'system'
      ? systemDark
        ? 'dark'
        : 'light'
      : preferences.themeMode;

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', resolvedTheme === 'dark');
    root.dataset.accent = preferences.accent;
    root.dataset.pureBlack = preferences.pureBlack ? 'true' : 'false';
    root.style.colorScheme = resolvedTheme;
  }, [preferences.accent, preferences.pureBlack, resolvedTheme]);

  useEffect(() => {
    writeThemePreferences(preferences);
  }, [preferences]);

  const setThemeMode = useCallback((themeMode: ThemeMode) => {
    setPreferences((current) => ({ ...current, themeMode }));
  }, []);

  const setAccent = useCallback((accent: Accent) => {
    setPreferences((current) => ({ ...current, accent }));
  }, []);

  const setPureBlack = useCallback((pureBlack: boolean) => {
    setPreferences((current) => ({ ...current, pureBlack }));
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({
      ...preferences,
      resolvedTheme,
      setThemeMode,
      setAccent,
      setPureBlack,
    }),
    [preferences, resolvedTheme, setAccent, setPureBlack, setThemeMode],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme 必须在 ThemeProvider 内使用');
  }
  return context;
}
