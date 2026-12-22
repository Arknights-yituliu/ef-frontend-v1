import { getGachaPoolColor, getGachaUpIds } from '../../shared/utils/gameData/gacha';
import { gachaCharPoolTable, gachaWeaponPoolTable, itemTable } from '../gameData';
import { getTranslation } from '../utils/translation';

export function makeGachaPools() {
  const pools = { ...gachaCharPoolTable, ...gachaWeaponPoolTable };
  const result: Record<
    string,
    { poolName: string; upIds: string[]; upNames: string[]; color?: string }
  > = {};
  for (const poolId of Object.keys(pools).toSorted()) {
    const pool = pools[poolId]!;
    const upIds = getGachaUpIds(poolId, pool);
    if (!upIds) continue;
    const poolName = getTranslation(pool.name, 'CN');
    if (!poolName) throw new Error(`无法解析卡池 ${poolId} 的名称`);
    const upNames = upIds.map((id) => {
      const item = itemTable[id];
      const name = item && getTranslation(item.name, 'CN');
      if (!name) throw new Error(`无法解析卡池 ${poolId} 的 UP ${id} 名称`);
      return name;
    });
    const color = getGachaPoolColor(gachaCharPoolTable[poolId]);
    result[poolId] = { poolName, color, upIds, upNames };
  }
  return result;
}
