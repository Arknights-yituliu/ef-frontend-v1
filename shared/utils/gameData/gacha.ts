/** 只处理抽卡分析现有的限定池和武器池。早期武器池 ID 拼作 weponbox。 */
export function getGachaTable(poolId: string) {
  if (/^(special|activity)_/.test(poolId)) return 'GachaCharPoolTable';
  if (/^(weaponbox|weponbox)_/.test(poolId)) return 'GachaWeaponPoolTable';
}

export function getSingleUpId(
  poolId: string,
  pool: { upCharIds?: string[]; upWeaponIds?: string[] },
) {
  const table = getGachaTable(poolId);
  if (!table) return;
  const isCharacter = table === 'GachaCharPoolTable';
  const ids = isCharacter ? pool.upCharIds : pool.upWeaponIds;
  if (!Array.isArray(ids) || ids.length !== 1) return;
  const id = ids[0];
  if (typeof id === 'string' && id.startsWith(isCharacter ? 'chr_' : 'wpn_')) return id;
}
