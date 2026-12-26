<script setup lang="ts">
import type { Reward, RewardContent, VersionTableItem } from '#shared/types/gacha-calculator';
import { dateFormat } from '#shared/utils/dateUtil';
import { getGachaWalletIconUrl } from '#shared/utils/gacha-calculator';
import { numberFloor } from '#shared/utils/numberUtil';
import { buildVersionReward } from '@/custom/core/gacha/versionReward';

const props = defineProps<{ version: VersionTableItem }>();
const today = dateFormat(new Date());
const resourceNames = {
  originiumRecharge: '衍质源石',
  diamond: '嵌晶玉',
  ticketgachaStandardSingle: '基础寻访',
  ticketgachaSpecialSingle: '特许寻访',
  ticketgachaLimitedSingle: '限时寻访',
} satisfies Record<keyof RewardContent, string>;
const resources = (Object.keys(resourceNames) as (keyof RewardContent)[]).map((key) => ({
  key,
  name: resourceNames[key],
  icon: getGachaWalletIconUrl(key),
}));

// 保持与单版本作图页相同的分组及展示顺序。
const groupModules = {
  日常: ['日常'],
  版本活动: ['版本活动', '常驻活动', '干员叙事'],
  地区探索: ['地区探索', '地区建设', '地区探索与建设'],
  任务: ['主线任务', '重要任务', '次要任务', '支线任务'],
  其他: [],
};
const poster = computed(() => {
  const { rewards, totals } = buildVersionReward(props.version);
  const groups = Object.entries(groupModules).map(([name, modules]) => ({
    name,
    modules,
    rows: [] as Reward[],
  }));
  for (const reward of rewards) {
    const group = groups.find(({ modules }) => modules.includes(reward.module)) ?? groups.at(-1)!;
    group.rows.push(reward);
  }
  for (const { name, rows } of groups) {
    rows.sort((a, b) => Number(b.module === name) - Number(a.module === name));
  }
  return { groups: groups.filter(({ rows }) => rows.length), totals };
});
</script>

<template>
  <article
    :aria-label="version.version"
    class="poster"
    :style="{
      '--kv': version.kvImage ? `url('${version.kvImage}')` : 'none',
      '--kv-position': version.kvPosition,
      '--accent': version.primaryColor,
      '--tint': version.colorOpacity,
    }"
  >
    <header>
      <h2>版本资源估算</h2>
      <h3>{{ version.version }}</h3>
      <p>更新日期：{{ today }}</p>
      <p>施工中，非版本完整资源，部分资源为保守估算，仅供参考</p>
    </header>
    <div class="rewards">
      <template v-for="group in poster.groups" :key="group.name">
        <h4>{{ group.name }}</h4>
        <div v-for="(reward, index) in group.rows" :key="index" class="reward">
          <span class="name">{{ reward.name.zh }}</span>
          <div class="amounts">
            <template v-for="item in resources" :key="item.key">
              <span v-if="reward.content[item.key] > 0">
                <img :alt="item.name" :src="item.icon" />
                × {{ numberFloor(reward.content[item.key], 0) }}
              </span>
            </template>
          </div>
        </div>
      </template>
    </div>
    <table>
      <thead>
        <tr>
          <th></th>
          <th v-for="item in resources" :key="item.key" scope="col">
            <img :alt="item.name" :src="item.icon" :title="item.name" />
          </th>
          <th scope="col">特许寻访</th>
          <th scope="col">特许寻访+专属寻访</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="total in poster.totals" :key="total.name">
          <th scope="row">{{ total.name }}</th>
          <td v-for="item in resources" :key="item.key">{{ numberFloor(total[item.key], 0) }}</td>
          <td>{{ numberFloor(total.totalPulls) }}抽</td>
          <td>{{ numberFloor(total.totalPulls! + total.ticketgachaLimitedSingle) }}抽</td>
        </tr>
      </tbody>
    </table>
    <div class="notes">
      <p>数据由攒抽计算器自动生成，非当前版本完整奖励数据，抽卡资源以实际发放为准。</p>
      <p>通行证循环等级获得的合成玉与保障配额交易未计入，可在攒抽计算器上根据个人情况自行调整。</p>
    </div>
    <footer>
      <div>
        <p>数据来源：终末地一图流·攒抽计算器</p>
        <p>https://ef.yituliu.cn/tools/gacha-calculator/</p>
      </div>
      <img
        alt="攒抽计算器二维码"
        src="https://cos.yituliu.cn/endfield/QR/httpsef.yituliu.cntoolsgacha-calculator.png"
      />
    </footer>
  </article>
