import { type GachaCategory, getPoolType } from '../../shared/utils/gameData/gacha';
import { findPool, matchGachaUp } from './gacha-pool-info';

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
  value: string;
  detail: string;
  icon: string;
  tone: 'gold' | 'teal' | 'violet' | 'orange';
}

function timestamp(value: string | number) {
  const numeric = Number(value);
  const time = Number.isFinite(numeric) ? numeric : Date.parse(String(value));
  if (!Number.isFinite(time) || time <= 0) return;
  // 兼容秒、毫秒和 ISO 时间。
  return time < 1e11 ? time * 1000 : time;
}

function adjacent(a: Pull, b: Pull) {
  const seq = Number(a.seqId);
  return Number.isSafeInteger(seq) && seq > 0 && Number(b.seqId) === seq + 1;
}

// 接口没有批次 ID。同一来源内只把同池、同时间、序号连续的十条有效记录视作十连。
function batchTags(records: readonly Pull[], weapon: boolean): GachaTag[] {
  const batches = new Map<number, Pull[]>();
  const singles: { time: number; pull: Pull }[] = [];
  for (const [i, r] of records.entries()) {
    const time = timestamp(r.gachaTs);
    if (!time) continue;
    const batch = batches.get(time) ?? [];
    batch.push(r);
    batches.set(time, batch);

    if (weapon || r.isFree || r.rarity !== 6) continue;
    const before = records[i - 1];
    const after = records[i + 1];
    // 断档边缘和截断的末尾无法排除残缺十连，等后续更新补齐再判断。
    if (before ? !adjacent(before, r) || !timestamp(before.gachaTs) : r.seqId !== '1') continue;
    if (after && adjacent(r, after) && timestamp(after.gachaTs)) singles.push({ time, pull: r });
  }

  const tags: GachaTag[] = [];
  let best: Pull[] = [];
  let times = 0;
  let range = '';
  for (const batch of batches.values()) {
    if (batch.length !== 10) continue;
    const first = batch[0]!;
    if (
      !first.poolId ||
      batch.some(
        (r, i) => r.isFree || r.poolId !== first.poolId || (i > 0 && !adjacent(batch[i - 1]!, r)),
      )
    )
      continue;
    const six = batch.filter((r) => r.rarity === 6);
    if (six.length < 2 || six.length < best.length) continue;
    times = six.length === best.length ? times + 1 : 1;
    best = six;
    range = `「${first.poolName}」序号 ${first.seqId}–${batch[9]!.seqId}`;
  }
  if (best.length > 0) {
    const count = best.length === 2 ? '双' : best.length === 3 ? '三' : best.length;
    tags.push({
      id: weapon ? 'weapon-batch' : 'character-batch',
      name: `${weapon ? '武库' : '十连'}${count}金`,
      value: `${times} 次`,
      detail: `按同池、同时间的连续十抽统计，排除赠送。单次最多出 ${best.length} 个六星。最近一次在${range}，获得${best.map((r) => r.charName).join('、')}。`,
      icon: weapon ? 'mdi-sword-cross' : 'mdi-star-four-points',
      tone: weapon ? 'violet' : 'gold',
    });
  }

  const hits = singles.filter(({ time }) => batches.get(time)?.length === 1);
  const last = hits.at(-1)?.pull;
  if (last)
    tags.push({
      id: 'single',
      name: '单抽出金',
      value: `${hits.length} 次`,
      detail: `按同一时间只有一条干员记录推测单抽，排除赠送和前后记录不全的情况。最近一次在「${last.poolName}」序号 ${last.seqId}，获得${last.charName}。`,
      icon: 'mdi-lightning-bolt',
      tone: 'gold',
    });
  return tags;
}

const streakNames = { limited: '限定', rerun: '重构', weapon: '武库' };

