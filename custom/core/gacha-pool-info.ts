import { getGachaTable, getGachaUpIds } from '../../shared/utils/gameData/gacha';
import { defaultManifestUrl, resolveGameDataVersion } from '../../shared/utils/gameData/manifest';
import gachaPools from './gachaPools.json';

// yarn makedata 生成内置 UP 表，旧记录沿用唯一池名优先、池 ID 兜底的规则。
type Pool = (typeof gachaPools)[keyof typeof gachaPools];
const byId = new Map<string, Pool>(Object.entries(gachaPools));
const byName = new Map<string, Pool | null>();
for (const pool of byId.values()) {
  byName.set(pool.poolName, byName.has(pool.poolName) ? null : pool);
}

interface PoolRecord {
  poolId: string;
  poolName: string;
  charId: string;
}

export function findPool(record: Pick<PoolRecord, 'poolId' | 'poolName'>) {
  return byName.get(record.poolName) ?? byId.get(record.poolId);
}

/** 未知卡池不标记为歪。旧备份缺少物品 ID 时，仍可用中文名称匹配。 */
export function matchGachaUp(
  record: PoolRecord & ({ character: string } | { charName: string }),
  extraUpIds: ReadonlyMap<string, string[]>,
): boolean | undefined {
  const pool = findPool(record);
  const upIds = pool?.upIds ?? extraUpIds.get(record.poolId);
  if (upIds && record.charId) return upIds.includes(record.charId);
  if (pool)
    return pool.upNames.includes('character' in record ? record.character : record.charName);
}

/** 只在遇到新池时补查公开表。请求与账号无关，无需下载物品表或语言包。 */
export async function loadMissingGachaPools(
  records: PoolRecord[],
  extraUpIds: Map<string, string[]>,
) {
  const tables = new Set<string>();
  for (const record of records) {
    if (findPool(record) || extraUpIds.has(record.poolId)) continue;
    const table = getGachaTable(record.poolId);
    if (table) tables.add(table);
  }
  if (tables.size === 0) return;

  const signal = AbortSignal.timeout(8000);
  const { tableCfgUrl } = await resolveGameDataVersion(defaultManifestUrl, signal);
  await Promise.all(
    [...tables].map(async (table) => {
      const response = await fetch(`${tableCfgUrl}/${table}.json`, { signal, credentials: 'omit' });
      if (!response.ok) throw new Error(`获取 ${table} 失败：${response.status}`);
      const pools: Record<string, { upCharIds?: string[]; upWeaponIds?: string[] }> =
        await response.json();
      for (const [id, pool] of Object.entries(pools)) {
        if (!pool || getGachaTable(id) !== table || byId.has(id)) continue;
        const upIds = getGachaUpIds(id, pool);
        if (upIds) extraUpIds.set(id, upIds);
      }
    }),
  );
}
