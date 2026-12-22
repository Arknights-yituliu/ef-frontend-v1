import {
  getGachaPoolColor,
  getGachaTable,
  getGachaUpIds,
  getPoolType,
} from '../../shared/utils/gameData/gacha';
import { defaultManifestUrl, resolveGameDataVersion } from '../../shared/utils/gameData/manifest';
import gachaPools from './gachaPools.json';

// yarn makedata 生成内置 UP 表，旧记录沿用唯一池名优先、池 ID 兜底的规则。
type Pool = (typeof gachaPools)[keyof typeof gachaPools] & { color?: string };
const byId = new Map<string, Pool>(Object.entries(gachaPools));
const byName = new Map<string, Pool | null>();
for (const pool of byId.values()) {
  byName.set(pool.poolName, byName.has(pool.poolName) ? null : pool);
}

// 没有单人 UP 池的干员按头像取色，按 ID 匹配以兼容不同语言的记录。
const characterColors = new Map([
  ['chr_0002_endminm', '#d9ba47'],
  ['chr_0003_endminf', '#d9ba47'],
  ['chr_0004_pelica', '#87b9df'],
  ['chr_0005_chen', '#4e86b5'],
  ['chr_0006_wolfgd', '#a03849'],
  ['chr_0007_ikut', '#356bd5'],
  ['chr_0009_azrila', '#e54a32'],
  ['chr_0011_seraph', '#329ba7'],
  ['chr_0012_avywen', '#c7a982'],
  ['chr_0014_aurora', '#869dd9'],
  ['chr_0015_lifeng', '#adb95d'],
  ['chr_0018_dapan', '#55bccb'],
  ['chr_0024_deepfin', '#5765ae'],
  ['chr_0025_ardelia', '#d776a3'],
  ['chr_0026_lastrite', '#1db6df'],
  ['chr_0029_pograni', '#d82745'],
  ['chr_0038_purrche', '#b82a32'],
  ['chr_0039_mimino', '#8037df'],
]);

// 联合池的颜色只用于卡池本身，不能覆盖其中任一干员的代表色。
for (const [poolId, pool] of byId) {
  if (!pool.color || getPoolType({ poolId }) !== 'limited' || pool.upIds.length !== 1) continue;
  characterColors.set(pool.upIds[0]!, pool.color);
  characterColors.set(pool.upNames[0]!, pool.color);
}

export function getCharacterColor(id: string, name: string) {
  return characterColors.get(id) ?? characterColors.get(name);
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
  extraColors: Map<string, string>,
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
      const pools: Record<
        string,
        { upCharIds?: string[]; upWeaponIds?: string[]; tabGradientColor?: string; color?: string }
      > = await response.json();
      for (const [id, pool] of Object.entries(pools)) {
        if (!pool || getGachaTable(id) !== table || byId.has(id)) continue;
        const upIds = getGachaUpIds(id, pool);
        if (!upIds) continue;
        extraUpIds.set(id, upIds);
        const color = getGachaPoolColor(pool);
        if (!color) continue;
        extraColors.set(id, color);
        if (getPoolType({ poolId: id }) === 'limited' && upIds.length === 1) {
          extraColors.set(upIds[0]!, color);
        }
      }
    }),
  );
}
