<script setup lang="ts">
import type { Reward, RewardContent } from '#shared/types/gacha-calculator';
import type { EChartsOption } from 'echarts';
import {
  getGachaWalletIconUrl,
  getRewardPull,
  itemIdDict,
  normalizeVersionName,
} from '#shared/utils/gacha-calculator';
import { useNow } from '@vueuse/core';
import { activityReward } from '@/custom/core/gacha/activityReward';
import { dailyRewardDetails } from '@/custom/core/gacha/dailyReward';
import {
  authorityLevelUpReward,
  authorityLevelUpRewardTable,
  permanentRewardDetails,
} from '@/custom/core/gacha/permanentRewardV2';
import { versionTable } from '@/custom/core/gacha/versionTable';

const { t, locale } = useI18n();
const prefix = 'page.tools.activityRewards';
usePageSeo({
  title: () => `${t('menu.activityRewards')} - ${t('layout.siteName')}`,
  description: () => t(`${prefix}.description`),
});

const categories = [
  'event',
  'task',
  'map',
  'daily',
  'pass',
  'exchange',
  'newcomer',
  'level',
  'narrative',
  'manual',
  'factory',
  'archive',
  'salvage',
  'banner',
  'drill',
  'skland',
  'maintenance',
  'code',
  'other',
] as const;
const taskTypes: Record<string, string> = {
  主线任务: 'mainTask',
  支线任务: 'sideTask',
  重要任务: 'importantTask',
  次要任务: 'minorTask',
  功能任务: 'featureTask',
};

function categoryOf(reward: Reward): (typeof categories)[number] {
  if (taskTypes[reward.module]) return 'task';
  if (reward.module === '地区探索与建设') return 'map';
  if (reward.module === '日常') {
    if (reward.id.startsWith('bp_track_')) return 'pass';
    if (reward.id.endsWith('卡池商店兑换寻访凭证')) return 'exchange';
    return 'daily';
  }
  if (reward.module === '新手活动') return 'newcomer';
  if (reward.module === '权限等阶提升') return 'level';
  if (reward.module === '干员叙事') return 'narrative';
  if (reward.module.startsWith('行动手册')) return 'manual';
  if (reward.module === '简制手册') return 'factory';
  if (reward.name.zh.startsWith('档案采集')) return 'archive';
  if (reward.module.startsWith('蚀像寻遗')) return 'salvage';
  if (reward.id.endsWith('卡池签到')) return 'banner';
  if (reward.id.startsWith('作战演练·')) return 'drill';
  if (reward.id.startsWith('森空岛') || reward.module === '森空岛') return 'skland';
  if (reward.module === '活动') return 'event';
  if (reward.module === '维护' || reward.name.zh.startsWith('更新补偿')) return 'maintenance';
  if (reward.module === '兑换码') return 'code';
  return 'other';
}

// 权限等级按完整等级表统计，不使用计算器里用户选中的等级区间。
const levelReward = authorityLevelUpReward.value;
const rewards: Reward[] = [
  ...activityReward.value,
  ...dailyRewardDetails,
  ...permanentRewardDetails.map((reward) => ({ availability: 'permanent' as const, ...reward })),
  {
    ...levelReward,
    availability: 'permanent',
    content: {
      ...levelReward.content,
      diamond: authorityLevelUpRewardTable.reduce((sum, row) => sum + row.diamond, 0),
    },
  },
];

// 不读取或修改计算器的勾选状态。不同版本、同一版本内都可能有重名、同 ID 的奖励。
const entries = rewards.map((reward, index) => {
  const start = new Date(reward.start);
  const end = new Date(reward.end);
  const category = categoryOf(reward);
  const singleDay = category === 'skland' && +start === +end;
  const availability = reward.availability ?? 'timed';
  const hasDeadline = availability === 'timed' || availability === 'partial';
  const invalid = !Number.isFinite(+start) || (hasDeadline && !(start < end || singleDay));
  if (singleDay) {
    start.setHours(0, 0, 0, 0);
    end.setHours(24, 0, 0, 0);
  }
  return {
    index,
    reward,
    category,
    availability,
    hasDeadline,
    invalid,
    singleDay,
    version: normalizeVersionName(reward.version),
    start: +start,
    end: +end,
  };
});

