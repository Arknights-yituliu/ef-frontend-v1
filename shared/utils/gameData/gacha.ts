export type GachaCategory = 'limited' | 'rerun' | 'joint' | 'permanent' | 'weapon';

/** 优先使用接口类型，旧备份和武器池按池 ID 识别。启程仍与常驻合并。 */
export function getPoolType({
  poolId,
  poolType,
}: {
  poolId: string;
  poolType?: string;
}): GachaCategory {
  switch (poolType) {
    case 'E_CharacterGachaPoolType_Special': {
      return 'limited';
    }
    case 'E_CharacterGachaPoolType_Rerun': {
      return 'rerun';
    }
    case 'E_CharacterGachaPoolType_Joint': {
      return 'joint';
    }
    case 'E_CharacterGachaPoolType_Standard':
    case 'E_CharacterGachaPoolType_Beginner': {
      return 'permanent';
    }
  }

  // 早期武器池 ID 拼作 weponbox，重构武器仍归入武库申领。
  if (/^(weaponbox|weponbox|rerun_wpn)_/.test(poolId)) return 'weapon';
  if (poolId.startsWith('rerun_chr_')) return 'rerun';
  if (poolId.startsWith('joint_')) return 'joint';
  if (/^(special|activity)_/.test(poolId)) return 'limited';
  return 'permanent';
}

export function getGachaTable(poolId: string) {
  const category = getPoolType({ poolId });
  if (category === 'weapon') return 'GachaWeaponPoolTable';
  if (category !== 'permanent') return 'GachaCharPoolTable';
}

/** 卡池页签色优先，部分卡池的通用 color 与页签、立绘不同。 */
export function getGachaPoolColor(pool?: { tabGradientColor?: string; color?: string }) {
  const hex = pool?.tabGradientColor || pool?.color;
  return hex && /^[0-9a-f]{6}$/i.test(hex) ? `#${hex}` : undefined;
}

export function getGachaUpIds(
  poolId: string,
  pool: { upCharIds?: string[]; upWeaponIds?: string[] },
) {
  const table = getGachaTable(poolId);
  if (!table) return;
  const isCharacter = table === 'GachaCharPoolTable';
  const ids = isCharacter ? pool.upCharIds : pool.upWeaponIds;
  if (!Array.isArray(ids) || ids.length === 0) return;
  const prefix = isCharacter ? 'chr_' : 'wpn_';
  if (ids.every((id) => typeof id === 'string' && id.startsWith(prefix))) return ids;
}
