// yarn jiti tests/client-recovery.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { restoreDisabledBattles, restoreEssenceStats, weapons } from '../custom/core/weaponEssence';

test('无效存档不影响有效武器，已有武器以当前属性为准', () => {
  for (const bad of [null, {}, 'foo', [null, 1, {}, { weaponId: '__proto__' }]]) {
    assert.deepEqual(restoreEssenceStats(bad), []);
    assert.deepEqual(restoreDisabledBattles(bad), []);
  }
  const weaponId = 'wpn_claym_0003';
  assert.deepEqual(restoreEssenceStats([null, { weaponId, attribute: '旧属性' }]), [
    { ...weapons[weaponId]!.stats, weaponId, isCustom: false },
  ]);
  const id = 'world_energy_point_group01';
  assert.deepEqual(restoreDisabledBattles([id, id, 'missing', null, 'constructor']), [id]);
});

test('旧版中文需求和下架武器可以恢复，空白自定义需求可以继续编辑', () => {
  const old = { attribute: '力量提升', secondary: '攻击提升', skill: '压制' };
  const result = restoreEssenceStats([
    { ...old, isCustom: true },
    { ...old, weaponId: 'removed' },
    { isCustom: true, skill: {} },
  ]);
  assert.deepEqual(result[0], {
    isCustom: true,
    weaponId: null,
    attribute: 'weapon.stat.gat_passive_attr_str',
    secondary: 'weapon.stat.gat_passive_attr_atk',
    skill: 'weapon.stat.gst_passive_tactic',
  });
  assert.deepEqual(result[0], result[1]);
  assert.equal(result[2]?.skill, '');
  assert.deepEqual(restoreEssenceStats(result), result);
});
