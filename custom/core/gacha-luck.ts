import { getPoolType } from '../../shared/utils/gameData/gacha';
import { matchGachaUp } from './gacha-pool-info';

export type LuckMetric = 'up' | 'six';

const PITY = 80;

export function sixStarRate(pull: number) {
  return pull >= PITY ? 1 : 0.008 + Math.max(0, pull - 65) * 0.05;
}

interface RecordForLuck {
  seqId: string;
  poolType?: string;
  poolId: string;
  poolName: string;
  charId: string;
  charName: string;
  rarity: number;
  isFree: boolean;
}

// 按实际投入固定每期的抽数，包含未出金的垫抽。序号检查用未过滤的原始干员记录。
export function limitedSample(
  records: readonly RecordForLuck[],
  extraUpIds: ReadonlyMap<string, string[]>,
) {
  const banners = new Map<string, number>();
  let six = 0;
  let up = 0;
  let unknown = 0;
  let incomplete = false;
  for (const [index, r] of records.entries()) {
    if (Number(r.seqId) !== index + 1) incomplete = true;
    if (getPoolType(r) !== 'limited' || r.isFree || !isAnalysisRecord(r)) continue;
    banners.set(r.poolId, (banners.get(r.poolId) ?? 0) + 1);
    if (r.rarity !== 6) continue;
    six++;
    const match = matchGachaUp(r, extraUpIds);
    if (match === undefined) unknown++;
    else if (match) up++;
  }
  const sizes = [...banners.values()];
  return { sizes, pulls: sizes.reduce((a, b) => a + b, 0), six, up, unknown, incomplete };
}

export function isAnalysisRecord(record: Pick<RecordForLuck, 'charName' | 'rarity'>) {
  return record.rarity !== 0 && !!record.charName?.trim() && record.charName !== '寻访情报书';
}

const rates = Array.from({ length: PITY }, (_, i) => sixStarRate(i + 1));

// 外层按目标数量分组。每组前 80 格是未中当期 UP 的垫抽分布，后 80 格是已中的分布。
// 换期只重置当期 UP 状态。小保底跨期继承，大保底只对当期首次 UP 生效。
export function luckDistribution(sizes: readonly number[], metric: LuckMetric) {
  const start = new Float64Array(PITY * 2);
  start[0] = 1;
  let states = new Map<number, Float64Array>([[0, start]]);
  for (const size of sizes) {
    for (let pull = 1; pull <= size; pull++) {
      const next = new Map<number, Float64Array>();
      for (const [count, state] of states) {
        const same = next.get(count) ?? new Float64Array(PITY * 2);
        const more = next.get(count + 1) ?? new Float64Array(PITY * 2);
        let added = false;
        for (let i = 0; i < 2 * PITY; i++) {
          const mass = state[i]!;
          // 丢弃远低于显示精度的尾部，避免为不可见的极端结果分配整行。
          if (mass < 1e-15) continue;
          added = true;
          const misses = i % PITY;
          const hasUp = pull > 1 && i >= PITY;
          const offset = hasUp ? PITY : 0;
          if (pull === 120 && !hasUp) {
            more[PITY]! += mass;
            continue;
          }
          const rate = rates[misses]!;
          if (rate < 1) same[offset + misses + 1]! += mass * (1 - rate);
          more[PITY]! += mass * rate * 0.5;
          const offBanner = metric === 'six' ? more : same;
          offBanner[offset]! += mass * rate * 0.5;
        }
        if (added) {
          next.set(count, same);
          next.set(count + 1, more);
        }
      }
      states = next;
    }
  }

  const probabilities = Array.from({ length: Math.max(...states.keys()) + 1 }, () => 0);
  for (const [count, state] of states) {
    probabilities[count] = state.reduce((sum, p) => sum + p, 0);
  }
  const total = probabilities.reduce((sum, p) => sum + p, 0);
  return probabilities.map((p) => p / total);
}

export function luckPosition(probabilities: number[], actual: number) {
  const average = probabilities.reduce((sum, p, i) => sum + p * i, 0);
  const lower = probabilities.slice(0, actual).reduce((sum, p) => sum + p, 0);
  const tied = probabilities[actual] ?? 0;
  const percentile = Math.min(100, (lower + tied / 2) * 100);
  const label =
    percentile >= 95
      ? '欧皇'
      : percentile >= 75
        ? '偏欧'
        : percentile >= 25
          ? '中等'
          : percentile >= 5
            ? '偏非'
            : '非酋';
  return { average, lower, tied, percentile, label };
}
