import type { PoolSchedule, Reward } from '#shared/types/gacha-calculator';
import {
  calculateDaysDifference,
  calculateDiamondInRange,
  countTuesdaysBetweenV2,
  createRewardModuleTitle,
} from '#shared/utils/gacha-calculator';

import { numberRound } from '#shared/utils/numberUtil';
import { ref } from 'vue';
import PoolInfoTable from '@/custom/core/gacha/data/pool_info_table.json';
import { versionTable as VersionTable } from '@/custom/core/gacha/versionTable';
const MediumExchangeCrate = 20 * 0.05 + 15 * 0.35 + 10 * 0.6;

const poolStartDate = ref(new Date());

const freeMonthlyPassDays = 30;
const freeMonthlyPassDailyDiamond = 200;
const freeMonthlyPasses = ref<Reward[]>(
  [
    {
      id: 'free_monthly_pass_1',
      zh: '焕新月卡赠礼',
      start: new Date('2026/04/17 12:00:00'),
      end: new Date('2026/05/22 12:00:00'),
      version: '春晓时',
    },
    {
      id: '周年庆典月卡',
      zh: '周年庆典月卡',
      start: new Date('2026/12/29 12:00:00'),
      end: new Date('2027/01/28 12:00:00'),
      version: '苍白的终结者',
    },
  ].map(({ zh, ...pass }) => ({
    ...pass,
    name: { zh, en: '' },
    type: '通用',
    module: '日常',
    active: true,
    content: {
      originiumRecharge: 0,
      diamond: freeMonthlyPassDays * freeMonthlyPassDailyDiamond,
      ticketgachaStandardSingle: 0,
      ticketgachaSpecialSingle: 0,
      ticketgachaLimitedSingle: 0,
    },
  })),
);

function updateFreeMonthlyPass(start: Date, end: Date) {
  for (const pass of freeMonthlyPasses.value) {
    pass.content.diamond = calculateDiamondInRange(
      pass.start,
      freeMonthlyPassDays,
      freeMonthlyPassDays * freeMonthlyPassDailyDiamond,
      start,
      end,
    );
  }
}

const dailyReward = ref<Reward>({
  id: 'day_reward',
  name: {
    zh: `日常X0天`,
    en: '',
  },
  start: new Date('2026/01/22 12:00:00'),
  end: new Date('2099/12/31 12:00:00'),
  type: '通用',
  module: '日常',
  active: true,
  version: '基础资源',
  content: {
    originiumRecharge: 0,
    diamond: 0,
    ticketgachaStandardSingle: 0,
    ticketgachaSpecialSingle: 0,
    ticketgachaLimitedSingle: 0,
  },
});

const creditShopReward = ref<Reward>({
  id: 'credit_shop_reward',
  name: {
    zh: `信用商店（估算）× 0 天`,
    en: '',
  },
  start: new Date('2026/01/22 12:00:00'),
  end: new Date('2099/12/31 12:00:00'),
  type: '通用',
  module: '日常',
  active: true,
  version: '基础资源',
  content: {
    originiumRecharge: 0,
    diamond: 0,
    ticketgachaStandardSingle: 0,
    ticketgachaSpecialSingle: 0,
    ticketgachaLimitedSingle: 0,
  },
});

const weekTaskReward = ref<Reward>({
  id: 'week_task_reward',
  name: {
    zh: `周常奖励X0周`,
    en: '',
  },
  start: new Date('2026/01/22 12:00:00'),
  end: new Date('2099/12/31 12:00:00'),
  type: '通用',
  module: '日常',
  active: true,
  version: '基础资源',
  content: {
    originiumRecharge: 0,
    diamond: 0,
    ticketgachaStandardSingle: 0,
    ticketgachaSpecialSingle: 0,
    ticketgachaLimitedSingle: 0,
  },
});

function calculatorDailyReward(start: Date, end: Date): void {
  updateFreeMonthlyPass(start, end);
  const remainingDays: number = calculateDaysDifference(start, end);
  dailyReward.value.name = {
    zh: `日常 × ${numberRound(remainingDays, 0)} 天`,
    en: '',
  };
  dailyReward.value.content.diamond = numberRound(remainingDays, 0) * 200;

  creditShopReward.value.name = {
    zh: `信用商店（估算）× ${numberRound(remainingDays, 0)} 天`,
    en: '',
  };
  creditShopReward.value.content.diamond = numberRound(remainingDays, 0) * 25;

  const remainingWeek: number = countTuesdaysBetweenV2(start, end);
  weekTaskReward.value.name = {
    zh: `周常奖励 × ${numberRound(remainingWeek, 0)} 周`,
    en: '',
  };
  weekTaskReward.value.content.diamond = numberRound(remainingWeek, 0) * 500;
}

