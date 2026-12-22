// yarn jiti tests/gacha-luck.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  limitedSample,
  luckDistribution,
  luckPosition,
  sixStarRate,
} from '../custom/core/gacha-luck';

function close(actual: number, expected: number) {
  assert.ok(Math.abs(actual - expected) < 1e-10, `${actual} ≠ ${expected}`);
}

test('从零垫抽开始，首抽六星概率 0.8%，UP 概率 0.4%', () => {
  assert.deepEqual(luckDistribution([], 'six'), [1]);
  close(luckDistribution([1], 'six')[1]!, 0.008);
  close(luckDistribution([1], 'up')[1]!, 0.004);
  close(sixStarRate(65), 0.008);
  close(sixStarRate(66), 0.058);
  close(sixStarRate(80), 1);
});

test('六星垫抽跨期继承，首次 UP 保底只对当期生效', () => {
  assert.ok(luckDistribution([79], 'six')[0]! > 0);
  assert.equal(luckDistribution([80], 'six')[0], 0);
  const separate = luckDistribution([40, 40], 'six');
  for (const [i, p] of luckDistribution([80], 'six').entries()) close(separate[i] ?? 0, p);
  assert.equal(luckDistribution([120], 'up')[0], 0);
  assert.ok(luckDistribution([60, 60], 'up')[0]! > 0);
  assert.ok(luckDistribution([240], 'up')[1]! > 0);
  assert.equal(luckDistribution([120, 120], 'up')[1], 0);
});

test('多期概率和为一，分位取同分区间中点', () => {
  for (const metric of ['six', 'up'] as const) {
    const values = luckDistribution([117, 120, 11, 9, 10, 63], metric);
    assert.ok(values.every((p) => p >= 0));
    close(
      values.reduce((sum, p) => sum + p, 0),
      1,
    );
  }
  const result = luckPosition([0.1, 0.6, 0.3], 1);
  close(result.average, 1.2);
  close(result.percentile, 40);
  assert.equal(result.label, '中等');
  assert.equal(luckPosition([0.96, 0.04], 1).label, '欧皇');
});

test('样本按期保留垫抽，排除赠送、无效项和其他卡池，标记缺号与未知 UP', () => {
  const up = new Map([['special_test', ['chr_a']]]);
  const first = {
    seqId: '1',
    poolId: 'special_test',
    poolName: '测试',
    charId: 'chr_a',
    charName: '甲',
    rarity: 6,
    isFree: false,
  };
  const records = [
    first,
    { ...first, seqId: '2', isFree: true },
    { ...first, seqId: '3', rarity: 4 },
    { ...first, seqId: '4', poolId: 'joint_test' },
    { ...first, seqId: '5', charName: '寻访情报书' },
  ];
  assert.deepEqual(limitedSample(records, up), {
    sizes: [2],
    pulls: 2,
    six: 1,
    up: 1,
    unknown: 0,
    incomplete: false,
  });
  assert.deepEqual(
    limitedSample([...records, { ...first, seqId: '7', poolId: 'special_future' }], up),
    { sizes: [2, 1], pulls: 3, six: 2, up: 1, unknown: 1, incomplete: true },
  );
  assert.equal(limitedSample([], up).pulls, 0);
});