// 只统计可确认的非赠送六星。同类池可以跨期，断档、未知 UP 和未命中都会中断连中。
function streakTags(
  records: readonly Pull[],
  extraUpIds: ReadonlyMap<string, string[]>,
): GachaTag[] {
  const current = new Map<GachaCategory, number>();
  const best = new Map<keyof typeof streakNames, { count: number; last: Pull }>();
  for (const [i, r] of records.entries()) {
    if (i && !adjacent(records[i - 1]!, r)) current.clear();
    if (r.rarity !== 6 || r.isFree) continue;
    const type = getPoolType(r);
    if (type === 'permanent' || type === 'joint') continue;
    const count = matchGachaUp(r, extraUpIds) ? (current.get(type) ?? 0) + 1 : 0;
    current.set(type, count);
    if (count >= 3 && count >= (best.get(type)?.count ?? 0)) best.set(type, { count, last: r });
  }
  return [...best].map(([type, { count, last }]) => ({
    id: `streak-${type}`,
    name: `${streakNames[type]}连中`,
    value: `${count} 连`,
    detail: `${streakNames[type]}池最长连续 ${count} 个非赠送六星均为当期 UP，最后一个是「${last.poolName}」的${last.charName}。记录断档后重新计算。`,
    icon: 'mdi-target',
    tone: 'teal',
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
    ...batchTags(weapons, true),
    ...batchTags(characters, false),
    ...streakTags(characters, extraUpIds),
    ...streakTags(weapons, extraUpIds),
  ];
  const six = characters.filter((r) => r.rarity === 6);
  const gifts = six.filter((r) => r.isFree);
  const gift = gifts.at(-1);
  if (gift)
    tags.push({
      id: 'gift',
      name: '意外之喜',
      value: `${gifts.length} 次`,
      detail: `赠送寻访共获得 ${gifts.length} 个六星干员，最近一次是「${gift.poolName}」的${gift.charName}。赠送不参与单抽、十连和连中判定。`,
      icon: 'mdi-gift-outline',
      tone: 'teal',
    });

  const pity = six.findLast((r) => bigPityRecords.has(r.seqId));
  if (pity)
    tags.push({
      id: 'pity',
      name: '坚持到底',
      value: `${bigPityRecords.size} 次`,
      detail: `在限定池第 120 次非赠送寻访首次抽到该池 UP，最近一次是「${pity.poolName}」的${pity.charName}。仅统计从序号 1 起记录完整的部分。`,
      icon: 'mdi-flag-checkered',
      tone: 'orange',
    });

  // 联合池只看是否集齐池表内的 UP，不推测玩家自选目标。
  const jointPools = new Map<string, Pull[]>();
  for (const r of six) {
    if (getPoolType(r) !== 'joint') continue;
    const group = jointPools.get(r.poolId) ?? [];
    group.push(r);
    jointPools.set(r.poolId, group);
  }
  const completed: string[] = [];
  for (const [poolId, group] of jointPools) {
    const first = group[0]!;
    const pool = findPool(first);
    const ids = pool?.upIds ?? extraUpIds.get(poolId);
    if (!ids || ids.length < 2) continue;
    const names = ids.map(
      (id, i) =>
        group.find((r) => (r.charId ? r.charId === id : r.charName === pool?.upNames[i]))?.charName,
    );
    if (names.every(Boolean)) completed.push(`「${first.poolName}」的${names.join('、')}`);
  }
  if (completed.length > 0)
    tags.push({
      id: 'joint',
      name: '联合齐聚',
      value: `${completed.length} 池`,
      detail: `在同一联合寻访中集齐卡池表列出的全部 UP 干员，含赠送。已集齐${completed.join('，')}。`,
      icon: 'mdi-account-group',
      tone: 'teal',
    });

  const byName = new Map(six.filter((r) => r.charId).map((r) => [r.charName, r.charId]));
  const roster = new Set(six.map((r) => r.charId || byName.get(r.charName) || r.charName));
  if (roster.size >= 5)
    tags.push({
      id: 'roster',
      name: '六星集结',
      value: `${roster.size} 名`,
      detail: `抽到 5 名不同六星干员即可获得。当前记录中有 ${six.length} 个六星干员，去重后共 ${roster.size} 名，含赠送。`,
      icon: 'mdi-star-circle-outline',
      tone: 'gold',
    });
  return tags;
}