function createVersionDailyReward(start: Date, end: Date, version: string): Reward[] {
  const remainingDays: number = calculateDaysDifference(start, end);
  const remainingWeek: number = countTuesdaysBetweenV2(start, end) - 1;
  return [
    {
      id: 'day_reward',
      name: {
        zh: `日常 × ${numberRound(remainingDays, 0)} 天`,
        en: '',
      },
      start: new Date('2026/01/22 12:00:00'),
      end: new Date('2099/12/31 12:00:00'),
      type: '通用',
      module: '日常',
      active: true,
      version,
      content: {
        originiumRecharge: 0,
        diamond: numberRound(remainingDays, 0) * 200,
        ticketgachaStandardSingle: 0,
        ticketgachaSpecialSingle: 0,
        ticketgachaLimitedSingle: 0,
      },
    },
    {
      id: 'week_task_reward',
      name: {
        zh: `周常奖励 × ${numberRound(remainingWeek, 0)} 周`,
        en: '',
      },
      start: new Date('2026/01/22 12:00:00'),
      end: new Date('2099/12/31 12:00:00'),
      type: '通用',
      module: '日常',
      active: true,
      version,
      content: {
        originiumRecharge: 0,
        diamond: numberRound(remainingWeek, 0) * 500,
        ticketgachaStandardSingle: 0,
        ticketgachaSpecialSingle: 0,
        ticketgachaLimitedSingle: 0,
      },
    },
    {
      id: 'credit_shop_reward',
      name: {
        zh: `信用商店（估算）× ${numberRound(remainingDays, 0)} 天`,
        en: '',
      },
      start: new Date('2026/01/22 12:00:00'),
      end: new Date('2099/12/31 12:00:00'),
      type: '通用',
      module: '日常',
      active: true,
      version,
      content: {
        originiumRecharge: 0,
        diamond: numberRound(remainingDays, 0) * 25,
        ticketgachaStandardSingle: 0,
        ticketgachaSpecialSingle: 0,
        ticketgachaLimitedSingle: 0,
      },
    },
  ];
}

const dailyAllRewardTable = ref<Reward[]>([...freeMonthlyPasses.value]);

dailyAllRewardTable.value.push(createRewardModuleTitle('通行证'));

let bpTrackIndex = 1;
for (const version of VersionTable) {
  const bpTrackFree = {
    id: `bp_track_free_${bpTrackIndex}`,
    name: {
      zh: `基础配给·${version.version}`,
      en: '',
    },
    start: new Date(version.start),
    end: new Date(version.end),
    type: '通用',
    module: '日常',
    active: true,
    version: version.version,
    content: {
      originiumRecharge: 0,
      diamond: 600 + MediumExchangeCrate * 23,
      ticketgachaStandardSingle: 0,
      ticketgachaSpecialSingle: 0,
      ticketgachaLimitedSingle: 0,
    },
  };

  const bpTrackOriginium = {
    id: `bp_track_originium_${bpTrackIndex}`,
    name: {
      zh: `源石配给·${version.version}`,
      en: '',
    },
    start: new Date(version.start),
    end: new Date(version.end),
    type: '通用',
    module: '日常',
    active: true,
    version: version.version,
    content: {
      originiumRecharge: 3,
      diamond: 0,
      ticketgachaStandardSingle: 0,
      ticketgachaSpecialSingle: 0,
      ticketgachaLimitedSingle: 0,
    },
  };

  if (bpTrackIndex > 1) {
    bpTrackFree.content.ticketgachaStandardSingle = 2;
    bpTrackOriginium.content.ticketgachaStandardSingle = 4;
  }

  dailyAllRewardTable.value.push(bpTrackFree, bpTrackOriginium);
  bpTrackIndex++;
}

dailyAllRewardTable.value.push(createRewardModuleTitle('集成配额商店兑换'));

for (const poolInfo of PoolInfoTable as PoolSchedule[]) {
  // 仅用于生成卡池选项的记录（如合池）不参与奖励生成
  if (poolInfo.skipReward) {
    continue;
  }

  dailyAllRewardTable.value.push({
    id: `${poolInfo.character}卡池商店兑换寻访凭证`,
    name: {
      zh: `${poolInfo.character}卡池集成配额兑换`,
      en: '',
    },
    start: new Date(poolInfo.poolStart),
    end: new Date(poolInfo.poolEnd),
    type: poolInfo.character,
    module: '日常',
    active: true,
    version: poolInfo.version,
    content: {
      originiumRecharge: 0,
      diamond: 0,
      ticketgachaStandardSingle: 0,
      ticketgachaSpecialSingle: 0,
      ticketgachaLimitedSingle: 5,
    },
  });
}

// 保留完整版本的奖励，避免一览页受计算器按剩余天数调整赠礼金额的影响。
const fullDailyRewards = dailyAllRewardTable.value
  .filter((reward) => reward.module !== '标题')
  .map((reward) => ({ ...reward, content: { ...reward.content } }));
const dailyRewardDetails = [...fullDailyRewards];
for (const { version, start, end } of VersionTable) {
  for (const reward of createVersionDailyReward(start, end, version)) {
    dailyRewardDetails.push({ ...reward, start, end });
  }
}

export {
  calculatorDailyReward,
  createVersionDailyReward,
  creditShopReward,
  dailyAllRewardTable,
  dailyReward,
  dailyRewardDetails,
  fullDailyRewards,
  poolStartDate,
  weekTaskReward,
};