</template>

<style scoped>
.poster {
  --panel: rgba(32, 32, 32, 0.85);
  font-size: max(11px, 2.4cqw);
  line-height: 1.4;
  color: #111;
  border-radius: 0.75cqw;
  overflow: hidden;
  background:
    linear-gradient(var(--accent) 32cqw, rgba(216, 216, 216, 0.8) 93cqw, transparent),
    url('/svg/map-bg.svg') center bottom / auto 148cqw no-repeat,
    white;
}

header::before {
  content: '';
  position: absolute;
  inset: 0 0 auto;
  height: 32cqw;
  z-index: -1;
  background: var(--kv) var(--kv-position, center top / 100% auto) no-repeat;
  mask-image: linear-gradient(black 20cqw, transparent);
}

header {
  position: relative;
  isolation: isolate;
  padding: 29cqw 3.7cqw 1.5cqw;
  text-align: right;
  font-size: max(10px, 2.2cqw);
  font-weight: 700;
  text-shadow: 0 0 1cqw white;
}

h2 {
  font-size: 5.55cqw;
  margin-right: -3.7cqw;
  padding-right: 3.7cqw;
  margin-left: auto;
  width: 46cqw;
  background: repeating-linear-gradient(45deg, #c0c0c033 0 0.55cqw, #40404033 0.55cqw 1.1cqw);
}

h3 {
  margin: 0 0 0.75cqw auto;
  width: max(38cqw, 146px);
  padding: 0.4cqw 1.85cqw;
  border-top: 0.55cqw solid;
  border-image: linear-gradient(to right, #ff00f0 33%, #fffa00 33% 66%, #00ffa2 66%) 1;
  background: #000;
  color: #fffa00;
  font-size: max(12px, 2.4cqw);
  text-shadow: none;
}

.rewards {
  columns: 2;
  column-gap: 1.45cqw;
  padding: 0 3.3cqw;
}

h4,
.reward {
  display: flex;
  align-items: center;
  min-height: 5.95cqw;
  padding: 0.5cqw 1cqw;
  background: var(--panel);
  border-radius: 0.75cqw;
  margin-bottom: 1.1cqw;
  break-inside: avoid;
}

h4 {
  border-left: 0.75cqw solid #fffa00;
  padding-left: 1.85cqw;
  color: #fffa00;
  font-size: max(13px, 3cqw);
  break-after: avoid;
}

.reward {
  color: #fff;
  gap: 0.5cqw;
}

.name {
  flex: 1;
  overflow-wrap: anywhere;
}

.amounts {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  max-width: 54%;
  justify-content: flex-end;
  gap: 0.45cqw;
  white-space: nowrap;
}

img {
  width: 4.4cqw;
  height: 4.4cqw;
  vertical-align: middle;
}

table,
.notes {
  width: 96%;
  margin: 1.8cqw auto;
}

table {
  border-spacing: 1px;
  text-align: center;
  font-size: max(10px, 2.2cqw);
  color: white;
}

th,
td {
  background: var(--panel);
  padding: 0.55cqw;
}

td {
  white-space: nowrap;
}

.notes {
  padding: 1cqw;
  font-size: max(10px, 1.9cqw);
  background: #ffffffa0;
}

footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-left: 3cqw;
  background: linear-gradient(to right, var(--accent), var(--tint));
  font-size: max(11px, 2.6cqw);
  font-weight: 600;
}

footer img {
  width: 13.33cqw;
  height: 13.33cqw;
}
</style>