const now = useNow({ interval: 1000 });
const minute = computed(() => Math.floor(now.value.getTime() / 60_000) * 60_000);
// 权限等级属于跨版本的基础资源，其他奖励只展示已上线版本。
const releasedVersions = computed(() =>
  versionTable
    .filter(({ start }) => start.getTime() <= minute.value)
    .map(({ version }) => normalizeVersionName(version)),
);
const versionOptions = computed(() => [
  ...releasedVersions.value.toReversed(),
  levelReward.version,
]);
const releasedEntries = computed(() =>
  entries.filter(({ version }) => versionOptions.value.includes(version)),
);
const resourceKeys = Object.keys(itemIdDict) as (keyof RewardContent)[];
const resources = computed(() =>
  resourceKeys
    .filter((key) => releasedEntries.value.some(({ reward }) => reward.content[key] > 0))
    .map((key) => ({
      key,
      name:
        key === 'ticketgachaLimitedSingle'
          ? t(`${prefix}.limited`)
          : getItemName(itemIdDict[key]!, locale.value),
      icon: getGachaWalletIconUrl(key),
    })),
);
const missingIcons = reactive(new Set<string>());

const selection = reactive({
  category: 'all',
  taskType: 'all',
  version: 'all',
  availability: 'all',
  status: 'all',
});
const search = ref('');
const filterGroups = computed(
  () =>
    [
      { key: 'category', options: ['all', ...categories] },
      { key: 'taskType', options: ['all', ...Object.values(taskTypes)] },
      { key: 'version', options: ['all', ...versionOptions.value] },
      { key: 'availability', options: ['all', 'timed', 'permanent', 'rotating', 'partial'] },
      { key: 'status', options: ['all', 'valid', 'expired'] },
    ] as const,
);

function reset() {
  for (const { key } of filterGroups.value) selection[key] = 'all';
  search.value = '';
}

function displayName(reward: Reward) {
  return getLocalizedText(reward.name, locale.value.split('-')[0]!) || reward.id;
}

function sourceLabel(entry: (typeof entries)[number]) {
  const { category, reward } = entry;
  const label = category === 'task' ? taskTypes[reward.module] : category;
  return [reward.regional, t(`${prefix}.${label}`)].filter(Boolean).join(' · ');
}

const priority = { ongoing: 0, upcoming: 1, permanent: 2, rotating: 3, expired: 4 };
function statusOf(entry: (typeof entries)[number]) {
  if (entry.start > minute.value) return 'upcoming';
  if (entry.availability === 'permanent' || entry.availability === 'rotating')
    return entry.availability;
  // 部分常驻奖励尚未拆分，暂按限时任务的截止时间判断整条奖励。
  return entry.end > minute.value ? 'ongoing' : 'expired';
}

const results = computed(() => {
  const query = search.value.trim().toLowerCase();
  return releasedEntries.value
    .filter((entry) => {
      const { category, version, availability, reward } = entry;
      return (
        (selection.category === 'all' || selection.category === category) &&
        (selection.category !== 'task' ||
          selection.taskType === 'all' ||
          selection.taskType === taskTypes[reward.module]) &&
        (selection.version === 'all' || selection.version === version) &&
        (selection.availability === 'all' || selection.availability === availability) &&
        (!query ||
          `${displayName(reward)} ${sourceLabel(entry)} ${reward.module}`
            .toLowerCase()
            .includes(query))
      );
    })
    .map((entry) => ({ ...entry, status: statusOf(entry) }))
    .filter(
      ({ status }) =>
        selection.status === 'all' ||
        (selection.status === 'expired' ? status === 'expired' : status !== 'expired'),
    )
    .toSorted((a, b) => {
      if (a.status !== b.status) return priority[a.status] - priority[b.status];
      if (a.status === 'ongoing') return a.end - b.end;
      if (a.status === 'upcoming') return a.start - b.start;
      if (!a.hasDeadline) return b.start - a.start;
      return b.end - a.end;
    });
});

function sumResources(rows: typeof entries) {
  const amounts: RewardContent = {
    originiumRecharge: 0,
    diamond: 0,
    ticketgachaStandardSingle: 0,
    ticketgachaSpecialSingle: 0,
    ticketgachaLimitedSingle: 0,
  };
  for (const { reward } of rows) {
    for (const key of resourceKeys) amounts[key] += reward.content[key];
  }
  return amounts;
}

