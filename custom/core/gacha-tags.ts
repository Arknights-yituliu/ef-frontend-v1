import { type GachaCategory, getPoolType } from '../../shared/utils/gameData/gacha';
import { matchGachaUp } from './gacha-pool-info';

interface Pull {
  poolId: string;
  poolName: string;
  poolType?: string;
  seqId: string;
  gachaTs: string | number;
  charId: string;
  charName: string;
  rarity: number;
  isFree: boolean;
}

interface GachaTag {
  id: string;
  name: string;
  times: number;
}

function timestamp(value: string | number) {
  const numeric = Number(value);
  const time = Number.isFinite(numeric) ? numeric : Date.parse(String(value));
  if (!Number.isFinite(time) || time <= 0) return;
  return time < 1e11 ? time * 1000 : time;
}

function adjacent(a: Pull, b: Pull) {
  const seq = Number(a.seqId);
  return Number.isSafeInteger(seq) && seq > 0 && Number(b.seqId) === seq + 1;
}

// 同池首次寻访，或该池上个非赠送六星后的第一抽。缺失记录之后要等下一次出金才能确认重置。
function countFirstPulls(records: readonly Pull[]) {
  const reset = new Map<string, boolean>();
  let complete = true;
  let hits = 0;
  for (const [index, r] of records.entries()) {
    if (index === 0 ? Number(r.seqId) !== 1 : !adjacent(records[index - 1]!, r)) {
      reset.clear();
      complete = false;
    }
    if (r.isFree || !r.poolId) continue;
    if (r.rarity === 6 && (reset.get(r.poolId) ?? complete)) hits++;
    reset.set(r.poolId, r.rarity === 6);
  }
  return hits;
}

// 时间戳仅用于识别同批十连。
function batchTags(records: readonly Pull[], weapon: boolean): GachaTag[] {
  const batches = new Map<number, Pull[]>();
  for (const r of records) {
    const time = timestamp(r.gachaTs);
    if (!time) continue;
    const batch = batches.get(time) ?? [];
    batch.push(r);
    batches.set(time, batch);
  }

  let best = 0;
  let times = 0;
  for (const batch of batches.values()) {
    const first = batch[0]!;
    if (batch.length !== 10 || !first.poolId) continue;
    if (
      batch.some(
        (r, i) => r.isFree || r.poolId !== first.poolId || (i > 0 && !adjacent(batch[i - 1]!, r)),
      )
    )
      continue;
    const six = batch.filter((r) => r.rarity === 6).length;
    if (six < 2 || six < best) continue;
    times = six === best ? times + 1 : 1;
    best = six;
  }

  const tags: GachaTag[] = [];
  if (best) {
    const count = best === 2 ? '双' : best === 3 ? '三' : best;
    tags.push({
      id: weapon ? 'weapon-batch' : 'character-batch',
      name: `${weapon ? '武库' : '十连'}${count}金`,
      times,
    });
  }
  return tags;
}

const streakNames = { limited: '限定', rerun: '重构', weapon: '武库' };

// 同类池可以跨期，断档、未知 UP 和未命中都会中断连续记录。
function streakTags(
  records: readonly Pull[],
  extraUpIds: ReadonlyMap<string, string[]>,
): GachaTag[] {
  const current = new Map<GachaCategory, number>();
  const best = new Map<keyof typeof streakNames, { count: number; times: number }>();
  for (const [i, r] of records.entries()) {
    if (i && !adjacent(records[i - 1]!, r)) current.clear();
    if (r.rarity !== 6 || r.isFree) continue;
    const type = getPoolType(r);
    if (type === 'permanent' || type === 'joint') continue;
    const count = matchGachaUp(r, extraUpIds) ? (current.get(type) ?? 0) + 1 : 0;
    current.set(type, count);
    if (count < 3) continue;
    // 只计独立的最长连胜段。连胜延长时，原先较短的纪录作废。
    const record = best.get(type);
    if (!record || count > record.count) best.set(type, { count, times: 1 });
    else if (count === record.count) record.times++;
  }
  return [...best].map(([type, { count, times }]) => ({
    id: `streak-${type}`,
    name: `${streakNames[type]} ${count}连不歪`,
    times,
  }));
}

/** 输入是按序号升序、已去重和过滤无效项的原始抽卡记录。两种来源的序号互相独立。 */
export function getGachaTags(
  characters: readonly Pull[],
  weapons: readonly Pull[],
  extraUpIds: ReadonlyMap<string, string[]>,
  bigPityRecords: ReadonlySet<string>,
): GachaTag[] {
  const tags = [
    ...batchTags(characters, false),
    ...batchTags(weapons, true),
    ...streakTags(characters, extraUpIds),
    ...streakTags(weapons, extraUpIds),
  ];
  const singles = countFirstPulls(characters);
  if (singles) tags.push({ id: 'single', name: '单抽出金', times: singles });
  const gifts = characters.filter((r) => r.rarity === 6 && r.isFree).length;
  if (gifts) tags.push({ id: 'gift', name: '免费六星', times: gifts });
  if (bigPityRecords.size > 0)
    tags.push({ id: 'pity', name: '吃满大保底', times: bigPityRecords.size });
  return tags;
}
