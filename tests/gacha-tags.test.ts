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

test('同一来源只显示最高多金档位，统计命中次数和最近区间', () => {
  const result = tags([...ten(1), ...ten(11, 3), ...ten(21, 3), ...ten(31)], ten(1));
  assert.equal(result.get('character-batch')?.name, '十连三金');
  assert.equal(result.get('character-batch')?.value, '2 次');
  assert.match(result.get('character-batch')!.detail, /21–30/);
  assert.equal(result.get('weapon-batch')?.name, '武库双金');
  assert.ok(!result.has('single'));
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

test('推测单抽需要时间唯一、序号连续且非赠送，武器不参与', () => {
  const left = pull(1, { rarity: 4 });
  const right = pull(3, { rarity: 5 });
  assert.equal(tags([left, pull(2), right]).get('single')?.value, '1 次');
  for (const change of [
    { isFree: true },
    { gachaTs: '' },
    { gachaTs: Number(left.gachaTs) * 1000 },
    { gachaTs: 'invalid' },
  ]) {
    assert.ok(!tags([left, pull(2, change), right]).has('single'));
  }
  assert.ok(!tags([left, pull(2), pull(4, { rarity: 4 })]).has('single'));
  assert.ok(!tags([left, pull(2)]).has('single'));
  assert.ok(!tags([], [left, pull(2), right]).has('single'));
});

test('分开统计限定和重构连中，断档、歪或未知卡池中断，赠送跳过', () => {
  const id = 'streak-limited';
  assert.equal(tags([pull(1), pull(2), pull(3, { isFree: true }), pull(4)]).get(id)?.value, '3 连');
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

test('联合池按池集齐全部 UP，支持赠送，重复抽中不算集齐', () => {
  const first = pull(1, { poolId: 'joint_test' });
  const second = pull(2, { poolId: 'joint_test', charId: 'chr_b', charName: '乙', isFree: true });
  const result = tags([first, second]);
  assert.ok(result.has('gift') && result.has('joint'));
  assert.ok(!tags([first, { ...second, charId: 'chr_a' }]).has('joint'));
  assert.ok(!tags([first, { ...second, poolId: 'joint_other' }]).has('joint'));
});

test('六星集结按干员去重，兼容旧记录缺少 ID，武器不计入', () => {
  const chars = [1, 2, 3, 4, 5].map((n) => pull(n, { charId: 'chr_' + n, charName: '干员' + n }));
  assert.ok(!tags(chars.slice(0, 4), [pull(1)]).has('roster'));
  assert.equal(
    tags([...chars, pull(6, { charId: '', charName: '干员1' })]).get('roster')?.value,
    '5 名',
  );
  assert.equal(tags([]).size, 0);
});
