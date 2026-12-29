import type { PoolSchedule, Reward } from '#shared/types/gacha-calculator';

import { calculateDiamondInRange } from '#shared/utils/gacha-calculator';
import { ref } from 'vue';

import OtherRewardTableJson from '@/custom/core/gacha/data/activity_other_reward_table.json';
import ActivityRewardTable from '@/custom/core/gacha/data/activity_reward_table.json';
import PoolInfoTable from '@/custom/core/gacha/data/pool_info_table.json';
import sklandSignInTable from '@/custom/core/gacha/data/skland_sign_in_table.json';

const currentVersion = '苍白的终结者';
const DEFAULT_ACTIVITY_GACHA_REWARD_DAYS = 1;
const activityGachaRewardDayOverrides: Record<string, number> = {
  宏运连连乐: 15,
  '宏运连连乐·苍白的终结者': 15,
  '版本预热签到·苍白的终结者': 3,
};

const activityReward = ref<Reward[]>([]);

function applyGachaRewardDays(reward: Reward) {
  reward.gachaRewardDays =
    activityGachaRewardDayOverrides[reward.id] ?? DEFAULT_ACTIVITY_GACHA_REWARD_DAYS;
}

// 仅在攒抽计算器中折算，版本总览保留完整奖励。
export function getActivityRewardForRange(reward: Reward, start: Date, end: Date): Reward {
  const days = reward.gachaRewardDays ?? 1;
  // 签到奖励按天数同步勾选状态，只有连连乐按天均摊嵌晶玉。
  if (days <= 1 || reward.name.zh !== '宏运连连乐') return reward;

  const diamond = calculateDiamondInRange(reward.start, days, reward.content.diamond, start, end);
  return { ...reward, content: { ...reward.content, diamond } };
}

for (const reward of ActivityRewardTable as Reward[]) {
  reward.start = new Date(reward.start);
  reward.end = new Date(reward.end);
  applyGachaRewardDays(reward);

  reward.active = currentVersion === reward.version;
  if (reward.start.getTime() < Date.now() && (reward.gachaRewardDays ?? 1) === 1) {
    reward.active = false;
  }

  activityReward.value.push(reward);
}

for (const reward of OtherRewardTableJson as Reward[]) {
  reward.start = new Date(reward.start);
  reward.end = new Date(reward.end);
  applyGachaRewardDays(reward);
  reward.active = currentVersion === reward.version;
  if (reward.start.getTime() < Date.now()) {
    reward.active = false;
  }
  activityReward.value.push(reward);
}

for (const reward of sklandSignInTable as Reward[]) {
  reward.start = new Date(reward.start);
  reward.end = new Date(reward.end);
  applyGachaRewardDays(reward);
  reward.active = currentVersion === reward.version;
  if (reward.start.getTime() < Date.now()) {
    reward.active = false;
  }
  activityReward.value.push(reward);
}

export { activityReward };

createNewPoolActivity();

activityReward.value.sort((a: { start: string | Date }, b: { start: string | Date }) => {
  const aTime = typeof a.start === 'string' ? new Date(a.start).getTime() : a.start.getTime();
  const bTime = typeof b.start === 'string' ? new Date(b.start).getTime() : b.start.getTime();
  return bTime - aTime;
});

function createNewPoolActivity() {
  for (const item of PoolInfoTable as PoolSchedule[]) {
    // 仅用于生成卡池选项的记录（如合池）不参与奖励生成
    if (item.skipReward) {
      continue;
    }

    const startDate = new Date(item.poolStart);
    if (item.combatDrills) {
      const reward1: Reward = {
        id: `作战演练·${item.character}`,
        name: {
          zh: `作战演练·${item.character}`,
          en: '',
        },
        start: startDate,
        // 作战演练随对应特许寻访结束，同版本的下一期卡池不再计入。
        end: new Date(item.poolEnd),
        gachaRewardDays: DEFAULT_ACTIVITY_GACHA_REWARD_DAYS,
        type: '通用',
        module: '版本活动',
        active: currentVersion === item.version,
        version: item.version,
        content: {
          originiumRecharge: 0,
          diamond: 100,
          ticketgachaStandardSingle: 0,
          ticketgachaSpecialSingle: 0,
          ticketgachaLimitedSingle: 0,
        },
      };
      activityReward.value.push(reward1);
    }

    const reward3: Reward = {
      id: `${item.poolName}卡池签到`,
      name: {
        zh: `${item.poolName}卡池签到`,
        en: '',
      },
      start: new Date(item.poolStart),
      end: new Date(item.poolEnd),
      gachaRewardDays: 3,
      type: item.character,
      module: '版本活动',
      active: currentVersion === item.version,
      version: item.version,
      content: {
        originiumRecharge: 0,
        diamond: 0,
        ticketgachaStandardSingle: 0,
        ticketgachaSpecialSingle: 0,
        ticketgachaLimitedSingle: 5,
      },
    };
    activityReward.value.push(reward3);
  }
}