function countPulls(amounts: RewardContent) {
  const pulls = getRewardPull(amounts);
  return pulls.ticketgachaSpecialSingle + pulls.ticketgachaLimitedSingle;
}

function formatPulls(value: number) {
  return value.toLocaleString(locale.value, { maximumFractionDigits: 2 });
}

const totals = computed(() => sumResources(results.value));
const limitedPulls = computed(() => formatPulls(countPulls(totals.value)));

const sourceColors = {
  daily: '#279e91',
  event: '#5289e0',
  map: '#e9ad48',
  task: '#9b7bdb',
  banner: '#ed796c',
  exchange: '#62bde0',
  pass: '#a1bf56',
  maintenance: '#d779aa',
  code: '#dc8744',
  other: '#8995a8',
};
type Source = keyof typeof sourceColors;
const sources = Object.keys(sourceColors) as Source[];

// 图表始终按版本统计，日志筛选只影响下方明细和合计。
const excludeLaunch = ref(false);
const availabilityTypes = ['permanent', 'rotating', 'partial', 'timed'] as const;
const availabilityColors = {
  permanent: '#279e91',
  rotating: '#5289e0',
  partial: '#9b7bdb',
  timed: '#e9ad48',
};
const trend = computed(() => {
  let cumulative = 0;
  return releasedVersions.value.slice(excludeLaunch.value ? 1 : 0).map((version) => {
    const rows = entries.filter((entry) => entry.version === version);
    const amounts = sumResources(rows);
    const byAvailability = { permanent: 0, rotating: 0, partial: 0, timed: 0 };
    const breakdown = new Map<Source, number>();
    for (const { category, reward, availability } of rows) {
      const amount = countPulls(reward.content);
      byAvailability[availability] += amount;
      const source = Object.hasOwn(sourceColors, category) ? (category as Source) : 'other';
      breakdown.set(source, (breakdown.get(source) ?? 0) + amount);
    }
    const pulls = countPulls(amounts);
    cumulative += pulls;
    const label = t(prefix + '.pulls', { count: formatPulls(pulls) });
    const details = resources.value
      .filter(({ key }) => key !== 'ticketgachaStandardSingle' && amounts[key] > 0)
      .map(({ key, name }) => name + '  ' + amounts[key].toLocaleString(locale.value));
    return {
      version,
      pulls,
      label,
      breakdown,
      cumulative,
      byAvailability,
      tooltip: [version + ' · ' + label, ...details].join('\n'),
    };
  });
});

const { theme } = useTheme();
const panels = [
  { key: 'trend', target: ref<HTMLDivElement>() },
  { key: 'cumulative', target: ref<HTMLDivElement>() },
  { key: 'sources', target: ref<HTMLDivElement>() },
  { key: 'share', target: ref<HTMLDivElement>() },
] as const;

