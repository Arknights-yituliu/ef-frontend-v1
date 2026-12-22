import type { TranslationKey } from './common';

export interface GachaWeaponPool {
  id: string;
  name: TranslationKey;
  upWeaponIds: string[];
}

export type GachaWeaponPoolTable = Record<string, GachaWeaponPool>;
