import { ref } from 'vue';

export const storageUnavailable = ref(false);

// 浏览器可能在访问 localStorage 本身时就拒绝访问，也可能只拒绝写入。
function withStorage<T>(operation: (storage: Storage) => T, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    return operation(window.localStorage);
  } catch {
    storageUnavailable.value = true;
    return fallback;
  }
}

export const safeStorage = {
  getItem(key: string) {
    return withStorage((storage) => storage.getItem(key), null);
  },
  setItem(key: string, value: string) {
    return withStorage((storage) => {
      storage.setItem(key, value);
      return true;
    }, false);
  },
  removeItem(key: string) {
    return withStorage((storage) => {
      storage.removeItem(key);
      return true;
    }, false);
  },
};