const chartOptions = computed(() => {
  const data = trend.value;
  const dark = theme.value === 'dark';
  const ink = dark ? '#e5e5e5' : '#303030';
  const accent = dark ? '#37c5b5' : '#087e73';
  const tooltip = {
    trigger: 'axis',
    confine: true,
    renderMode: 'richText',
    backgroundColor: dark ? '#292b30' : '#fff',
    textStyle: { color: ink },
  } as const;
  const axes: EChartsOption = {
    grid: { left: 4, right: 4, top: 36, bottom: 8, containLabel: true },
    xAxis: {
      type: 'category',
      data: data.map(({ version }) => version),
      axisTick: { show: false },
      axisLabel: {
        interval: 0,
        color: ink,
        margin: 14,
        lineHeight: 17,
        formatter: (name: string) =>
          name.length > 7 ? name.slice(0, 5) + '\n' + name.slice(5) : name,
      },
    },
    yAxis: {
      type: 'value',
      min: 0,
      axisLabel: { color: ink },
      splitLine: { lineStyle: { color: ink, opacity: 0.14, type: 'dashed' } },
    },
  };
  function lineOptions(running: boolean): EChartsOption {
    const color = running ? (dark ? '#8ab6ff' : '#366bc1') : accent;
    return {
      ...axes,
      tooltip: {
        ...tooltip,
        axisPointer: { type: 'line', snap: true, lineStyle: { color, type: 'dashed' } },
        formatter: (params) => {
          const point = Array.isArray(params) ? params[0] : params;
          const row = point && data[point.dataIndex];
          if (!row) return '';
          if (!running) return row.tooltip;
          return (
            row.version +
            '  +' +
            row.label +
            '\n' +
            t(prefix + '.pulls', { count: formatPulls(row.cumulative) })
          );
        },
      },
      series: [
        {
          type: 'line',
          data: data.map((row) => (running ? row.cumulative : row.pulls)),
          symbol: 'circle',
          symbolSize: 9,
          itemStyle: { color },
          lineStyle: { width: 3 },
          areaStyle: { opacity: 0.08, color },
          label: {
            show: true,
            position: 'top',
            color: ink,
            fontWeight: 'bold',
            formatter: ({ value }) => t(prefix + '.pulls', { count: formatPulls(Number(value)) }),
          },
        },
      ],
    };
  }

  const barAxes: EChartsOption = {
    ...axes,
    grid: { left: 4, right: 4, top: 56, bottom: 8, containLabel: true },
    legend: {
      type: 'scroll',
      top: 10,
      itemWidth: 14,
      itemHeight: 10,
      textStyle: { color: ink },
      pageTextStyle: { color: ink },
    },
  };
  const bars: EChartsOption = {
    ...barAxes,
    tooltip: {
      ...tooltip,
      axisPointer: { type: 'shadow' },
      formatter: (params) => {
        const items = Array.isArray(params) ? params : [params];
        const total = items.reduce((sum, item) => sum + Number(item.value), 0);
        const title = items[0]?.name + ' · ' + t(`${prefix}.pulls`, { count: formatPulls(total) });
        return [
          title,
          ...items
            .filter((item) => Number(item.value) > 0)
            .map(
              (item) =>
                item.marker + ' ' + item.seriesName + '  ' + formatPulls(Number(item.value)),
            ),
        ].join('\n');
      },
    },
    series: sources.map((source) => ({
      id: source,
      name: t(`${prefix}.${source}`),
      type: 'bar' as const,
      stack: 'pulls',
      barMaxWidth: 52,
      itemStyle: { color: sourceColors[source] },
      emphasis: { focus: 'series' as const },
      data: data.map(({ breakdown }) => breakdown.get(source) ?? 0),
    })),
  };
  const share: EChartsOption = {
    ...barAxes,
    legend: {
      selectedMode: false,
      top: 10,
      itemWidth: 14,
      itemHeight: 10,
      textStyle: { color: ink },
    },
    yAxis: {
      type: 'value',
      min: 0,
      max: 100,
      interval: 25,
      axisLabel: { color: ink, formatter: '{value}%' },
      splitLine: { lineStyle: { color: ink, opacity: 0.14, type: 'dashed' } },
    },
    tooltip: {
      ...tooltip,
      axisPointer: { type: 'shadow' },
      formatter: (params) => {
        const items = Array.isArray(params) ? params : [params];
        const row = items[0] && data[items[0].dataIndex];
        if (!row) return '';
        return [
          row.version + ' · ' + row.label,
          ...items.map((item) => {
            const key = item.seriesId as keyof typeof availabilityColors;
            const amount = t(prefix + '.pulls', { count: formatPulls(row.byAvailability[key]) });
            return (
              item.marker +
              ' ' +
              item.seriesName +
              '  ' +
              amount +
              '  ' +
              formatPulls(Number(item.value)) +
              '%'
            );
          }),
        ].join('\n');
      },
    },
    series: availabilityTypes.map((key) => ({
      type: 'bar' as const,
      stack: 'share',
      id: key,
      name: t(prefix + '.' + key),
      itemStyle: { color: availabilityColors[key] },
      barMaxWidth: 52,
      emphasis: { focus: 'series' as const },
      data: data.map((row) => (row.pulls ? (row.byAvailability[key] / row.pulls) * 100 : 0)),
      label: {
        show: true,
        position: 'inside' as const,
        color: '#121820',
        fontWeight: 'bold' as const,
        formatter: ({ value }: { value: unknown }) =>
          Number(value) >= 12 ? Math.round(Number(value)) + '%' : '',
      },
    })),
  };
  return { trend: lineOptions(false), cumulative: lineOptions(true), sources: bars, share };
});

