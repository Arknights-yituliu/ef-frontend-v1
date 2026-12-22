import { getSingleUpId } from '../../shared/utils/gameData/gacha';
import { gachaCharPoolTable, gachaWeaponPoolTable, itemTable } from '../gameData';
import { getTranslation } from '../utils/translation';

export function makeGachaPools() {
  const pools = { ...gachaCharPoolTable, ...gachaWeaponPoolTable };
  const result: Record<string, { poolName: string; upId: string; upName: string }> = {};
  for (const poolId of Object.keys(pools).toSorted()) {
    const pool = pools[poolId]!;
    const upId = getSingleUpId(poolId, pool);
    if (!upId) continue;
    const poolName = getTranslation(pool.name, 'CN');
    const item = itemTable[upId];
    const upName = item && getTranslation(item.name, 'CN');
    if (!poolName || !upName) throw new Error(`无法解析卡池 ${poolId} 或 UP ${upId} 的名称`);
    result[poolId] = { poolName, upId, upName };
  }
  return result;
}
