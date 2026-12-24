import { safeStorage } from './browserStorage';

export const essenceStorageKeys = {
  avatar: 'essence-calculator-show-char-avatar',
  stats: 'essence-calculator-required-essence-stats',
  battles: 'essence-calculator-disabled-battles',
};

export function resetEssenceSettings() {
  return Object.values(essenceStorageKeys)
    .map((key) => safeStorage.removeItem(key))
    .every(Boolean);
}
