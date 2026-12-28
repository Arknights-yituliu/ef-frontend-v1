<script setup lang="ts">
import { getGachaWalletIconUrl } from '#shared/utils/gacha-calculator';
import { useIncomeProgress } from '@/app/composables/useUserCenter';
import { gachaItemMap } from '@/custom/core/gachaItem';

const { t, locale } = useI18n();
usePageSeo({
  title: () => t('menu.gachaIncome') + ' - ' + t('layout.siteName'),
  description: () => t('gachaIncome.intro'),
});

const resources = [
  {
    key: 'jade',
    image: getGachaWalletIconUrl('diamond'),
    icon: 'mdi-diamond-stone',
    pulls: gachaItemMap.item_diamond!.pulls,
  },
  {
    key: 'stone',
    image: getGachaWalletIconUrl('originiumRecharge'),
    icon: 'mdi-hexagon-multiple',
    pulls: gachaItemMap.item_originium_recharge!.pulls,
  },
  {
    key: 'quota',
    image:
      'https://data.akedata.wiki/public/images/assets/beyond/dynamicassets/gameplay/ui/sprites/walleticon/item_gachabyproducts_weapongold.png',
    icon: 'mdi-ticket-outline',
    pulls: 0,
  },
];
const resourceIcons = Object.fromEntries(resources.map(({ key, image }) => [key, image]));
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
const { notice, status, unavailable, role: pendingRole } = useIncomeProgress(account);
watch(status, (next, previous) => {
  if (previous === 'running' && next === 'done') void sync('read');
});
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
        account.value =
          roles.value.find((r) => r.value === pendingRole.value)?.value ??
          roles.value[0]?.value ??
          '';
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
  <div class="ledger">
    <section class="panel">
      <header class="banner controls">
        <div class="heading">
          <h1>{{ t('menu.gachaIncome') }}</h1>
          <p>{{ t('gachaIncome.intro') }}</p>
        </div>
        <v-btn
          append-icon="mdi-arrow-top-right"
          class="analysis-link"
          prepend-icon="mdi-chart-bar"
          to="/tools/gacha-analysis"
          variant="outlined"
          >{{ t('menu.gachaAnalysis') }}</v-btn
        >
      </header>
      <div v-if="isLoggedIn" class="controls account-bar">
        <v-select
          v-if="roles.length > 0"
          density="compact"
          :disabled="loading"
          hide-details
          :items="roles"
          :label="t('gachaIncome.efRole')"
          :model-value="account"
          prepend-inner-icon="mdi-account-circle-outline"
          variant="outlined"
          @update:model-value="
            account = $event;
            entries = [];
            sync('read');
          "
        />
        <span v-if="current[0]" class="caption"
          ><v-icon icon="mdi-clock-outline" size="16" /> {{ t('gachaIncome.latest') }} ·
          {{ formatTime(current[0].time) }} UTC+8</span
        >
        <v-btn
          class="read"
          :loading="loading"
          prepend-icon="mdi-refresh"
          variant="flat"
          @click="sync('list')"
          >{{ t('gachaIncome.read') }}</v-btn
        >
      </div>
      <v-alert
        v-if="notice"
        class="ma-4"
        role="status"
        :type="
          unavailable || status === 'failed' ? 'warning' : status === 'done' ? 'success' : 'info'
        "
        variant="tonal"
      >
        {{ notice }}
      </v-alert>
      <v-alert
        v-if="error && !(error === 'noCloud' && status === 'running' && !unavailable)"
        class="ma-4"
        type="warning"
        variant="tonal"
        >{{ t('gachaIncome.' + error) }}</v-alert
      >
      <v-progress-linear v-if="loading" color="#e5b924" indeterminate />
      <div v-if="entries.length === 0 && !loading" class="welcome">
        <div aria-hidden="true" class="tokens">
          <div v-for="item in resources" :key="item.key" class="token" :class="item.key">
            <v-img alt="" height="64" :src="item.image" width="64">
              <template #error><v-icon :icon="item.icon" size="38" /></template>
            </v-img>
          </div>
        </div>
        <h2>{{ t(isLoggedIn ? 'gachaIncome.import' : 'gachaIncome.signInTitle') }}</h2>
        <p>{{ t('gachaIncome.guide') }}</p>
        <v-btn
          v-if="!isLoggedIn"
          class="read"
          prepend-icon="mdi-account-outline"
          variant="flat"
          @click="openLoginDialog"
          >{{ t('gachaIncome.signIn') }}</v-btn
        >
        <v-btn
          v-else
          append-icon="mdi-arrow-right"
          class="read"
          to="/tools/gacha-analysis"
          variant="flat"
          >{{ t('gachaIncome.import') }}</v-btn
        >
      </div>
    </section>
    <template v-if="entries.length > 0">
      <div class="controls section-heading">
        <h2>{{ t('gachaIncome.overview') }}</h2>
        <v-btn-toggle v-model="days" class="segments" density="compact" mandatory variant="text">
          <v-btn v-for="n in [7, 30, 90]" :key="n" :value="n">{{
            t('gachaIncome.days', { n })
          }}</v-btn>
        </v-btn-toggle>
      </div>
      <div class="summary">
        <article v-for="item in totals" :key="item.key" class="panel resource" :class="item.key">
          <div class="resource-head">
            <v-img alt="" class="flex-grow-0" height="38" :src="item.image" width="38">
              <template #error><v-icon :icon="item.icon" size="28" /></template>
            </v-img>
            <h3>{{ t('gachaIncome.' + item.key) }}</h3>
          </div>
          <div class="earnings">
            <span>{{ t('gachaIncome.income') }}</span>
            <strong>{{ number(item.income) }}</strong>
            <span v-if="item.pulls" class="estimate">{{
              t('gachaIncome.pulls', { n: number(item.income * item.pulls) })
            }}</span>
          </div>
          <dl>
            <div>
              <dt>{{ t('gachaIncome.spent') }}</dt>
              <dd>{{ number(item.spent) }}</dd>
            </div>
            <div>
              <dt>{{ t('gachaIncome.net') }}</dt>
              <dd :class="{ gain: item.income > item.spent, loss: item.income < item.spent }">
                {{ item.income > item.spent ? '+' : '' }}{{ number(item.income - item.spent) }}
              </dd>
            </div>
          </dl>
        </article>
      </div>
      <p class="caption note">
        <v-icon icon="mdi-information-outline" size="16" />{{ t('gachaIncome.note') }}
      </p>
      <section class="panel records">
        <div class="controls filters">
          <h2>
            {{ t('gachaIncome.records') }} <span class="count">{{ number(filtered.length) }}</span>
          </h2>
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
            class="segments"
            density="compact"
            mandatory
            variant="text"
          >
            <v-btn
              v-for="(label, i) in ['both', 'income', 'spent']"
              :key="label"
              :value="[0, 1, -1][i]"
              >{{ t('gachaIncome.' + label) }}</v-btn
            >
          </v-btn-toggle>
        </div>
        <table v-if="filtered.length > 0">
          <thead>
            <tr>
              <th
                v-for="label in ['time', 'resource', 'source', 'amount']"
                :key="label"
                scope="col"
              >
                {{ t('gachaIncome.' + label) }}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="row in filtered.slice((page - 1) * pageSize, page * pageSize)"
              :key="row.key + ':' + row.seqId"
            >
              <td class="timestamp">{{ formatTime(row.time) }}</td>
              <td class="currency">
                <span>
                  <img alt="" height="22" :src="resourceIcons[row.key]" width="22" />
                  {{ t('gachaIncome.' + row.key) }}
                </span>
              </td>
              <td class="source">{{ row.source }}</td>
              <td class="amount" :class="row.amount > 0 ? 'gain' : 'loss'">
                {{ row.amount > 0 ? '+' : '' }}{{ number(row.amount) }}
              </td>
            </tr>
          </tbody>
        </table>
        <p v-else class="text-center py-8">{{ t('gachaIncome.none') }}</p>
        <v-pagination
          v-if="filtered.length > pageSize"
          v-model="page"
          class="py-3"
          density="comfortable"
          :length="Math.ceil(filtered.length / pageSize)"
          :total-visible="5"
        />
      </section>
    </template>
  </div>
