---
title: 礼包性价比更新指南
description: 从解包数据生成礼包，处理特殊商品和下架记录，并用现有礼包复核三项性价比。
---

# 礼包性价比更新指南

更新[礼包性价比](/material-profit/package-value)时，先看变动的是**商品内容**还是**折算规则**。新商品、价格和奖励通常随解包表更新。物品价值和寻访抽数由前端按物品 ID 计算，生成数据不会自动给新道具定价。

## 更新一个版本

在已安装依赖的仓库根目录运行以下命令。

```bash
yarn makedata
git diff --stat
git diff -- custom/core/packs.json custom/core/packShops.json custom/core/packGroups.json
```

1. 核对终端输出的数据版本。`scripts/fetchGameData.ts` 默认读取 `https://data.akedata.wiki/manifest.json` 的 `latest`，将表缓存在 `.cache/endfield-data/<版本>/TableCfg/`，并在 `current.json` 记录版本。
2. 按商品 ID 检查 `scripts/makeAllData.ts` 生成的三份文件。以 1.7 的「协议回音收藏包」为例，先在 `packs.json` 找到 `giftpack_lt_concert_01`，核对 45 元和 5 件奖励。再确认 `packShops.json` 的 `Seasonal_Rec_pack.goodsIds` 包含该 ID，且 `packGroups.json` 的 `shop_pay_gift_pack.shopIds` 包含该商店。沿用原分类时，分组文件可以没有变化。
3. 检查新增物品的名称、图标和估值。全量生成还会写入物品、商店、武器、卡池等数据，逐项核对差异。修正规则时改源文件，重新生成会覆盖手改的 JSON。

**版本没有变化时**，脚本会复用已下载的表。同版本上游补表后，先运行 `yarn fetch-data --force`，再运行 `yarn makedata`。若日志显示使用本地目录，检查环境变量和 `.env` 中的 `ENDFIELD_LOCAL_DATA_DIR`。它应指向 `TableCfg` 的父目录，设置后会跳过下载，包括强制下载。自定义版本清单由 `ENDFIELD_DATA_MANIFEST_URL` 指定。

## 哪些礼包要手动维护

生成规则集中在 `scripts/tasks/makePacks.ts`。普通商品从 `CashShopGoodsTable` 取 `priceCNY` 和 `cashShopId`，通过 `rewardId` 查 `RewardTable.itemBundles`，再按物品 ID 查 `ItemTable`。普通礼包生成时报缺失字段，先查同版本的商品、奖励和物品记录是否齐全。

| 变动 | 维护位置与检查方法 |
| --- | --- |
| 上架或下架 | `hideInGame` 为真时默认跳过。要保留仍在源表中的普通礼包历史，将商品 ID 加入 `delistedPackIds`，恢复销售时移除并确认上游已取消隐藏。`excludedPackIds` 中的商品始终排除。 |
| 限时寻访组合包 | `isSeasonalGachaPack` 匹配 98 元、属于 `Seasonal_Rec_pack` 或 `Fest_pack`、中文名以“寻访组合包”结尾的商品。奖励表有记录时还须含 80,000 折金票。匹配项统一用固定的 `seasonal_giftpack` 展示。规格变动要同时核对匹配条件和固定奖励。其余 `Fest_pack` 商品也会跳过。 |
| 月卡 | `payshop_giftpack_monthlycard` 在购买奖励之外追加 30 天奖励，每天 200 嵌晶玉、1 个应急理智加强剂和 4 张理智消耗许可。核对源表是否已含每日奖励，避免重复计算。 |
| 协议通行证 | 取 `BattlePassSeasonTable` 最后一项，去掉基础等级表末尾的循环奖励，再按等级应用覆盖表。协议定制还包含 `bp_pay_track` 购买奖励，源石配给按 `29 × 648 ÷ 350` 元折算。 |
| 源石充值 | 首充和非首充分别维护在 `firstRechargeOriginiumPackData` 和 `nonFirstRechargeOriginiumPackData`。若非首充 648 元档变化，还要同步检查通行证价格与下文的效率基准。 |

`custom/core/packs.ts` 向性价比页提供完整的 `packs`，向[攒抽计算器](/tools/gacha-calculator)提供过滤掉 `delisted_pack` 的 `availablePacks`。下架后检查两个页面，确认历史卡片仍可查、购买列表已移除。若只有本机看不到礼包，清空搜索框并点击“显示隐藏礼包”。

## 检查新物品和性价比

展开礼包卡片，按 `contents[].itemId` 核对。`itemName` 仅供阅读，页面名称和图标来自 `custom/core/items.json`。`shared/utils/gameData/item.ts` 对没有映射的价值或抽数返回 0。上面的收藏包只有装饰品，三项均为 0 属于当前估值结果。若新寻访券也显示 0，检查下面两张映射表中的 ID 是否与奖励完全一致。

`shared/utils/gameData/pack.ts` 按 **（礼包总量 ÷ 售价）÷ 基准每元所得 × 100%** 计算付费礼包的效率。非首充 648 元档含 350 源石。免费档售价为 0，不适合用此公式验算。

| 指标 | 总量来源 | 默认基准每元所得 |
| --- | --- | --- |
| 全物品 | `custom/core/itemValue.ts` 中的单价乘数量后求和，理智药价值来自 `apItems.json`。直接赠送的武库配额按所选基准折算。 | `350 × 40 ÷ 648` |
| 抽干员 | `custom/core/gachaItem.ts` 中的 `pulls` 乘数量后求和。每源石折合 `75 ÷ 500` 抽。 | `52.5 ÷ 648` 抽 |
| 抽武器 | 直接赠送的武库配额，加上用于抽武器的源石，每源石折合 25 配额。每次申领消耗 1,980 配额。 | `8,750 ÷ 648` 配额 |

## 提交前验算

运行 `yarn dev`，打开 `app/pages/material-profit/package-value.vue` 对应的[礼包性价比页面](/material-profit/package-value)。以下数值基于当前配置，卡片百分比取整。

- 搜索“限时寻访组合包”。98 元含 10 抽，“抽干员”应为 `(10 ÷ 98) ÷ (52.5 ÷ 648) ≈ 126%`。折金票只增加全物品价值。
- 搜索“月卡”。选择“源石抽干员”时，12 源石和 6,000 嵌晶玉合计 13.8 抽。切换到“源石抽武器”后，干员效率按 12 抽计算，武器效率计入 300 配额，源石只计入所选的一项抽取效率。
- 搜索“标准武库组合包”（`weapon_giftpack_03`）。128 元含 2,000 配额，默认“抽武器”为 116%。把武库配额基准切到“标准武库配额包”后应为 100%，含直接配额的礼包全物品价值也会随之变化。

运行 `yarn lint:format` 后再次检查 `git diff`。提交本次更新涉及的生成文件和规则改动。GitHub Pages 工作流只运行 `yarn generate` 构建静态站点，不会替你运行 `yarn makedata`。
