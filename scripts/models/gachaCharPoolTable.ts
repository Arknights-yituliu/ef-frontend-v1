import type { TranslationKey } from './common';

export interface GachaCharPool {
  id: string;
  name: TranslationKey;
  upCharIds: string[];
  tabGradientColor?: string;
  color?: string;
}

export type GachaCharPoolTable = Record<string, GachaCharPool>;