</template>
<style scoped>
.ledger {
  container-type: inline-size;
  --line: var(--theme-decorative-overlay-strong);
  --muted: var(--theme-text-secondary);
  --surface: rgb(var(--v-theme-surface));
  --yellow: #f6f32c;
  max-width: 1220px;
  margin: auto;
  padding: clamp(14px, 2.5vw, 36px);
  color: var(--theme-text-primary);
  font-size: 14px;
  font-variant-numeric: tabular-nums;
}
.panel {
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 10px;
  overflow: hidden;
  box-shadow: 0 3px 12px #00000007;
}
.controls,
h1,
h2,
.resource-head,
.earnings,
.currency span {
  display: flex;
  align-items: center;
  gap: 12px;
}
.controls,
.earnings {
  flex-wrap: wrap;
}
.heading,
h2 {
  margin-right: auto;
}
.banner {
  padding: 24px 26px;
  color: white;
  background:
    linear-gradient(105deg, #202226 15%, #303236ed 72%, #25272bb3),
    repeating-linear-gradient(-60deg, #636568 0 2px, transparent 2px 8px), #26282c;
}
h1 {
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
.banner p {
  font-size: 13px;
  color: #ced0d5;
  margin: 6px 0 0 24px;
}
.ledger .v-btn {
  letter-spacing: normal;
  text-transform: none;
  font-weight: 600;
  border-radius: 7px;
}
.analysis-link {
  border-color: #ffffff55;
}
.account-bar,
.filters {
  padding: 16px 22px;
}
.controls .v-select {
  min-width: 0;
  flex: 1 1 180px;
  max-width: 320px;
}
.read {
  background: var(--yellow);
  color: #222;
  padding-inline: 22px;
}
.account-bar .read {
  margin-left: auto;
}
.caption,
.timestamp,
dt,
.earnings span {
  color: var(--muted);
  font-size: 13px;
}
.welcome {
  padding: clamp(40px, 7vw, 90px) 20px;
  text-align: center;
  background: radial-gradient(
    ellipse at 50% 20%,
    var(--theme-decorative-overlay-light),
    transparent 60%
  );
}
.tokens {
  display: flex;
  justify-content: center;
  gap: 8px;
  margin-bottom: 32px;
}
.token {
  display: grid;
  place-items: center;
  width: 78px;
  aspect-ratio: 1;
  border: 1px solid color-mix(in srgb, var(--tone) 32%, transparent);
  border-radius: 16px;
  background: color-mix(in srgb, var(--tone) 12%, var(--surface));
  box-shadow: 0 6px 14px #0001;
}
.token:first-child {
  transform: rotate(-10deg);
}
.token:nth-child(2) {
  transform: translateY(-10px);
}
.token:last-child {
  transform: rotate(10deg);
}
.welcome h2 {
  justify-content: center;
  font-size: 21px;
}
.welcome p {
  max-width: 440px;
  margin: 10px auto 24px;
  line-height: 1.9;
  color: var(--muted);
}
.welcome .read {
  height: 42px;
}
h2 {
  font-size: 18px;
  gap: 9px;
}
.section-heading {
  margin: 24px 0 12px;
}
.section-heading h2::before,
.filters h2::before {
  content: '';
  height: 18px;
  width: 4px;
  transform: skew(-12deg);
  background: #e5b924;
}
.ledger .segments {
  height: 38px;
  border-radius: 9px;
  padding: 3px;
  background: var(--theme-decorative-overlay-medium);
}
.segments .v-btn {
  font-size: 13px;
  color: var(--muted);
  padding-inline: 14px;
}
.segments .v-btn--active {
  color: var(--theme-text-primary);
  background: var(--surface);
  box-shadow: 0 1px 4px var(--theme-glass-shadow);
}
.segments :deep(.v-btn--active .v-btn__overlay) {
  opacity: 0;
}
.summary {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}
.jade {
  --tone: #ed6666;
}
.stone {
  --tone: #e6a232;
}
.quota {
  --tone: #618eea;
}
.resource {
  padding: 16px 20px;
  background:
    linear-gradient(135deg, color-mix(in srgb, var(--tone) 10%, transparent), transparent 65%),
    var(--surface);
}
h3 {
  font-size: 16px;
}
.resource-head {
  gap: 8px;
}
.earnings {
  gap: 8px;
  margin: 10px 0 14px;
  align-items: baseline;
}
.earnings strong {
  font-size: clamp(24px, 2.3vw, 32px);
  line-height: 1.25;
  overflow-wrap: anywhere;
}
.earnings .estimate,
.count {
  font-size: 12px;
  padding: 2px 7px;
  border-radius: 5px;
  color: var(--theme-text-primary);
  background: color-mix(in srgb, var(--tone) 16%, transparent);
}
dl {
  display: flex;
  gap: 10px;
  border-top: 1px solid var(--line);
  padding-top: 12px;
}
dl div {
  flex: 1;
}
dl div + div {
  border-left: 1px solid var(--line);
  padding-left: 16px;
}
dd,
.amount {
  font-weight: 700;
  font-size: 16px;
}
.gain {
  color: color-mix(in srgb, #08a579 78%, var(--theme-text-primary));
}
.loss {
  color: color-mix(in srgb, #eb5050 80%, var(--theme-text-primary));
}
.note {
  display: flex;
  gap: 6px;
  align-items: baseline;
  margin: 12px 0 22px;
  line-height: 1.65;
}
.count {
  background: var(--theme-decorative-overlay);
  color: var(--muted);
}
.filters .v-select {
  max-width: 190px;
}
table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
}
th,
td {
  padding: 12px 22px;
}
th {
  font-size: 13px;
  color: var(--muted);
  background: var(--theme-decorative-overlay-light);
}
tbody tr {
  border-top: 1px solid var(--line);
}
tbody tr:hover {
  background: var(--theme-decorative-overlay-light);
}
th:last-child,
.amount {
  text-align: right;
}
.currency span {
  gap: 8px;
  white-space: nowrap;
}
.source {
  overflow-wrap: anywhere;
}
@container (max-width:800px) {
  .summary {
    grid-template-columns: 1fr;
    gap: 10px;
  }
  .resource {
    display: grid;
    grid-template-columns: 1fr 1fr;
    align-items: center;
    gap: 4px 16px;
    padding: 12px 16px;
  }
  .resource-head,
  .earnings {
    grid-column: 1;
  }
  .earnings {
    margin: 0;
  }
  dl {
    grid-column: 2;
    grid-row: 1/3;
    border: 0;
    padding: 0;
  }
  .account-bar .caption {
    order: 1;
    width: 100%;
  }
  .filters h2 {
    flex-basis: 100%;
  }
  .filters .v-select {
    max-width: none;
  }
  th,
  td {
    padding: 12px;
  }
}
@container (max-width:600px) {
  .banner,
  .filters,
  .account-bar {
    padding: 16px;
  }
  .banner p {
    margin-left: 0;
  }
  .banner h1 {
    font-size: 20px;
  }
  .controls .v-select {
    max-width: none;
    flex-basis: 100%;
  }
  .account-bar .read {
    width: 100%;
  }
  .ledger .segments {
    width: 100%;
  }
  .segments .v-btn {
    flex: 1;
    min-width: 0;
    padding-inline: 4px;
    font-size: 12px;
  }
  .resource {
    grid-template-columns: 1fr auto;
  }
  .earnings {
    justify-content: flex-end;
    grid-column: 2;
    gap: 4px;
    flex-direction: column;
    align-items: flex-end;
  }
  .earnings span:first-child {
    font-size: 11px;
  }
  .earnings strong {
    font-size: 21px;
  }
  dl {
    grid-column: 1/-1;
    grid-row: auto;
    border-top: 1px solid var(--line);
    padding-top: 8px;
    margin-top: 4px;
  }
  dl div {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    flex-wrap: wrap;
  }
  dd {
    font-size: 14px;
  }
  table,
  tbody {
    display: block;
  }
  thead {
    position: absolute;
    clip-path: inset(50%);
    width: 1px;
    height: 1px;
    overflow: hidden;
  }
  tbody tr {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 4px 8px;
    align-items: center;
    padding: 12px 16px;
  }
  td {
    padding: 0;
  }
  .timestamp {
    grid-area: 2/1;
    font-size: 12px;
  }
  .source {
    grid-area: 1/1;
    font-weight: 600;
  }
  .currency {
    grid-area: 2/2;
    justify-self: end;
    color: var(--muted);
    font-size: 12px;
  }
  .amount {
    grid-area: 1/2;
  }
}
</style>
