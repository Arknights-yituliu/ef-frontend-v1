// yarn jiti tests/gacha-tags.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getGachaTags } from '../custom/core/gacha-tags';

type Pull = Parameters<typeof getGachaTags>[0][number];
const up = new Map([
  ['special_test', ['chr_a']],
  ['rerun_chr_test', ['chr_a']],
  ['joint_test', ['chr_a', 'chr_b']],
]);
function pull(seq: number, overrides: Partial<Pull> = {}): Pull {
  return {
    seqId: String(seq),
    poolId: 'special_test',
    poolName: '测试',
    rarity: 6,
    gachaTs: 1_700_000_000 + seq,
    charId: 'chr_a',
    charName: '甲',
    isFree: false,
    ...overrides,
  };
}
function ten(start: number, hits = 2) {
  return Array.from({ length: 10 }, (_, i) =>
    pull(start + i, {
      gachaTs: String(1_700_000_000_000 + start),
      rarity: i < hits ? 6 : 4,
    }),
  );
}
function tags(chars: Pull[], weapons: Pull[] = []) {
  return new Map(getGachaTags(chars, weapons, up, new Set()).map((tag) => [tag.id, tag]));
}

test('同一来源只显示最高多金档位，统计命中次数', () => {
  const result = tags([...ten(1), ...ten(11, 3), ...ten(21, 3), ...ten(31)], ten(1));
  assert.equal(result.get('character-batch')?.name, '十连三金');
  assert.equal(result.get('character-batch')?.value, '2 次');
  assert.equal(result.get('weapon-batch')?.name, '武库双金');
  assert.equal(result.get('single')?.value, '7 次');
});

test('跨批次、跨池、缺号、缺时间、赠送均不能拼成十连双金', () => {
  for (const change of [
    { gachaTs: 123 },
    { poolId: 'joint_test' },
    { seqId: '11' },
    { gachaTs: '' },
    { isFree: true },
  ]) {
    const batch = ten(1);
    Object.assign(batch[9]!, change);
    assert.ok(!tags(batch).has('character-batch'));
  }
  assert.ok(!tags([...ten(1, 1), ...ten(11, 1)]).has('character-batch'));
});

test('单抽出金只看同池零垫抽的第一抽，与时间和是否十连无关', () => {
  assert.equal(tags([pull(1, { gachaTs: '' })]).get('single')?.value, '1 次');
  assert.ok(!tags([pull(1, { rarity: 4 }), pull(2), pull(3, { rarity: 5 })]).has('single'));
  assert.equal(
    tags([
      pull(1, { rarity: 4 }),
      pull(2),
      pull(3, { poolId: 'standard', rarity: 5 }),
      pull(4),
    ]).get('single')?.value,
    '1 次',
  );
  assert.equal(
    tags([pull(1, { rarity: 4 }), pull(2, { poolId: 'standard' }), pull(3)]).get('single')?.value,
    '1 次',
  );
  assert.ok(!tags([], [pull(1)]).has('single'));
});

test('赠送不增加或重置垫抽，记录断档时等待下次六星重置', () => {
  assert.ok(!tags([pull(1, { rarity: 4 }), pull(2, { isFree: true }), pull(3)]).has('single'));
  assert.equal(tags([pull(1, { isFree: true }), pull(2)]).get('single')?.value, '1 次');
  assert.ok(!tags([pull(12)]).has('single'));
  assert.equal(tags([pull(1), pull(3), pull(4)]).get('single')?.value, '2 次');
});

test('分开统计限定和重构连中，断档、歪或未知卡池中断，赠送跳过', () => {
  const id = 'streak-limited';
  assert.equal(
    tags([pull(1), pull(2), pull(3, { isFree: true }), pull(4)]).get(id)?.name,
    '3连不歪',
  );
  for (const change of [
    { poolId: 'rerun_chr_test' },
    { poolId: 'special_unknown' },
    { charId: 'chr_b' },
    { isFree: true },
  ]) {
    assert.ok(!tags([pull(1), pull(2, change), pull(3)]).has(id));
  }
  assert.ok(!tags([pull(1), pull(2), pull(4)]).has(id));
  assert.ok(tags([1, 2, 3].map((n) => pull(n, { poolId: 'rerun_chr_test' }))).has('streak-rerun'));
});

test('仅保留静态标签，联合与收藏不授予标签', () => {
  const chars = [1, 2, 3, 4, 5].map((n) =>
    pull(n, { poolId: 'joint_test', charId: 'chr_' + n, charName: '干员' + n, isFree: true }),
  );
  assert.deepEqual(getGachaTags(chars, [], up, new Set()), [
    { id: 'gift', name: '免费六星', value: '5 次' },
  ]);
  assert.deepEqual(getGachaTags([pull(120)], [], up, new Set(['120'])), [
    { id: 'pity', name: '吃满大保底', value: '1 次' },
  ]);
  assert.equal(tags([]).size, 0);
});