for (const { key, target } of panels) {
  watch(
    target,
    async (element, _, onCleanup) => {
      if (!element) return;
      const echarts = await import('echarts');
      if (target.value !== element || !element.isConnected) return;
      const chart = echarts.init(element);
      const observer = new ResizeObserver(() => chart.resize());
      observer.observe(element);
      const stop = watch(
        () => chartOptions.value[key],
        (options) => chart.setOption(options),
        { immediate: true, flush: 'post' },
      );
      onCleanup(() => {
        stop();
        observer.disconnect();
        chart.dispose();
      });
    },
    { flush: 'post' },
  );
}
</script>

<template>
  <div class="overview">
    <header class="banner">
      <div>
        <h1>{{ t('menu.activityRewards') }}</h1>
        <p>{{ t(prefix + '.chartScope') }}</p>
      </div>
      <div class="chart-actions">
        <v-switch
          v-model="excludeLaunch"
          color="#f6f32c"
          density="compact"
          hide-details
          inset
          :label="t(prefix + '.excludeLaunch')"
          theme="dark"
        />
        <NuxtLink to="/tools/gacha-calculator">
          {{ t('menu.gachaCalculator') }} <v-icon icon="mdi-arrow-top-right" size="16" />
        </NuxtLink>
      </div>
    </header>
    <template v-if="trend.length > 0">
      <section v-for="panel in panels" :key="panel.key" class="panel trend">
        <header class="section-heading">
          <h2 :id="'chart-' + panel.key">
            {{
              t(
                prefix +
                  '.' +
                  (panel.key === 'cumulative' && excludeLaunch ? 'cumulativeFiltered' : panel.key),
              )
            }}
          </h2>
          <p>{{ t(prefix + '.' + panel.key + 'Hint', { version: trend[0]?.version }) }}</p>
        </header>
        <div class="chart-scroll">
          <div
            :ref="(el) => (panel.target.value = (el as HTMLDivElement | null) ?? undefined)"
            :aria-description="
              panel.key === 'trend' ? trend.map((point) => point.tooltip).join(' · ') : undefined
            "
            :aria-labelledby="'chart-' + panel.key"
            class="chart"
            :class="panel.key === 'sources' || panel.key === 'share' ? 'sources' : ''"
            role="img"
            :style="{ minWidth: trend.length * 100 + 40 + 'px' }"
          />
        </div>
      </section>
    </template>
    <section class="panel">
      <header class="section-heading">
        <div class="title-row">
          <h2>{{ t(prefix + '.log') }}</h2>
          <span aria-live="polite" class="count">{{
            t(prefix + '.count', { count: results.length })
          }}</span>
        </div>
        <p>{{ t(prefix + '.logHint') }}</p>
      </header>
      <div class="summary">
        <div class="pull-total" :title="t(`${prefix}.pullDetails`)">
          <span>{{ t(`${prefix}.pullTotal`) }}</span>
          <strong>{{ t(`${prefix}.pulls`, { count: limitedPulls }) }}</strong>
        </div>
        <div class="totals">
          <div v-for="item in resources" :key="item.key" class="total">
            <img
              v-if="!missingIcons.has(item.key)"
              alt=""
              :src="item.icon"
              @error="missingIcons.add(item.key)"
            />
            <div>
              <span>{{ item.name }}</span>
              <strong>{{ totals[item.key].toLocaleString(locale) }}</strong>
            </div>
          </div>
        </div>
      </div>

      <div class="filters">
        <div
          v-for="group in filterGroups"
          v-show="group.key !== 'taskType' || selection.category === 'task'"
          :key="group.key"
          :aria-label="t(`${prefix}.${group.key}`)"
          class="filter"
          :class="group.key"
          role="group"
        >
          <span class="label">{{ t(`${prefix}.${group.key}`) }}</span>
          <div class="choices">
            <button
              v-for="option in group.options"
              :key="option"
              :aria-pressed="selection[group.key] === option"
              type="button"
              @click="selection[group.key] = option"
            >
              {{ group.key === 'version' && option !== 'all' ? option : t(`${prefix}.${option}`) }}
            </button>
          </div>
          <select
            v-if="group.key === 'category' || group.key === 'version'"
            v-model="selection[group.key]"
            :aria-label="t(`${prefix}.${group.key}`)"
          >
            <option v-for="option in group.options" :key="option" :value="option">
              {{ group.key === 'version' && option !== 'all' ? option : t(`${prefix}.${option}`) }}
            </option>
          </select>
        </div>
        <div class="actions">
          <label class="search">
            <v-icon icon="mdi-magnify" size="19" />
            <input
              v-model="search"
              :aria-label="t(`${prefix}.search`)"
              :placeholder="t(`${prefix}.search`)"
              type="search"
            />
          </label>
          <button class="reset" type="button" @click="reset">
            <v-icon icon="mdi-refresh" size="18" />{{ t(`${prefix}.reset`) }}
          </button>
        </div>
      </div>
      <div class="toolbar">
        <span
          ><v-icon icon="mdi-information-outline" size="16" />
          {{ t(`${prefix}.timing`) }}
        </span>
      </div>

      <table v-if="results.length > 0" :aria-label="t(`${prefix}.log`)">
        <thead>
          <tr>
            <th
              v-for="col in ['name', 'version', 'period', 'rewards', 'status']"
              :key="col"
              scope="col"
            >
              {{ t(`${prefix}.${col}`) }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="entry in results" :key="entry.index">
            <th class="event-name" scope="row">
              {{ displayName(entry.reward) }}
              <small>{{ sourceLabel(entry) }} · {{ t(`${prefix}.${entry.availability}`) }}</small>
            </th>
            <td class="release">{{ entry.reward.version }}</td>
            <td class="period">
              <span v-if="entry.invalid" class="invalid">{{ t(`${prefix}.invalid`) }}</span>
              <template v-else-if="entry.singleDay">{{ dateFormat(entry.start) }}</template>
              <template v-else>
                <span>{{ dateFormat(entry.start, 'yyyy/MM/dd HH:mm') }}</span>
                <span v-if="entry.hasDeadline">
                  – {{ dateFormat(entry.end, 'yyyy/MM/dd HH:mm') }}</span
                >
                <small v-if="entry.reward.retainedReward">{{
                  t(`${prefix}.${entry.reward.retainedReward}`)
                }}</small>
                <small v-else-if="entry.availability === 'rotating'">{{
                  t(`${prefix}.rotationNote`)
                }}</small>
              </template>
            </td>
            <td class="items">
              <small v-if="entry.availability === 'partial'">{{ t(`${prefix}.fullAmount`) }}</small>
              <template v-for="item in resources" :key="item.key">
                <div v-if="entry.reward.content[item.key] > 0">
                  <img
                    v-if="!missingIcons.has(item.key)"
                    alt=""
                    :src="item.icon"
                    @error="missingIcons.add(item.key)"
                  />
                  {{ item.name }}
                  <b>× {{ entry.reward.content[item.key].toLocaleString(locale) }}</b>
                </div>
              </template>
            </td>
            <td class="state">
              <span :class="entry.status">{{ t(`${prefix}.${entry.status}`) }}</span>
            </td>
          </tr>
        </tbody>
      </table>
      <div v-else class="empty">
        <v-icon icon="mdi-filter-off-outline" size="36" />
        <p>{{ t(`${prefix}.empty`) }}</p>
        <button type="button" @click="reset">{{ t(`${prefix}.reset`) }}</button>
      </div>
    </section>
  </div>
</template>

<style scoped>
.overview {
  container-type: inline-size;
  --surface: rgb(var(--v-theme-surface));
  --muted: var(--theme-text-secondary);
  --line: var(--theme-decorative-overlay-strong);
  --yellow: #f6f32c;
  --inset: clamp(14px, 2vw, 24px);
  max-width: 1320px;
  margin: auto;
  padding: clamp(16px, 2.5vw, 36px);
  color: var(--theme-text-primary);
  font-size: 14px;
  font-variant-numeric: tabular-nums;
}
.panel,
.banner {
  border-radius: 10px;
  overflow: hidden;
}
.panel {
  background: var(--surface);
  border: 1px solid var(--line);
  margin-top: 18px;
}
.banner,
.banner a,
h1,
h2,
.title-row {
  display: flex;
  align-items: center;
}
.banner {
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  padding: 20px var(--inset);
  color: #fff;
  background:
    linear-gradient(105deg, #202226 15%, #303236ed 72%, #25272bb3),
    repeating-linear-gradient(-60deg, #636568 0 2px, transparent 2px 8px), #26282c;
}
.chart-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 22px;
}
.chart-actions :deep(.v-label) {
  font-size: 14px;
  opacity: 1;
}
.banner a {
  color: var(--yellow);
  gap: 4px;
  text-decoration: none;
}
.banner a:hover {
  text-decoration: underline;
}
h1 {
  gap: 12px;
  font-size: 22px;
  line-height: 1.4;
}
h1::before {
  content: '';
  width: 12px;
  height: 19px;
  transform: skew(-18deg);
  border-inline: 5px solid var(--yellow);
}
.banner p,
.section-heading p {
  font-size: 13px;
  line-height: 1.6;
  margin-top: 5px;
}
.banner p {
  color: #ced0d5;
}
.section-heading {
  padding: 18px var(--inset) 12px;
}
.section-heading p {
  color: var(--muted);
}
h2 {
  font-size: 18px;
  gap: 9px;
  line-height: 1.4;
}
h2::before {
  content: '';
  height: 18px;
  width: 4px;
  transform: skew(-12deg);
  background: #e5b924;
}
.title-row {
  gap: 10px;
}
.count {
  font-size: 12px;
  color: var(--muted);
  background: var(--theme-decorative-overlay);
  border-radius: 5px;
  padding: 2px 8px;
}
.trend {
  padding: 0 var(--inset) 12px;
}
.trend .section-heading {
  padding-inline: 0;
}
.chart-scroll {
  overflow-x: auto;
}
.chart {
  height: 270px;
}
.sources {
  height: 360px;
}
.summary {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  align-items: center;
  margin: 0 var(--inset);
  padding: 16px;
  gap: 14px;
  border-radius: 8px;
  background: var(--theme-decorative-overlay-light);
}
.summary span {
  color: var(--muted);
  font-size: 13px;
}
.pull-total strong {
  color: color-mix(in srgb, #119e91 78%, var(--theme-text-primary));
}
.totals {
  display: contents;
}
.total {
  display: flex;
  align-items: center;
  gap: 8px;
}
.total img {
  width: 38px;
  height: 38px;
}
.summary strong {
  display: block;
  font-size: 20px;
  line-height: 1.25;
}
.filters {
  display: grid;
  grid-template-columns: 1fr auto;
  padding: 16px var(--inset);
  gap: 10px;
}
.filter,
.choices,
.actions,
.search,
.reset,
.toolbar,
.toolbar > *,
.items div {
  display: flex;
  align-items: center;
}
.filter {
  gap: 18px;
  align-items: baseline;
}
.filter:not(.status) {
  grid-column: 1/-1;
}
.label {
  min-width: 4em;
  white-space: nowrap;
  color: var(--muted);
  font-weight: 500;
}
.choices {
  gap: 4px;
  flex-wrap: wrap;
}
.choices button,
.empty button {
  padding: 6px 12px;
  border-radius: 5px;
  transition: background 0.15s;
}
button:hover {
  background: var(--theme-decorative-overlay);
}
.choices [aria-pressed='true'],
.empty button {
  background: var(--yellow);
  color: #202124;
  font-weight: 700;
}
select {
  display: none;
}
.actions {
  gap: 12px;
}
.search {
  gap: 6px;
  border: 1px solid var(--theme-border);
  color: var(--muted);
  padding: 6px 10px;
  border-radius: 6px;
}
.search:focus-within {
  border-color: var(--theme-accent-color);
}
input {
  color: var(--theme-text-primary);
  outline: none;
  width: 190px;
}
.reset {
  gap: 4px;
  padding: 6px;
  border-radius: 4px;
}
.toolbar {
  padding: 0 var(--inset) 16px;
  color: var(--muted);
  font-size: 13px;
}
.toolbar span {
  gap: 6px;
}
table {
  width: 100%;
  border-spacing: 0;
  text-align: left;
}
thead {
  background: var(--theme-decorative-overlay-light);
  color: var(--muted);
  font-size: 13px;
}
td,
th {
  padding: 12px 14px;
}
tr > :first-child {
  padding-left: var(--inset);
}
tr > :last-child {
  padding-right: var(--inset);
  text-align: right;
}
tbody tr > * {
  border-top: 1px solid var(--line);
}
tbody tr:hover {
  background: var(--theme-decorative-overlay-light);
}
.event-name {
  font-size: 15px;
}
small {
  display: block;
  margin-top: 2px;
  font-size: 12px;
  font-weight: 400;
  color: var(--muted);
}
.release,
.period {
  color: var(--muted);
  font-size: 13px;
}
.period span,
.items div {
  white-space: nowrap;
}
.invalid {
  color: #c96c28;
}
.items div {
  gap: 5px;
  font-size: 13px;
}
.items img {
  width: 30px;
  height: 30px;
}
.items b {
  font-size: 14px;
}
.state span {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 9px;
  border-radius: 5px;
  background: color-mix(in srgb, currentColor 9%, transparent);
  color: var(--muted);
  font-size: 13px;
  white-space: nowrap;
}
.state span::before {
  content: '';
  width: 6px;
  height: 6px;
  background: currentColor;
  border-radius: 50%;
}
.state .ongoing {
  color: #00825f;
}
.state .upcoming {
  color: #ac6400;
}
.state .permanent,
.state .rotating {
  color: #3c68bd;
}
[data-theme='dark'] .ongoing {
  color: #56ddb2;
}
[data-theme='dark'] .upcoming {
  color: #ffbf5e;
}
[data-theme='dark'] .permanent,
[data-theme='dark'] .rotating {
  color: #94b7fc;
}
.empty {
  text-align: center;
  color: var(--muted);
  padding: 60px 12px;
}
.empty p {
  margin: 12px;
}

@container (max-width: 1000px) {
  .choices button {
    padding-inline: 7px;
  }
  .period span {
    display: block;
  }
  .period span + span {
    text-indent: -0.85em;
  }
  td,
  th {
    padding: 10px 8px;
  }
}
@container (max-width: 1050px) {
  .summary {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
@container (max-width: 580px) {
  .summary {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    padding: 12px;
    gap: 12px 6px;
  }
  .total img {
    width: 30px;
    height: 30px;
  }
  .summary strong {
    font-size: 17px;
  }
  .summary span {
    font-size: 12px;
  }
}
@media (max-width: 900px) {
  .filters {
    padding: 14px;
  }
  .filter {
    gap: 6px;
  }
  tr > :first-child {
    padding-left: 14px;
  }
  tr > :last-child {
    padding-right: 14px;
  }
}
@media (max-width: 760px) {
  .overview {
    padding: 6px;
  }
  h1 {
    font-size: 18px;
  }
  h2 {
    font-size: 16px;
  }
  .panel {
    margin-top: 12px;
  }
  .filters {
    grid-template-columns: 2fr 3fr;
    gap: 12px;
  }
  .filter:is(.category, .version) {
    grid-column: auto;
    flex-direction: column;
    min-width: 0;
  }
  .filter:is(.category, .version) .choices {
    display: none;
  }
  .taskType {
    grid-row: 2;
  }
  .availability {
    flex-direction: column;
  }
  .availability .choices {
    gap: 2px;
  }
  .availability button {
    padding-inline: 6px;
  }
  select {
    display: block;
    appearance: auto;
    width: 100%;
    padding: 6px;
    border: 1px solid var(--theme-border);
    border-radius: 4px;
    color: inherit;
  }
  .status,
  .actions {
    grid-column: 1/-1;
  }
  .search,
  input {
    flex: 1;
    min-width: 0;
  }
  .toolbar {
    font-size: 12px;
  }
  table,
  tbody {
    display: block;
  }
  thead {
    display: none;
  }
  tbody tr {
    display: grid;
    grid-template-columns: 1fr auto;
    align-items: start;
    padding: 14px;
    gap: 6px;
  }
  tbody tr + tr {
    border-top: 1px solid var(--line);
  }
  tbody tr > *,
  tr > :first-child,
  tr > :last-child {
    padding: 0;
    border: none;
  }
  .state {
    grid-column: 2;
    grid-row: 1;
  }
  .release,
  .period,
  .items {
    grid-column: 1/-1;
  }
  .period span {
    display: inline;
  }
  .items {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 4px 12px;
  }
}
</style>
