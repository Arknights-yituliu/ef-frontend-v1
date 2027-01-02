import type { LocalizedText } from '../../shared/types/common';
import type { PackContent, PackData, PackGroupData, PackShopData } from '../../shared/types/pack';
import type { CashShopGoods, ItemBundle } from '../models';
import fs from 'node:fs';
import { DELISTED_PACK_CATEGORY, MANUAL_PACK_CATEGORY } from '../../shared/types/pack';
import {
  battlePassLevelTable,
  battlePassOverrideLevelTable,
  battlePassSeasonTable,
  battlePassTrackTable,
  cashShopGoodsTable,
  cashShopGroupTable,
  cashShopHideInGameTable,
  cashShopTable,
  giftpackCashShopGoodsDataTable,
  itemTable,
  rewardTable,
} from '../gameData';
import { getLocalizedValue, getTranslation } from '../utils/translation';

const nonFirstRechargeOriginiumPackData = [
  { price: 6, originumCount: 3 },
  { price: 30, originumCount: 15 },
  { price: 98, originumCount: 50 },
  { price: 198, originumCount: 102 },
  { price: 328, originumCount: 171 },
  { price: 648, originumCount: 350 },
];

const firstRechargeOriginiumPackData = [
  { price: 6, originumCount: 6 },
  { price: 30, originumCount: 24 },
  { price: 98, originumCount: 84 },
  { price: 198, originumCount: 170 },
  { price: 328, originumCount: 282 },
  { price: 648, originumCount: 560 },
];

const excludedPackIds = new Set([
  'resetid_giftpack_free_01',
  'resetid_giftpack_free_02',
  'resetid_giftpack_free_03',
  'resetid_giftpack_free_04',
  'resetid_giftpack_free_05',
  'resetid_giftpack_pay_01',
  'resetid_giftpack_pay_02',
  'resetid_giftpack_pay_03',
  'resetid_giftpack_pay_04',
  'resetid_giftpack_pay_05',
]);

// 已下架礼包保留历史数据，不再归入可购买分类。
const delistedPackIds = new Set([
  'giftpack_lt_decorate_1_4',
  'giftpack_lt_gacha_plus_1_4',
  'seasonal_crossover_lt_1_2_1',
]);
const delistedPackDisplayName: LocalizedText = {
  'zh-CN': '已下架礼包',
  'en-US': 'Discontinued Packs',
};

const manualPackDisplayName: LocalizedText = {
  'zh-CN': '临时礼包',
  'en-US': 'Temporary Packs',
};

interface ManualPackInput {
  name: string;
  price: number;
  items: Record<string, number>;
  start?: string;
  end?: string;
  purchaseLimit?: number;
}

function normalizePackName(name: string): string {
  return name
    .normalize('NFKC')
    .replace(/[\s\p{P}\p{S}]+/gu, '')
    .toLocaleLowerCase();
}

function parseManualTimestamp(value: string | undefined): number | undefined {
  if (!value) {
    return undefined;
  }

  const timestamp = Date.parse(value.replace(' ', 'T') + ':00+08:00');
  if (Number.isNaN(timestamp)) {
    throw new TypeError(`手动礼包时间格式错误：${value}，应为 YYYY-MM-DD HH:mm`);
  }
  return Math.floor(timestamp / 1000);
}

function readManualPacks(): ManualPackInput[] {
  const filePath = 'custom/core/manualPacks.json';
  const manualPacks = JSON.parse(fs.readFileSync(filePath, 'utf8')) as unknown;
  if (!Array.isArray(manualPacks)) {
    throw new TypeError(`${filePath} 必须是数组`);
  }
  return manualPacks as ManualPackInput[];
}

function makeManualPack(
  manualPack: ManualPackInput,
  manualIndex: number,
  itemIdByName: Map<string, string>,
): PackData {
  const contents = Object.entries(manualPack.items).map(([itemName, quantity]) => {
    const itemId = itemIdByName.get(itemName);
    if (!itemId) {
      throw new Error(`手动礼包「${manualPack.name}」中的物品无法识别：${itemName}`);
    }
    return { itemId, itemName, quantity };
  });

  return {
    packId: `manual_pack_${manualIndex + 1}`,
    displayName: { 'zh-CN': manualPack.name, 'en-US': manualPack.name },
    category: MANUAL_PACK_CATEGORY,
    price: manualPack.price,
    imageUrl: '',
    contents,
    startTimestamp: parseManualTimestamp(manualPack.start),
    endTimestamp: parseManualTimestamp(manualPack.end),
    purchaseLimit: manualPack.purchaseLimit,
  };
}

