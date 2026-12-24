import '@testing-library/jest-dom/vitest';

// Node 26 的实验性全局 localStorage 在未传 --localstorage-file 时可能遮蔽 jsdom 实现，这里补一个内存版本。
function hasUsableLocalStorage() {
  try {
    return typeof window.localStorage?.getItem === 'function';
  } catch {
    return false;
  }
}

if (!hasUsableLocalStorage()) {
  const memory = new Map<string, string>();
  const storage: Storage = {
    get length() {
      return memory.size;
    },
    clear: () => {
      memory.clear();
    },
    getItem: (key) => memory.get(key) ?? null,
    key: (index) => Array.from(memory.keys())[index] ?? null,
    removeItem: (key) => {
      memory.delete(key);
    },
    setItem: (key, value) => {
      memory.set(key, String(value));
    },
  };
  Object.defineProperty(window, 'localStorage', { configurable: true, value: storage });
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage });
}
