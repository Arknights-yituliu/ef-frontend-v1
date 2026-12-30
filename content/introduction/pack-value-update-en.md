---
title: Updating Pack Values
description: Generate pack data, handle special offers and discontinued packs, and verify all three efficiency scores.
---

# Updating Pack Values

For [Package Value](/material-profit/package-value), first identify what changed. New products, prices and rewards usually come from game tables. The page looks up item values and operator pulls by item ID, so new rewards may also need a valuation rule.

## Update a release

With dependencies installed, run these commands from the repository root.

```bash
yarn makedata
git diff --stat
git diff -- custom/core/packs.json custom/core/packShops.json custom/core/packGroups.json
```

1. Check the version in the log. By default, `scripts/fetchGameData.ts` reads `latest` from `https://data.akedata.wiki/manifest.json`, caches tables in `.cache/endfield-data/<version>/TableCfg/` and records the version in `current.json`.
2. Follow one product through the three files written by `scripts/makeAllData.ts`. For example, the Echoes of Protocol Collection Pack from version 1.7 has ID `giftpack_lt_concert_01` in `packs.json`, costs CNY 45 and contains five rewards. In `packShops.json`, check that `Seasonal_Rec_pack.goodsIds` includes that ID. In `packGroups.json`, check that `shop_pay_gift_pack.shopIds` includes that shop. Adding a pack to an existing shop can leave the group file unchanged.
3. Check names, icons and values for new items. Review the full diff because generation also writes items, shops, weapons, gacha pools and other data. Fix rules in the source files. Generation overwrites manual changes to the JSON outputs.

**If upstream corrects tables under the same version**, run `yarn fetch-data --force` followed by `yarn makedata` to refresh cached files. If the log reports a local directory, check `ENDFIELD_LOCAL_DATA_DIR` in the environment and `.env`. It points to the parent of `TableCfg` and skips all downloads, even with `--force`. Use `ENDFIELD_DATA_MANIFEST_URL` to select a different manifest.

## Maintain special offers

The generation rules live in `scripts/tasks/makePacks.ts`. For regular packs, the script reads `priceCNY` and `cashShopId` from `CashShopGoodsTable`, uses `rewardId` to find the reward's `itemBundles` in `RewardTable`, then looks up each item in `ItemTable`. If a record is missing, check all three tables for the same version.

| Change | What to check |
| --- | --- |
| Discontinued or returning pack | The script normally skips products with `hideInGame` set to true. To keep a regular pack still present in the source tables, add its ID to `delistedPackIds`. When it returns, remove the ID and check that the source no longer hides it. The script always skips IDs in `excludedPackIds`. |
| Limited headhunting bundle | `isSeasonalGachaPack` matches CNY 98 products in `Seasonal_Rec_pack` or `Fest_pack` whose Chinese name ends in “寻访组合包”. If the reward exists, it must include 80,000 T-Creds. One fixed `seasonal_giftpack` represents all matches. Check both the predicate and the fixed rewards when the offer changes. The script skips other `Fest_pack` products too. |
| Monthly Pass | `payshop_giftpack_monthlycard` adds 30 days of rewards to the initial purchase. Each day grants 200 Oroberyl, one Emergency Sanity Booster and four Sanity Usage Permits. Check for duplicate rewards if the upstream table starts including daily grants. |
| Protocol Pass | The script uses the last entry in `BattlePassSeasonTable`, drops the repeating final level from the base table, then applies overrides by level. The paid track also includes the `bp_pay_track` purchase rewards. The Originium track costs `29 × 648 ÷ 350` CNY. |
| Originium recharge | Update `firstRechargeOriginiumPackData` and `nonFirstRechargeOriginiumPackData` separately. If the regular CNY 648 offer changes, also review the pass price and the efficiency baselines below. |

`custom/core/packs.ts` exports the full `packs` list to Package Value. The [gacha calculator](/tools/gacha-calculator) uses `availablePacks`, which excludes `delisted_pack`. After delisting a product, verify that it remains visible on the value page and disappears from purchase options. If a pack is missing on just one device, clear the search field and select “Show hidden packages”.

## Check new items and efficiency scores

Expand a pack and check `contents[].itemId`. The `itemName` field is a hint for maintainers. The page reads names and icons from `custom/core/items.json`. In `shared/utils/gameData/item.ts`, missing value and pull mappings default to zero. The collection pack above contains only cosmetics, so all three scores are currently zero. If a new headhunting ticket also scores zero, check its exact reward ID in both maps below.

For paid packs, `shared/utils/gameData/pack.ts` computes **(pack total ÷ price) ÷ baseline per CNY × 100%**. A regular CNY 648 recharge gives 350 Originium. Skip the free track when checking this formula because its price is zero.

| Score | Pack total | Default baseline per CNY |
| --- | --- | --- |
| All Items | Sum unit values from `custom/core/itemValue.ts` times quantities. Sanity recovery values come from `apItems.json`. Direct Arsenal Tickets use the selected weapon baseline. | `350 × 40 ÷ 648` |
| Operator | Sum `pulls` from `custom/core/gachaItem.ts` times quantities. Each Originium converts to `75 ÷ 500` pulls. | `52.5 ÷ 648` pulls |
| Weapon | Add direct Arsenal Tickets and 25 tickets per Originium allocated to weapons. Each claim costs 1,980 tickets. | `8,750 ÷ 648` tickets |

## Verify before committing

Run `yarn dev` and open [Package Value](/material-profit/package-value), implemented in `app/pages/material-profit/package-value.vue`. The following examples use the current configuration. Cards round scores to whole percentages.

- Search for “Gacha HH Bundle”. Ten pulls for CNY 98 give an Operator score of `(10 ÷ 98) ÷ (52.5 ÷ 648) ≈ 126%`. T-Creds contribute only to All Items.
- Search for “Monthly Pass”. With “Originium for Operators”, 12 Originium and 6,000 Oroberyl give 13.8 pulls. Switch to “Originium for Weapons” and the Operator score uses 12 pulls while the Weapon score includes 300 tickets. Only the selected score counts the Originium toward pulls or tickets.
- Search for “Standard Arsenal Bundle” (`weapon_giftpack_03`). Its 2,000 tickets for CNY 128 give a default Weapon score of 116%. Select the same bundle as the weapon baseline and the score becomes 100%. This also changes All Items for packs that grant tickets directly.

Run `yarn lint:format` and review `git diff` again. Commit the relevant generated files and rule changes together. The GitHub Pages workflow builds the site with `yarn generate`. It does not run `yarn makedata`.