/**
 * 判定是否为限时寻访组合包
 * 标准：98 元，且类型为 Seasonal_Rec_pack 或 Fest_pack，且名称以“寻访组合包”结尾，且含有 80000 折金票
 * 注：最新上线的组合包其奖励数据可能尚未解包（RewardTable 中缺失），此时无法校验 80000 折金票，
 *     但价格、类型、名称均符合，仍按寻访组合包处理，避免因数据缺失而中断。
 */
function isSeasonalGachaPack(goods: CashShopGoods): boolean {
  const reward = rewardTable[goods.rewardId];
  return (
    goods.priceCNY === 98 &&
    ['Seasonal_Rec_pack', 'Fest_pack'].includes(goods.cashShopId) &&
    getTranslation(goods.goodsName, 'CN').endsWith('寻访组合包') &&
    (reward === undefined ||
      reward.itemBundles.some(
        (bundle: ItemBundle) => bundle.id === 'item_gold' && bundle.count === 80_000,
      ))
  );
}

export function makePacks(): Record<string, PackData> {
  const packs: Record<string, PackData> = {};

  // 处理礼包
  for (const [packId, goods] of Object.entries(cashShopGoodsTable)) {
    // 忽略隐藏的组合包
    if (cashShopHideInGameTable[packId]?.hideInGame === true && !delistedPackIds.has(packId)) {
      continue;
    }
    if (excludedPackIds.has(packId)) {
      continue;
    }
    // 忽略限时寻访组合包（单独处理）
    if (isSeasonalGachaPack(goods)) {
      continue;
    }
    // 忽略源石组合包（单独处理）
    if (goods.cashShopId === 'originium_recharge') {
      continue;
    }
    // 忽略协议通行证（单独处理）
    if (goods.cashShopId === 'BP') {
      continue;
    }
    // 忽略 Fest_pack 类型的组合包
    if (goods.cashShopId === 'Fest_pack') {
      continue;
    }

    // 常规礼包
    const reward = rewardTable[goods.rewardId]!;
    const packData: PackData = {
      packId,
      displayName: getLocalizedValue(goods.goodsName),
      category: delistedPackIds.has(packId) ? DELISTED_PACK_CATEGORY : goods.cashShopId,
      price: goods.priceCNY,
      imageUrl: `https://data.akedata.wiki/public/images/assets/beyond/dynamicassets/gameplay/ui/sprites/shop/shopgroupbag/${goods.iconId}.png`,
      backgroundImageUrl: (() => {
        const bg = giftpackCashShopGoodsDataTable[packId]?.bg;
        return bg
          ? `https://data.akedata.wiki/public/images/assets/beyond/dynamicassets/gameplay/ui/sprites/shop/shopgroupbag/${bg}.png`
          : undefined;
      })(),
      contents: reward.itemBundles.map((bundle: ItemBundle) => {
        const item = itemTable[bundle.id]!;
        return {
          itemId: bundle.id,
          itemName: getTranslation(item.name, 'CN'),
          quantity: bundle.count,
        };
      }),
    };

    packs[packId] = packData;
  }

  // 添加限时寻访组合包
  packs['seasonal_giftpack'] = {
    packId: 'seasonal_giftpack',
    displayName: {
      'zh-CN': '限时寻访组合包',
      'en-US': 'Gacha HH Bundle',
    },
    category: 'Seasonal_Rec_pack',
    price: 98,
    imageUrl:
      'https://data.akedata.wiki/public/images/assets/beyond/dynamicassets/gameplay/ui/sprites/shop/shopgroupbag/seasonal_giftpack_lt_01_smallicon.png',
    backgroundImageUrl:
      'https://data.akedata.wiki/public/images/assets/beyond/dynamicassets/gameplay/ui/sprites/shop/shopgroupbag/seasonal_giftpack_lt_01_smallbg.png',
    contents: [
      {
        itemId: 'ticketgacha_special_single_lt_1_0_1',
        itemName: getTranslation(itemTable['ticketgacha_special_single_lt_1_0_1']!.name, 'CN'),
        quantity: 10,
      },
      {
        itemId: 'item_gold',
        itemName: getTranslation(itemTable['item_gold']!.name, 'CN'),
        quantity: 80_000,
      },
    ],
  };

  // 添加源石礼包（非首充）
  for (const [index, { price, originumCount }] of nonFirstRechargeOriginiumPackData.entries()) {
    const packId = `non_first_recharge_originium_${index}_${price}`;
    packs[packId] = {
      packId,
      displayName: {
        'zh-CN': `${price}元非首充源石`,
        'en-US': `${price} Originium (Non-Bonus)`,
      },
      category: 'non_first_originium_recharge',
      price,
      imageUrl: `https://cos.yituliu.cn/endfield/screenshot-images/packs/${price}元源石.webp`,
      contents: [
        {
          itemId: 'item_originium_recharge',
          itemName: getTranslation(itemTable['item_originium_recharge']!.name, 'CN'),
          quantity: originumCount,
        },
      ],
    };
  }

  // 添加源石礼包（首充）
  for (const [index, { price, originumCount }] of firstRechargeOriginiumPackData.entries()) {
    const packId = `first_originium_recharge_${index}_${price}`;
    packs[packId] = {
      packId,
      displayName: {
        'zh-CN': `${price}元首充源石`,
        'en-US': `${price} Originium (First Bonus)`,
      },
      category: 'first_originium_recharge',
      price,
      imageUrl: `https://cos.yituliu.cn/endfield/screenshot-images/packs/${price}元源石.webp`,
      contents: [
        {
          itemId: 'item_originium_recharge',
          itemName: getTranslation(itemTable['item_originium_recharge']!.name, 'CN'),
          quantity: originumCount,
        },
      ],
    };
  }

  // 添加协议通行证
  const latestSeason = Object.values(battlePassSeasonTable).at(-1)!;
  const bpLevelGroup = battlePassLevelTable[latestSeason.levelGroupId]!;
  const bpOverrideGroup = battlePassOverrideLevelTable[latestSeason.ovrLvRewardGroupId]!;
  const allLevels = Object.values(bpLevelGroup.levelInfos).slice(0, -1); // 去掉最后一个通行证等级（循环奖励）
  const overrideLevels = Object.values(bpOverrideGroup.levelInfos);
  /** 奖励的 key，用于在 `bpPassLevelTable` 中查找 `rewardId` */
  const rewardKeyMap: Record<string, 'freeRewardId' | 'originiumRewardId' | 'payRewardId'> = {
    bp_track_free: 'freeRewardId',
    bp_track_originium: 'originiumRewardId',
    bp_track_pay: 'payRewardId',
  };
  const priceMap: Record<string, number> = {
    bp_track_free: 0,
    bp_track_originium: 29 * (648 / 350), // 价格为源石折算
    bp_track_pay: cashShopGoodsTable['bp_pay_track']!.priceCNY, // 68 元
  };
  const descriptionMap: Record<string, LocalizedText> = {
    bp_track_originium: {
      'zh-CN': '价格为源石折算',
      'en-US': 'Price is based on Originium conversion',
    },
  };
  const imageUrlMap: Record<string, string> = {
    bp_track_free: 'https://cos.yituliu.cn/endfield/screenshot-images/packs/基础配给.webp',
    bp_track_originium: 'https://cos.yituliu.cn/endfield/screenshot-images/packs/源石配给.webp',
    bp_track_pay: 'https://cos.yituliu.cn/endfield/screenshot-images/packs/协议定制.webp',
  };

  // 添加 3 个协议通行证
  for (const track of Object.values(battlePassTrackTable)) {
    const rewardKey = rewardKeyMap[track.trackId]!;

    const levelMap = new Map<
      string,
      { freeRewardId: string; originiumRewardId: string; payRewardId: string }
    >();
    for (const level of allLevels) {
      levelMap.set(String(level.level), level);
    }
    for (const ovLevel of overrideLevels) {
      levelMap.set(String(ovLevel.level), ovLevel);
    }

    // 协议定制有单独的奖励，需要单独处理
    const payTrackContents: PackContent[] = [];
    if (track.trackId === 'bp_track_pay') {
      const payTrackGoods = cashShopGoodsTable['bp_pay_track']!;
      const payTrackReward = rewardTable[payTrackGoods.rewardId]!;
      payTrackContents.push(
        ...payTrackReward.itemBundles.map((bundle) => ({
          itemId: bundle.id,
          itemName: getTranslation(itemTable[bundle.id]!.name, 'CN'),
          quantity: bundle.count,
        })),
      );
    }

    // 然后处理等级奖励
    const levelContents: PackContent[] = [...levelMap.values()].flatMap((level) => {
      const reward = rewardTable[level[rewardKey]]!;
      return reward.itemBundles.map((bundle) => ({
        itemId: bundle.id,
        itemName: getTranslation(itemTable[bundle.id]!.name, 'CN'),
        quantity: bundle.count,
      }));
    });

    // 把协议定制奖励和等级奖励合并，协议定制奖励放在前面
    const contents = [...payTrackContents, ...levelContents];

    packs[track.trackId] = {
      packId: track.trackId,
      displayName: getLocalizedValue(track.name),
      category: 'BP',
      description: descriptionMap[track.trackId],
      price: priceMap[track.trackId]!,
      imageUrl: imageUrlMap[track.trackId] ?? '',
      contents,
    };
  }

  // 月卡额外每日奖励（30天）
  const monthlyCardPack = packs['payshop_giftpack_monthlycard'];
  if (monthlyCardPack) {
    monthlyCardPack.contents.push(
      {
        itemId: 'item_diamond',
        itemName: getTranslation(itemTable['item_diamond']!.name, 'CN'),
        quantity: 30 * 200,
      },
      {
        itemId: 'ap_supply_lt_n',
        itemName: getTranslation(itemTable['ap_supply_lt_n']!.name, 'CN'),
        quantity: 30 * 1,
      },
      {
        itemId: 'item_bp_double_reward',
        itemName: getTranslation(itemTable['item_bp_double_reward']!.name, 'CN'),
        quantity: 30 * 4,
      },
    );
  }

  const itemIdByName = new Map(
    Object.entries(itemTable).map(([itemId, item]) => [getTranslation(item.name, 'CN'), itemId]),
  );
  const autoPacksByName = new Map(
    Object.values(packs).map((pack) => [normalizePackName(pack.displayName['zh-CN']), pack]),
  );
  const manualPacks = readManualPacks();
  const actualManualPackCount = manualPacks.filter(
    (manualPack) => manualPack.name !== '示例礼包',
  ).length;
  const unmatchedManualPackNames: string[] = [];
  const manualPackDifferenceMessages: string[] = [];

  for (const [index, manualPack] of manualPacks.entries()) {
    if (manualPack.name === '示例礼包') {
      continue;
    }

    const autoPack = autoPacksByName.get(normalizePackName(manualPack.name));
    if (autoPack) {
      const differences: string[] = [];
      if (manualPack.price !== autoPack.price) {
        differences.push(`价格：手动 ${manualPack.price}，自动 ${autoPack.price}`);
      }

      const autoItems = Object.fromEntries(
        autoPack.contents.map((content) => [
          normalizePackName(content.itemName ?? content.itemId),
          content.quantity,
        ]),
      );
      const manualItems = Object.fromEntries(
        Object.entries(manualPack.items).map(([itemName, quantity]) => [
          normalizePackName(itemName),
          quantity,
        ]),
      );
      const sortItems = (items: Record<string, number>) =>
        Object.fromEntries(
          Object.entries(items).toSorted(([nameA], [nameB]) => nameA.localeCompare(nameB)),
        );
      if (JSON.stringify(sortItems(manualItems)) !== JSON.stringify(sortItems(autoItems))) {
        differences.push('内容不一致');
      }

      if (differences.length > 0) {
        manualPackDifferenceMessages.push(`${manualPack.name}：${differences.join('；')}`);
      }
      continue;
    }

    const packId = `manual_pack_${index + 1}`;
    packs[packId] = makeManualPack(manualPack, index, itemIdByName);
    unmatchedManualPackNames.push(manualPack.name);
  }

  console.log(
    `✓ 自动礼包匹配手动礼包 ${actualManualPackCount - unmatchedManualPackNames.length} 条`,
  );
  console.log(`✓ 未匹配手动礼包 ${unmatchedManualPackNames.length} 条`);
  if (unmatchedManualPackNames.length > 0) {
    console.log(`  ${unmatchedManualPackNames.join('、')}`);
  }
  if (manualPackDifferenceMessages.length > 0) {
    console.log('⚠ 已匹配礼包存在手动/自动数据差异：');
    for (const message of manualPackDifferenceMessages) console.log(`  ${message}`);
  }

  return Object.fromEntries(
    Object.entries(packs).toSorted(([idA], [idB]) => idA.localeCompare(idB)),
  ); // 按 packId 字典序排序，保证 diff 最小
}

