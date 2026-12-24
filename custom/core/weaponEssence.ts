import zhWeapons from '../../i18n/locales/zh-CN-weapons.json';
import rawEnergyAlluviums from './energyAlluviums.json';
import rawWeapons from './weapons.json';
import rawWeaponToChars from './weaponToChars.json';

export interface EssenceStat {
  isCustom: boolean;
  weaponId: string | null;
  attribute: string | null;
  secondary: string | null;
  skill: string | null;
}

export interface BattleChoice {
  battleId: string;
  battleName: string;
  selectedAttribute: string[];
  selectedSecondary: string | null;
  selectedSkill: string | null;
  matchedSelectedIndices: number[];
  matchedWeaponIds: string[];
}

export const emptyStat: EssenceStat = {
  isCustom: true,
  weaponId: null,
  attribute: '',
  secondary: '',
  skill: '',
};

export interface EnergyAlluvium {
  battleId: string;
  battleName: string;
  imageUrl: string;
  secondaryStats: string[];
  skillStats: string[];
}

export interface WeaponStat {
  attribute: string | null;
  secondary: string | null;
  skill: string | null;
}

export interface WeaponPreset {
  weaponId: string;
  weaponType: string;
  rarity: number;
  stats: WeaponStat;
  /** 是否为尚未正式上线的前瞻武器 */
  isForesight: boolean;
}

/** 全部的基础属性 */
export const allAttributeStats = [
  'weapon.stat.gat_passive_attr_agi',
  'weapon.stat.gat_passive_attr_str',
  'weapon.stat.gat_passive_attr_will',
  'weapon.stat.gat_passive_attr_wisd',
  'weapon.stat.gat_passive_attr_main',
];
/** 全部的附加属性 */
export const allSecondaryStats = [
  'weapon.stat.gat_passive_attr_atk',
  'weapon.stat.gat_passive_attr_crirate',
  'weapon.stat.gat_passive_attr_pulsedam',
  'weapon.stat.gat_passive_attr_firedam',
  'weapon.stat.gat_passive_attr_heal',
  'weapon.stat.gat_passive_attr_hp',
  'weapon.stat.gat_passive_attr_icedam',
  'weapon.stat.gat_passive_attr_magicdam',
  'weapon.stat.gat_passive_attr_naturaldam',
  'weapon.stat.gat_passive_attr_phydam',
  'weapon.stat.gat_passive_attr_physpell',
  'weapon.stat.gat_passive_attr_usp',
];
/** 全部的技能属性 */
export const allSkillStats = [
  'weapon.stat.gst_passive_tacafter',
  'weapon.stat.gst_passive_magabn',
  'weapon.stat.gst_passive_crit',
  'weapon.stat.gst_passive_spirit',
  'weapon.stat.gst_passive_ult',
  'weapon.stat.gst_passive_break',
  'weapon.stat.gst_passive_smash',
  'weapon.stat.gst_passive_burst',
  'weapon.stat.gst_passive_combo',
  'weapon.stat.gst_passive_force',
  'weapon.stat.gst_passive_heal',
  'weapon.stat.gst_passive_keyword',
  'weapon.stat.gst_passive_phyabn',
  'weapon.stat.gst_passive_tactic',
];

/** 能量淤积点信息（由 scripts/tasks/makeWeapons.ts 自动生成） */
export const energyAlluviums: Record<string, EnergyAlluvium> = rawEnergyAlluviums;

/** 武器类型 */
export const weaponTypes = [
  'weapon.type.wpn_sword',
  'weapon.type.wpn_claym',
  'weapon.type.wpn_lance',
  'weapon.type.wpn_pistol',
  'weapon.type.wpn_funnel',
];
export const weaponTypeToGroupIconId: Record<string, string> = {
  'weapon.type.wpn_sword': 'icon_wiki_group_weapon_sword',
  'weapon.type.wpn_claym': 'icon_wiki_group_weapon_claymores',
  'weapon.type.wpn_lance': 'icon_wiki_group_weapon_lance',
  'weapon.type.wpn_pistol': 'icon_wiki_group_weapon_pistol',
  'weapon.type.wpn_funnel': 'icon_wiki_group_weapon_wand',
};

/** 武器预设（由 scripts/tasks/makeWeapons.ts 自动生成） */
export const weapons: Record<string, WeaponPreset> = rawWeapons;

/** 武器推荐干员（由 scripts/tasks/makeWeaponToChars.ts 自动生成） */
export const weaponToChars: Record<string, string[]> = rawWeaponToChars;

// 国际化前的自定义需求保存中文词条。按属性类别校验，避免把其他数据传给 t()。
const legacyStats = new Map<string, string>(
  Object.entries(zhWeapons.weapon.stat).map(([id, name]) => [name, `weapon.stat.${id}`]),
);
legacyStats.set('终结技效率提升', 'weapon.stat.gat_passive_attr_usp');

function normalizeStat(value: unknown, allowed: string[]) {
  if (typeof value !== 'string') return '';
  const key = legacyStats.get(value) ?? value;
  return allowed.includes(key) ? key : '';
}

export function restoreEssenceStats(value: unknown): EssenceStat[] {
  if (!Array.isArray(value)) return [];
  const result: EssenceStat[] = [];
  for (const item of value) {
    if (!item || typeof item !== 'object') continue;
    const { weaponId, isCustom, attribute, secondary, skill } = item;
    if (
      isCustom !== true &&
      typeof weaponId === 'string' &&
      Object.prototype.hasOwnProperty.call(weapons, weaponId)
    ) {
      result.push({ ...weapons[weaponId]!.stats, isCustom: false, weaponId });
      continue;
    }
    const stats = {
      attribute: normalizeStat(attribute, allAttributeStats),
      secondary: normalizeStat(secondary, allSecondaryStats),
      skill: normalizeStat(skill, allSkillStats),
    };
    // 旧武器已下架时，保留可用属性作为自定义需求。
    if (isCustom === true || (stats.attribute && stats.secondary && stats.skill)) {
      result.push({ ...stats, isCustom: true, weaponId: null });
    }
  }
  return result;
}

export function restoreDisabledBattles(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return [
    ...new Set(
      value.filter(
        (id): id is string =>
          typeof id === 'string' && Object.prototype.hasOwnProperty.call(energyAlluviums, id),
      ),
    ),
  ];
}
