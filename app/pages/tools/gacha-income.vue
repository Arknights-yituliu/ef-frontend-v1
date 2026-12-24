<script setup lang="ts">
import { gachaItemMap } from '@/custom/core/gachaItem';

const { t, locale } = useI18n();
usePageSeo({
  title: () => t('menu.gachaIncome') + ' - ' + t('layout.siteName'),
  description: () => t('gachaIncome.intro'),
});

const resources = [
  {
    key: 'jade',
    type: 'currency:2',
    icon: 'mdi-diamond-stone',
    color: 'teal',
    pulls: gachaItemMap.item_diamond!.pulls,
  },
  {
    key: 'stone',
    type: 'currency:1',
    icon: 'mdi-hexagon-multiple',
    color: 'amber-darken-2',
    pulls: gachaItemMap.item_originium_recharge!.pulls,
  },
  { key: 'quota', type: 'currency:3', icon: 'mdi-ticket-outline', color: 'blue', pulls: 0 },
];
type Entry = {
  seqId: string;
  time: number;
  amount: number;
  source: string;
  key: string;
};
const entries = shallowRef<Entry[]>([]);
const loading = ref(false);
const error = ref('');
const account = ref('');
const days = ref(30);
const resource = ref('');
const direction = ref(0);
const page = ref(1);
const pageSize = 20;
const current = entries;
const now = ref(Date.now());
const day = 86_400_000;
const offset = 8 * 3_600_000;
const recent = computed(() => {
  const start = Math.floor((now.value + offset) / day) * day - offset - (days.value - 1) * day;
  return current.value.filter((row) => row.time >= start && row.time <= now.value);
});
const totals = computed(() =>
  resources.map((item) => {
    let income = 0,
      spent = 0;
    for (const row of recent.value) {
      if (row.key !== item.key) continue;
      if (row.amount > 0) income += row.amount;
      else spent -= row.amount;
    }
    return { ...item, income, spent };
  }),
);
const filtered = computed(() =>
  recent.value.filter(
    (row) =>
      (!resource.value || resource.value === row.key) &&
      (!direction.value || direction.value * row.amount > 0),
  ),
);
watch(filtered, () => {
  page.value = 1;
});
function formatTime(time: number) {
  return new Date(time + offset).toISOString().slice(0, 19).replace('T', ' ');
}
const number = (n: number) => n.toLocaleString(locale.value, { maximumFractionDigits: 2 });
const { isLoggedIn, uid, openLoginDialog, listEfAccounts, fetchIncome } = useUserCenter();
const roles = ref<{ title: string; value: string }[]>([]);
let generation = 0;
onBeforeUnmount(() => {
  generation++;
});
watch(
  [uid, isLoggedIn],
  () => {
    generation++;
    entries.value = [];
    account.value = '';
    roles.value = [];
    error.value = '';
    loading.value = false;
    if (import.meta.client && isLoggedIn.value) void sync('list');
  },
  { immediate: true },
);
async function sync(action: 'list' | 'read') {
  if (!isLoggedIn.value) {
    openLoginDialog();
    return;
  }
  const id = ++generation;
  loading.value = true;
  error.value = '';
  try {
    if (action === 'list') {
      const accounts = await listEfAccounts();
      if (id !== generation) return;
      roles.value = accounts
        .filter((r) => r.serverId === '1')
        .map((r) => ({
          title: [r.nickName, r.roleId].filter(Boolean).join(' · '),
          value: r.roleId,
          importedAt: Date.parse(r.updateTime) || Date.parse(r.createTime ?? '') || 0,
        }))
        .toSorted((a, b) => b.importedAt - a.importedAt);
      if (!roles.value.some((r) => r.value === account.value)) {
        account.value = roles.value[0]?.value ?? '';
        entries.value = [];
      }
      if (!account.value) {
        error.value = 'unbound';
        return;
      }
    }
    const rows = await fetchIncome(account.value, '1');
    if (id !== generation) return;
    entries.value = rows.map((row) => ({
      ...row,
      time: Number(row.time),
      amount: Number(row.amount),
    }));
    now.value = Date.now();
    if (rows.length === 0 && !error.value) error.value = 'noCloud';
  } catch {
    if (id === generation) {
      error.value = 'failed';
    }
  } finally {
    if (id === generation) loading.value = false;
  }
}
</script>
<template>
  <v-container class="ledger py-6">
    <h1 class="text-h5 font-weight-bold">{{ t('menu.gachaIncome') }}</h1>
    <p class="text-medium-emphasis mt-1 mb-5">{{ t('gachaIncome.intro') }}</p>
    <v-card class="pa-5" rounded="lg" variant="outlined">
      <p class="mb-3">{{ t('gachaIncome.guide') }}</p>
      <div class="controls">
        <v-btn
          :disabled="loading"
          prepend-icon="mdi-cloud-download-outline"
          variant="tonal"
          @click="sync('list')"
          >{{ t('gachaIncome.read') }}</v-btn
        >
        <v-select
          v-if="roles.length > 0"
          density="compact"
          :disabled="loading"
          hide-details
          :items="roles"
          :label="t('gachaIncome.efRole')"
          :model-value="account"
          variant="outlined"
          @update:model-value="
            account = $event;
            entries = [];

            sync('read');
          "
        />
      </div>
      <v-btn class="mt-3" prepend-icon="mdi-chart-bar" to="/tools/gacha-analysis" variant="text">{{
        t('menu.gachaAnalysis')
      }}</v-btn>
      <v-alert v-if="error" class="mt-4" type="warning" variant="tonal">{{
        t('gachaIncome.' + error)
      }}</v-alert>
    </v-card>
    <template v-if="entries.length > 0">
      <div class="controls my-5">
        <v-btn-toggle v-model="days" color="primary" density="compact" mandatory variant="outlined">
          <v-btn v-for="n in [7, 30, 90]" :key="n" :value="n">{{
            t('gachaIncome.days', { n })
          }}</v-btn>
        </v-btn-toggle>
      </div>
      <p v-if="current[0]" class="text-caption mb-3">
        {{ t('gachaIncome.latest') }} · {{ formatTime(current[0].time) }} UTC+8
      </p>
      <div class="summary">
        <v-card
          v-for="item in totals"
          :key="item.key"
          border
          class="pa-4"
          rounded="lg"
          variant="flat"
        >
          <v-icon :color="item.color" :icon="item.icon" /> {{ t('gachaIncome.' + item.key) }} ·
          {{ t('gachaIncome.income') }}
          <div class="my-3">
            <strong class="text-h4 font-weight-bold">{{ number(item.income) }}</strong>
            <v-chip v-if="item.pulls" class="ml-2" :color="item.color" size="small">{{
              t('gachaIncome.pulls', { n: number(item.income * item.pulls) })
            }}</v-chip>
          </div>
          <div class="d-flex justify-space-between text-body-2">
            <span>{{ t('gachaIncome.spent') }} {{ number(item.spent) }}</span
            ><span>{{ t('gachaIncome.net') }} {{ number(item.income - item.spent) }}</span>
          </div>
        </v-card>
      </div>
      <p class="text-caption text-medium-emphasis mt-2">{{ t('gachaIncome.note') }}</p>
      <div class="controls my-4">
        <h2 class="text-h6 mr-auto">{{ t('gachaIncome.records') }} · {{ filtered.length }}</h2>
        <v-select
          v-model="resource"
          :aria-label="t('gachaIncome.resource')"
          density="compact"
          hide-details
          :items="[
            { title: t('gachaIncome.all'), value: '' },
            ...resources.map((r) => ({ title: t('gachaIncome.' + r.key), value: r.key })),
          ]"
          variant="outlined"
        />
        <v-btn-toggle
          v-model="direction"
          color="primary"
          density="compact"
          mandatory
          variant="outlined"
        >
          <v-btn
            v-for="(label, i) in ['both', 'income', 'spent']"
            :key="label"
            :value="[0, 1, -1][i]"
            >{{ t('gachaIncome.' + label) }}</v-btn
          >
        </v-btn-toggle>
      </div>
      <v-table v-if="filtered.length > 0" class="rounded-lg">
        <thead>
          <tr>
            <th v-for="label in ['time', 'resource', 'source', 'amount']" :key="label">
              {{ t('gachaIncome.' + label) }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, i) in filtered.slice((page - 1) * pageSize, page * pageSize)" :key="i">
            <td>{{ formatTime(row.time) }}</td>
            <td>{{ t('gachaIncome.' + row.key) }}</td>
            <td>{{ row.source }}</td>
            <td class="font-weight-bold" :class="row.amount > 0 ? 'text-success' : 'text-error'">
              {{ row.amount > 0 ? '+' : '' }}{{ number(row.amount) }}
            </td>
          </tr>
        </tbody>
      </v-table>
      <p v-else class="text-center py-8">{{ t('gachaIncome.none') }}</p>
      <v-pagination
        v-if="filtered.length > pageSize"
        v-model="page"
        class="mt-4"
        :length="Math.ceil(filtered.length / pageSize)"
        :total-visible="5"
      />
    </template>
  </v-container>
</template>
<style scoped>
.ledger {
  max-width: 1100px;
  font-variant-numeric: tabular-nums;
}
.controls {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
}
.guide {
  flex: 1 1 420px;
  overflow-wrap: anywhere;
}
.controls .v-select {
  flex: 1 1 180px;
  max-width: 360px;
  min-width: 0;
}
.summary {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr));
  gap: 12px;
}
td:last-child,
th:last-child {
  text-align: right !important;
}
td,
th {
  white-space: nowrap;
}
@media (max-width: 600px) {
  .controls .v-btn {
    padding-inline: 9px;
    min-width: 0;
    font-size: 12px;
  }
  .controls .v-select {
    flex-basis: 100%;
    max-width: none;
  }
}
</style>