export function makePackShops(packs: Record<string, PackData>): Record<string, PackShopData> {
  const packShops: Record<string, PackShopData> = {};

  for (const [shopId, shop] of Object.entries(cashShopTable)) {
    if (shopId === 'originium_recharge') {
      // 拆分为首充/非首充两个商店
      packShops['first_originium_recharge'] = {
        shopId: 'first_originium_recharge',
        displayName: { 'zh-CN': '首充源石', 'en-US': 'First Recharge Originium' },
        goodsIds: Object.values(packs)
          .filter((pack) => pack.category === 'first_originium_recharge')
          .map((pack) => pack.packId),
      };
      packShops['non_first_originium_recharge'] = {
        shopId: 'non_first_originium_recharge',
        displayName: { 'zh-CN': '非首充源石', 'en-US': 'Non-First Recharge Originium' },
        goodsIds: Object.values(packs)
          .filter((pack) => pack.category === 'non_first_originium_recharge')
          .map((pack) => pack.packId),
      };
    } else {
      packShops[shopId] = {
        shopId,
        displayName: getLocalizedValue(shop.shopName),
        goodsIds: Object.values(packs)
          .filter((pack) => pack.category === shopId)
          .map((pack) => pack.packId),
      };
    }
  }

  packShops[DELISTED_PACK_CATEGORY] = {
    shopId: DELISTED_PACK_CATEGORY,
    displayName: delistedPackDisplayName,
    goodsIds: Object.values(packs)
      .filter((pack) => pack.category === DELISTED_PACK_CATEGORY)
      .map((pack) => pack.packId),
  };

  packShops[MANUAL_PACK_CATEGORY] = {
    shopId: MANUAL_PACK_CATEGORY,
    displayName: manualPackDisplayName,
    goodsIds: Object.values(packs)
      .filter((pack) => pack.category === MANUAL_PACK_CATEGORY)
      .map((pack) => pack.packId),
  };

  return Object.fromEntries(
    Object.entries(packShops)
      .toSorted(([idA], [idB]) => idA.localeCompare(idB))
      .filter(([, shop]) => shop.goodsIds.length > 0),
  );
}

export function makePackGroups(): Record<string, PackGroupData> {
  const packGroups: Record<string, PackGroupData> = {};

  for (const [groupId, group] of Object.entries(cashShopGroupTable)) {
    let shopIds: string[];
    if (groupId === 'shop_pay_originium_recharge') {
      // 源石交易所需要特殊处理，包含首充和非首充两个商店
      shopIds = ['first_originium_recharge', 'non_first_originium_recharge'];
    } else {
      shopIds = group.cashShopIds;
    }
    packGroups[groupId] = {
      groupId,
      displayName: getLocalizedValue(group.shopGroupName),
      shopIds,
    };
  }

  packGroups[DELISTED_PACK_CATEGORY] = {
    groupId: DELISTED_PACK_CATEGORY,
    displayName: delistedPackDisplayName,
    shopIds: [DELISTED_PACK_CATEGORY],
  };

  packGroups[MANUAL_PACK_CATEGORY] = {
    groupId: MANUAL_PACK_CATEGORY,
    displayName: manualPackDisplayName,
    shopIds: [MANUAL_PACK_CATEGORY],
  };

  return Object.fromEntries(
    Object.entries(packGroups).filter(([, group]) => group.shopIds.length > 0),
  );
}
