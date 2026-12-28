<!--{-->
<!--"i18nKey": "gachaAnalysis",-->
<!--"nameKey": "menu.gachaAnalysis",-->
<!--"routePath": "/tools/gacha-analysis",-->
<!--"vuetifyIcon": "mdi-chart-bar"-->
<!--},-->

<template>
  <div class="gacha-analysis-page">
    <v-alert
      v-if="incomeNotice"
      class="mb-3"
      role="status"
      :type="
        unavailable || incomeStatus === 'failed'
          ? 'warning'
          : incomeStatus === 'done'
            ? 'success'
            : 'info'
      "
      variant="tonal"
    >
      <div v-if="viewMode === 'analyze' && incomeRole">{{ t('gachaIncome.poolDone') }}</div>
      {{ incomeNotice }}
    </v-alert>
    <!-- 数据收集 -->
    <div v-if="viewMode === 'collect'" class="collect-form">
      <h1 class="analysis-toolbar-title mb-4">导入抽卡记录</h1>

      <div class="import-method-tabs">
        <button
          class="import-method-btn"
          :class="{ 'import-method-btn--active': importMethod === 'online' }"
          @click="importMethod = 'online'"
        >
          链接导入（同时同步资源流水）
        </button>
        <button
          class="import-method-btn"
          :class="{ 'import-method-btn--active': importMethod === 'local' }"
          @click="importMethod = 'local'"
        >
          本地文件
        </button>
      </div>

      <div v-show="importMethod === 'online'" class="form-group">
        <textarea
          v-model="inputCredential"
          class="gacha-textarea"
          :disabled="isSubmitting"
          placeholder="请将查询链接内所有内容粘贴进来"
          rows="4"
        />
        <p class="help-text">
          <a href="https://web-api.hypergryph.com/account/info/hg" target="_blank">
            点击此处获取查询链接（需登录鹰角通行证）
          </a>
        </p>
        <p class="help-text">
          <a href="https://user.hypergryph.com/" rel="noopener noreferrer" target="_blank">
            前往鹰角网络通行证登录
          </a>
        </p>
      </div>

      <div v-show="importMethod === 'local'" class="form-group file-upload-area">
        <label class="file-upload-label">上传 JSON 备份文件</label>
        <input
          accept=".json"
          class="file-upload-input"
          :disabled="isSubmitting"
          type="file"
          @change="onFileSelected"
        />
        <p v-if="selectedFileName" class="file-selected-text">已选中: {{ selectedFileName }}</p>
        <p class="file-upload-hint">支持从本工具导出的 .json 格式文件</p>
      </div>

      <p v-if="collectError" class="error-text">{{ collectError }}</p>

      <button
        class="submit-btn"
        :class="{
          'submit-btn--disabled': isSubmitting || (importMethod === 'local' && !selectedFile),
        }"
        :disabled="isSubmitting || (importMethod === 'local' && !selectedFile)"
        @click="handleMainAction"
      >
        {{ isSubmitting ? '分析中...' : '开始分析' }}
      </button>
      <span class="privacy-hint"> *抽卡数据仅用作数据分析，切勿泄露账号敏感信息 </span>
    </div>

    <!-- 分析页面 -->
    <div v-if="viewMode === 'analyze'" class="gacha-analysis">
      <!-- 顶部操作栏 -->
      <div class="analysis-toolbar">
        <h1 class="analysis-toolbar-title">抽卡分析</h1>

        <div aria-label="抽卡记录操作" class="analysis-toolbar-actions" role="group">
          <button class="update-btn" type="button" @click="goToUpdate">
            <v-icon aria-hidden="true" icon="mdi-refresh" size="17" />更新数据
          </button>
          <button class="export-btn" type="button" @click="exportDataToJson">
            <v-icon aria-hidden="true" icon="mdi-download-outline" size="17" />导出数据
          </button>
          <button class="clear-btn" type="button" @click="confirmClearCache">
            <v-icon aria-hidden="true" icon="mdi-trash-can-outline" size="17" />删除记录
          </button>
        </div>
      </div>

      <div class="gacha-overview mb-5">
        <div class="gacha-overview-left">
          <div class="user-card">
            <div class="user-avatar">
              <img
                v-if="playerAvatar"
                :key="playerAvatar"
                alt="用户头像"
                class="avatar-img"
                referrerpolicy="no-referrer"
                :src="playerAvatar"
                @error="failedAvatars.add(playerAvatar)"
              />
              <span v-else aria-hidden="true" class="avatar-img avatar-initial">{{
                Array.from(playerName)[0]
              }}</span>
            </div>

            <div class="user-info">
              <div>
                <h3 class="user-name">{{ playerName }}</h3>
                <p class="user-uid">UID: {{ displayUid }}</p>
              </div>
              <div class="user-stats-basic">
                <div class="stat-item">
                  <span class="stat-label">干员总抽数</span>
                  <span class="stat-value">{{ totalAllPulls }}</span>
                </div>
                <div class="stat-item">
                  <span class="stat-label">六星干员数</span>
                  <span class="stat-value">{{ totalSixStarCount }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="gacha-overview-right">
          <div>
            <h3 class="text-subtitle-2 mb-2">{{ '卡池抽数排行' }}</h3>
            <div class="d-flex flex-wrap">
              <v-chip
                v-for="[pool, item] in Object.entries(poolDistribution)
                  .sort(([, a], [, b]) => b.count - a.count)
                  .slice(0, 3)"
                :key="pool"
                class="pool-distribution-chip"
                :data-pool="item.type"
                label
                size="small"
                :style="{ '--chip-color': item.color }"
                variant="flat"
              >
                {{ pool }}: {{ item.count }} ({{ Math.round(item.ratio * 100) }}%)
              </v-chip>
            </div>
          </div>

          <div class="mt-4">
            <div class="freq-header">
              <h3 class="text-subtitle-2 mb-0">抽取频次</h3>
              <div aria-label="抽取频次" class="metric-switch" role="group">
                <button :aria-pressed="freqMode === 'all'" type="button" @click="freqMode = 'all'">
                  全部
                </button>
                <button
                  :aria-pressed="freqMode === 'sixStar'"
                  type="button"
                  @click="freqMode = 'sixStar'"
                >
                  六星
                </button>
              </div>
            </div>
            <div class="d-flex flex-wrap gap-2">
              <v-chip
                v-for="char in characterFrequency"
                :key="char.name"
                class="top-character-chip"
                label
                size="small"
                :style="{ '--chip-color': char.color }"
                variant="flat"
              >
                {{ char.name }} ×{{ char.count }}
              </v-chip>
              <span v-if="characterFrequency.length === 0" class="no-data-hint">{{
                freqMode === 'all' ? '暂无角色记录' : '暂无六星记录'
              }}</span>
            </div>
          </div>
        </div>

        <ul v-if="gachaTags.length > 0" aria-label="抽卡标签" class="gacha-tags">
          <li v-for="tag in gachaTags" :key="tag.id" class="gacha-tag" :data-tag="tag.id">
            <v-chip class="gacha-tag-name" label size="small" variant="flat">{{ tag.name }}</v-chip>
            <span class="gacha-tag-count">× {{ tag.times }}</span>
          </li>
        </ul>
      </div>

      <div class="gacha-dashboard">
        <div
          aria-label="选择卡池"
          class="pool-cards"
          :data-pool="selectedPool"
          role="group"
          :style="{ '--pool-index': Object.keys(poolSummary).indexOf(selectedPool) }"
        >
          <button
            v-for="(info, type) in poolSummary"
            :key="type"
            :aria-pressed="selectedPool === type"
            class="pool-card"
            type="button"
            @click="selectedPool = type"
          >
            <span class="pool-card-name">{{ DISPLAY_NAMES[type] }}</span>
            <span class="pool-card-core"
              ><strong>{{ info.total }}</strong> 抽</span
            >
            <span class="pool-stat">
              <span>{{ type === 'permanent' ? '六星' : 'UP / 六星' }}</span>
              <b
                ><template v-if="type !== 'permanent'">{{ info.upCount }} / </template
                >{{ info.totalCount }}</b
              >
            </span>
            <span class="pool-stat">
              <span>{{ type === 'limited' ? '毕业平均' : '六星平均' }}</span>
              <b>{{ info.average == null ? '—' : numberRound(info.average, 1) + ' 抽' }}</b>
            </span>
          </button>
          <span aria-hidden="true" class="pool-indicator"></span>
        </div>
        <div v-if="currentPoolGroup.length === 0" class="empty-state">
          <div class="empty-state-text">暂无{{ DISPLAY_NAMES[selectedPool] }}记录</div>
        </div>

        <!-- 卡池明细 -->
        <div v-for="group in paginatedPoolGroup" :key="group.poolId" class="pool-detail">
          <div v-if="group.portraits.length > 0" aria-hidden="true" class="pool-art">
            <img
              v-for="id in group.portraits"
              :key="id"
              alt=""
              decoding="async"
              loading="lazy"
              :src="getPortraitUrl(id)"
              :style="{ '--face-y': portraitFocus[id] }"
              @error="failedPortraits.add(id)"
            />
          </div>
          <h2 class="pool-group-title">
            <span class="pool-heading">{{ group.poolName }}</span>
            <span class="pool-total-pulls"
              >共计 <b>{{ group.total }}</b> 抽</span
            >
          </h2>

          <div class="custom-gacha-list">
            <div v-if="!group.records || group.records.length === 0" class="no-records">
              该卡池暂无记录
            </div>

            <div v-else>
              <div
                v-for="record in group.records"
                :key="`${group.poolId}-${record.seqId}`"
                class="custom-gacha-item mb-2"
                @click="toggleExpand(record.seqId)"
              >
                <!-- 头像区域 -->
                <div class="character-avatar">
                  <img
                    v-if="
                      record.charId && record.charId !== 'padded' && record.charId !== 'free_bundle'
                    "
                    :alt="record.character"
                    class="character-avatar-img"
                    :class="{ 'avatar-error': imageLoadFailed[record.seqId] }"
                    :src="getAvatarUrl(record.charId, getPoolType(record) === 'weapon')"
                    @error="() => handleAvatarError(record.seqId)"
                    @load="
                      () => {
                        imageLoadFailed[record.seqId] = false;
                      }
                    "
                  />
                  <span v-else-if="record.charId === 'padded'" class="avatar-text avatar-padded"
                    >垫</span
                  >
                  <span v-else-if="record.charId === 'free_bundle'" class="avatar-text avatar-free"
                    >赠</span
                  >
                  <span
                    v-if="
                      imageLoadFailed[record.seqId] &&
                      record.charId &&
                      record.charId !== 'padded' &&
                      record.charId !== 'free_bundle'
                    "
                    class="avatar-name"
                    >{{ record.character?.slice(0, 2) }}</span
                  >
                </div>

                <!-- 条形图区域 -->
                <div class="gacha-drawer-container">
                  <div class="gacha-bar-container">
                    <span class="pull-count">{{
                      record.isFree ? '免费' : `${record.count} 抽`
                    }}</span>
                    <div aria-hidden="true" class="gacha-track">
                      <div
                        class="gacha-bar"
                        :class="getBarType(record)"
                        :style="{ width: getBarWidth(record.isFree ? 10 : record.count) }"
                      ></div>
                    </div>

                    <div
                      v-if="!isVirtualRecord(record) && selectedPool === 'limited'"
                      class="probability-info"
                    >
                      <template v-if="getProbabilityInfo(record, group.records)">
                        <span
                          class="probability-label"
                          :class="{
                            'probability-label--big': getProbabilityInfo(record, group.records)!
                              .isBig,
                          }"
                        >
                          {{ getProbabilityInfo(record, group.records)!.label }}
                        </span>
                        <span class="probability-sublabel">
                          {{ getProbabilityInfo(record, group.records)!.subLabel }}
                        </span>
                      </template>
                    </div>

                    <span v-if="record.charId === 'padded'" class="virtual-record-label">垫抽</span>
                    <span v-if="record.charId === 'free_bundle'" class="virtual-record-label">{{
                      record.count === 10 ? '赠送十连' : '赠送'
                    }}</span>
                  </div>

                  <div
                    v-if="
                      expandedSeqId === record.seqId &&
                      (record.freeRewards || record.fiveStars)?.length
                    "
                    class="mt-2 ml-2 p-2 expanded-five-stars"
                  >
                    <div class="five-stars-list">
                      <div
                        v-for="(item, i) in countFiveStars(
                          record.freeRewards || record.fiveStars || [],
                        )"
                        :key="i"
                        class="five-star-item"
                      >
                        <img
                          :alt="item.name"
                          class="five-star-img"
                          :src="getAvatarUrl(item.name, getPoolType(record) === 'weapon')"
                          @error="handleImageError"
                        />
                        <span v-if="item.count > 1" class="five-star-count">
                          x{{ item.count }}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div v-if="!isVirtualRecord(record)" class="record-character">
                    {{ record.character }}
                    <span v-if="isOnBanner(record)" class="record-tag record-tag--up">(UP)</span>
                    <span v-if="isOffPool(record)" class="record-tag record-tag--off">(歪)</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <v-pagination
          v-if="poolPageCount > 1"
          v-model="poolPage"
          :length="poolPageCount"
          :total-visible="5"
        />
      </div>

      <section aria-labelledby="luck-title" class="luck-panel">
        <header class="luck-header">
          <h2 id="luck-title">限定寻访运气分布</h2>
          <div v-if="sample.pulls" aria-label="运气统计指标" class="metric-switch" role="group">
            <button
              v-for="(label, key) in metricNames"
              :key="key"
              :aria-pressed="luckMetric === key"
              type="button"
              @click="luckMetric = key"
            >
              {{ label }}
            </button>
          </div>
        </header>
        <p v-if="!sample.pulls" class="luck-note">有非赠送的限定寻访记录后，即可查看运气分布。</p>
        <p v-else-if="!luck" class="luck-note">
          有 {{ sample.unknown }} 个六星暂时无法判断是否为 UP，可切换到「全部六星」查看。
        </p>
        <template v-else>
          <div class="luck-summary">
            <div class="luck-score">
              <strong>{{ luck.label }}</strong>
              <span>运气分位 {{ numberRound(luck.percentile, 1) }}%</span>
            </div>
            <p>
              {{ sample.pulls }} 抽获得 <b>{{ luck.actual }}</b> 个{{
                luckMetric === 'up' ? ' UP' : '六星'
              }}，理论平均 {{ numberRound(luck.average, luck.average < 0.1 ? 3 : 2) }} 个。
            </p>
          </div>
          <div
            ref="chartRef"
            :aria-label="`${metricNames[luckMetric]}数量概率分布，实际获得 ${luck.actual} 个，分位 ${numberRound(luck.percentile, 1)}%`"
            class="luck-chart"
            role="img"
          ></div>
          <div class="luck-breakdown">
            <span
              >比你少 <b>{{ numberRound(luck.lower * 100, 1) }}%</b></span
            >
            <span
              >与你相同 <b>{{ numberRound(luck.tied * 100, 1) }}%</b></span
            >
            <span
              >比你多
              <b>{{ numberRound(Math.max(0, 1 - luck.lower - luck.tied) * 100, 1) }}%</b></span
            >
          </div>
          <p v-if="sample.incomplete" class="luck-warning">记录有缺失，仅按已导入的抽数估算。</p>
          <p v-if="sample.pulls < 80" class="luck-warning">样本不足 80 抽，结果容易波动。</p>
          <p class="luck-note">
            按各期相同抽数计算理论分布，排除赠送。分位越高越欧，同分按一半计入，不代表全服排名。
          </p>
          <details class="luck-method">
            <summary>计算方式与概率表</summary>
            <p>
              从零垫抽开始，六星基础概率为 0.8%，第 66 抽起每抽增加 5 个百分点，第 80 抽必出。六星有
              50% 的概率为 UP，若当期前 119 抽未出 UP，第 120 抽必出 UP。六星垫抽跨期继承，首次 UP
              保底按期重置。
            </p>
            <p>分位低于 5% 为非酋，5% 起为偏非，25% 起为中等，75% 起为偏欧，95% 起为欧皇。</p>
            <table>
              <thead>
                <tr>
                  <th>{{ metricNames[luckMetric] }}数量</th>
                  <th>理论概率</th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="row in luck.rows"
                  :key="row.count"
                  :class="{ 'luck-actual': row.count === luck.actual }"
                >
                  <td>{{ row.count }} <span v-if="row.count === luck.actual">（你）</span></td>
                  <td>{{ formatChance(row.chance) }}</td>
                </tr>
              </tbody>
            </table>
          </details>
        </template>
      </section>

      <div v-if="USE_DEBUG_DATA" class="debug-data-section">
        <h2 class="debug-data-title">6星出货记录</h2>

        <table class="debug-data-table">
          <thead>
            <tr>
              <th>卡池ID</th>
              <th>卡池名称</th>
              <th>角色</th>
              <th>抽数</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(row, index) in rollData" :key="index">
              <td>{{ row[0] }}</td>
              <td>{{ row[1] }}</td>
              <td class="debug-char-name">{{ row[2] }}</td>
              <td class="debug-pull-count">{{ row[3] }}</td>
            </tr>
            <tr v-if="rollData.length === 0">
              <td class="debug-no-data" colspan="4">暂无6星记录</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { SklandEndfieldCardDetail } from '#shared/types/skland';
import type { EChartsOption } from 'echarts';
import { type GachaCategory, getPoolType } from '#shared/utils/gameData/gacha';
import { numberRound } from '#shared/utils/numberUtil';
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { UcApiError, useIncomeProgress } from '@/app/composables/useUserCenter';
import debugGachaData from '@/custom/core/gacha-analysis-example.json';

import {
  isAnalysisRecord,
  limitedSample,
  luckDistribution,
  type LuckMetric,
  luckPosition,
  sixStarRate,
} from '@/custom/core/gacha-luck';
import {
  findPool,
  getCharacterColor,
  loadMissingGachaPools,
  matchGachaUp,
} from '@/custom/core/gacha-pool-info';

import { getGachaTags } from '@/custom/core/gacha-tags';

const { theme } = useTheme();
const { t } = useI18n();
/** UserCenter 会话状态与寻访记录接口 */
const {
  isLoggedIn,
  token,
  listEfAccounts,
  fetchEfPlayerData,
  openLoginDialog,
  createEfPoolRecordTask,
  incomeJob,
  checkEfPoolRecordTask,
  fetchEfPoolRecords,
} = useUserCenter();

usePageSeo({
  title: () => `${t('menu.gachaAnalysis')} - ${t('layout.siteName')}`,
  description: () =>
    'Analyze gacha records, pity distribution, and probability curves for Endfield pulls.',
});
// ========== 获取、加载抽卡数据==========

// 调试开关
const USE_DEBUG_DATA = false;

const viewMode = ref<'collect' | 'analyze'>('collect');
const importedName = ref('');

const inputCredential = ref('');
const isSubmitting = ref(false);
const collectError = ref('');
const sixStarRecordsWithCount = computed(() => {
  return [...characterSixStarResults.value, ...weaponSixStarResults.value].toSorted(
    (a, b) => parseSeqId(b.seqId) - parseSeqId(a.seqId),
  );
});
const realSixStarRecords = computed(() => {
  return sixStarRecordsWithCount.value.filter((r) => !isVirtualRecord(r));
});

const importMethod = ref('online');
const {
  start: startIncome,
  role: incomeRole,
  notice: incomeNotice,
  status: incomeStatus,
  unavailable,
} = useIncomeProgress();
let importGeneration = 0;
function stopImport() {
  importGeneration++;
  isSubmitting.value = false;
  incomeJob.value = null;
}
watch([token, importMethod], stopImport, { flush: 'sync' });
onBeforeUnmount(() => {
  importGeneration++;
});

// 角色频次切换（默认全部角色，点击切换为仅六星）
const freqMode = ref<'all' | 'sixStar'>('all');

const characterRecords = ref<GachaRecord[]>([]);
const weaponRecords = ref<GachaRecord[]>([]);

const analysisCharacterRecords = computed(() =>
  characterRecords.value.filter((record) => isAnalysisRecord(record)),
);
const analysisWeaponRecords = computed(() =>
  weaponRecords.value.filter((record) => isAnalysisRecord(record)),
);

const characterSixStarResults = ref<SixStarEntry[]>([]);
const weaponSixStarResults = ref<SixStarEntry[]>([]);

const rollData = ref<Array<[string, string, string, number]>>([]);

// 原始数据
interface GachaRecord {
  id: number;
  endfieldUid: string;
  uid: string;
  poolId: string;
  poolName: string;
  charId: string;
  charName: string;
  rarity: number;
  isFree: boolean;
  isNew: boolean;
  gachaTs: string | number;
  seqId: string;
  lang: string;
  poolType: string;
  serverId: string;
}

interface SixStarEntry {
  poolType?: string;
  isFree?: boolean;
  freeRewards?: string[];
  poolName: string;
  poolId: string;
  seqId: string;
  character: string;
  charId: string;
  count: number;
  fiveStars?: string[];
}

const DISPLAY_NAMES: Record<GachaCategory, string> = {
  limited: '限定寻访',
  rerun: '重构寻访',
  joint: '联合寻访',
  permanent: '常驻寻访',
  weapon: '武库申领',
};

const extraUpIds = reactive(new Map<string, string[]>());
const extraColors = reactive(new Map<string, string>());

// ========== 通过链接获取 ==========

// 提交并验证用户输入的 UID 和 URL
const CACHE_KEY = 'endfield_gacha_records_v2';
const LAST_ROLE_ID_KEY = 'endfield_last_role_id';

// 提交并验证用户输入的 UID 和 URL

async function submitAndVerify() {
  // 调试模式】
  if (USE_DEBUG_DATA) {
    console.log('--- [DEBUG MODE] 正在加载本地分流数据 ---');
    try {
      const rawData = debugGachaData.data;
      if (!rawData) throw new Error('调试数据为空');

      // 分别标准化并排序
      characterRecords.value = (rawData.characterPoolRecord || [])
        .map((item) => normalizeRecord(item, false))
        .toSorted((a, b) => parseSeqId(a.seqId) - parseSeqId(b.seqId));

      weaponRecords.value = (rawData.weaponPoolRecord || [])
        .map((item) => normalizeRecord(item, true))
        .toSorted((a, b) => parseSeqId(a.seqId) - parseSeqId(b.seqId));

      // 执行分析逻辑（内部会分别处理两个数组）
      processGachaData();

      viewMode.value = 'analyze';
      collectError.value = '';
      return;
    } catch (error: any) {
      collectError.value = '调试模式异常: ' + error.message;
      return;
    }
  }

  // 【正式分析】：凭证调验
  const credentialJson = inputCredential.value.trim();
  if (!credentialJson) {
    collectError.value = '请粘贴完整的登录凭证 JSON';
    return;
  }

  let hgToken = '';
  try {
    const credentialObj = JSON.parse(credentialJson);
    if (!credentialObj || credentialObj.code !== 0) throw new Error('凭证状态异常');
    hgToken = credentialObj.data?.content || '';
  } catch {
    collectError.value = '凭证格式错误';
    return;
  }

  const generation = ++importGeneration;
  incomeJob.value = null;
  isSubmitting.value = true;
  collectError.value = '';

  try {
    // 寻访记录接口需要登录态，未登录时引导用户登录
    if (!isLoggedIn.value) {
      collectError.value = '请先登录后再获取抽卡记录';
      openLoginDialog();
      return;
    }

    // Step 1: 创建任务
    const taskId = await createEfPoolRecordTask(hgToken);
    if (generation !== importGeneration) return;
    if (!taskId) throw new Error('获取任务ID失败');
    startIncome(taskId);

    // Step 2: 轮询任务状态
    let roleId = '';
    let taskName = '';
    for (let i = 0; i < 30; i++) {
      await new Promise((res) => setTimeout(res, 2000));
      if (generation !== importGeneration) return;
      try {
        const taskResult = await checkEfPoolRecordTask(taskId);
        if (generation !== importGeneration) return;
        roleId = taskResult.roleId;
        taskName = taskResult.nickName?.trim() ?? '';
        break;
      } catch (error) {
        // 10003 表示任务尚未完成，继续轮询；其余错误直接中止
        if (error instanceof UcApiError && error.code === 10_003) continue;
        throw error;
      }
    }
    if (!roleId) throw new Error('任务处理超时');
    incomeRole.value = roleId;

    // Step 3: 按角色读取寻访记录并分流处理
    const recordData = await fetchEfPoolRecords(roleId);
    if (generation !== importGeneration) return;
    if (!recordData) throw new Error('返回数据无效');

    const rawChar = recordData.characterPoolRecord || [];
    const rawWep = recordData.weaponPoolRecord || [];

    // 标准化新抓取的数据
    const newCharRecords = rawChar.map((item: any) => normalizeRecord(item, false));
    const newWepRecords = rawWep.map((item: any) => normalizeRecord(item, true));

    // Step 4: 加载并合并缓存 (针对不同类型分别去重合并)
    const cachedData = loadCachedRecords(roleId);
    importedName.value = taskName || cachedData.nickName || '';

    characterRecords.value = mergeAndSortRecords(cachedData.chars || [], newCharRecords);
    weaponRecords.value = mergeAndSortRecords(cachedData.weps || [], newWepRecords);

    // Step 5: 持久化与分析
    saveRecordsToCache(roleId, {
      chars: characterRecords.value,
      weps: weaponRecords.value,
    });

    processGachaData();
    viewMode.value = 'analyze';
  } catch (error: any) {
    if (generation !== importGeneration) return;
    // 会话失效时清理后引导重新登录
    if (error instanceof UcApiError && (error.code === 80_001 || error.code === 80_002)) {
      openLoginDialog();
    }
    collectError.value = error.message || '网络错误';
  } finally {
    if (generation === importGeneration) isSubmitting.value = false;
  }
}

// ========== 通过导入本地文件获取数据 ==========

async function processLocalFile(file: File) {
  isSubmitting.value = true;
  collectError.value = '';

  try {
    const content = await file.text();

    const importedData = JSON.parse(content);

    // 1. 结构校验与兼容处理
    // 兼容两种格式：带 data 外层的导出格式 和 直接包含 record 的原始格式
    const charData =
      importedData.data?.characterPoolRecord || importedData.characterPoolRecord || [];
    const wepData = importedData.data?.weaponPoolRecord || importedData.weaponPoolRecord || [];

    if (charData.length === 0 && wepData.length === 0) {
      throw new Error('文件内容不符合规范或记录为空');
    }

    // 2. 身份识别 (获取 RoleId 用于关联本地缓存)
    const sample = charData[0] || wepData[0];
    const roleId = sample?.roleId || sample?.uid || 'imported_user';

    // 3. 数据标准化
    const newCharRecords = charData.map((item: any) => normalizeRecord(item, false));
    const newWepRecords = wepData.map((item: any) => normalizeRecord(item, true));

    // 4. 合并与去重
    const cached = loadCachedRecords(roleId);
    importedName.value = cached.nickName ?? '';

    characterRecords.value = mergeAndSortRecords(cached.chars, newCharRecords);
    weaponRecords.value = mergeAndSortRecords(cached.weps, newWepRecords);

    // 5. 持久化存储
    saveRecordsToCache(roleId, {
      chars: characterRecords.value,
      weps: weaponRecords.value,
    });

    // 6. 触发分析引擎并切换视图
    processGachaData(); // 重新计算概率、大保底等信息
    viewMode.value = 'analyze'; // 切换回分析图表页面
  } catch (error: any) {
    console.error('导入分析失败:', error);
    collectError.value = '导入失败：' + (error.message || '格式错误');
  } finally {
    // 无论成功失败，最后都重置状态
    isSubmitting.value = false;
    selectedFile.value = null;
    selectedFileName.value = '';
  }
}

const selectedFile = ref<File | null>(null);
const selectedFileName = ref('');

// 当用户选择文件时，仅记录文件，不执行分析
function onFileSelected(e: Event) {
  const target = e.target as HTMLInputElement;
  if (target.files && target.files[0]) {
    selectedFile.value = target.files[0];
    selectedFileName.value = target.files[0].name;
    collectError.value = ''; // 清空之前的报错
  }
}

// 按钮点击处理函数
function handleMainAction() {
  if (importMethod.value === 'online') {
    submitAndVerify();
  } else {
    if (selectedFile.value) {
      processLocalFile(selectedFile.value);
    }
  }
}

function loadCachedRecords(roleId: string): {
  chars: GachaRecord[];
  weps: GachaRecord[];
  nickName?: string;
} {
  const localData = safeStorage.getItem(CACHE_KEY);
  if (!localData) return { chars: [], weps: [] };

  try {
    const parsed = JSON.parse(localData);
    const userData = parsed[roleId] || {};
    // 确保返回的是分流后的对象结构
    return {
      nickName: typeof userData.nickName === 'string' ? userData.nickName : undefined,
      chars: Array.isArray(userData.chars) ? userData.chars : [],
      weps: Array.isArray(userData.weps) ? userData.weps : [],
    };
  } catch {
    return { chars: [], weps: [] };
  }
}

// 保存记录到 localStorage
function saveRecordsToCache(roleId: string, data: { chars: GachaRecord[]; weps: GachaRecord[] }) {
  try {
    const localData = localStorage.getItem(CACHE_KEY);
    const allData = localData ? JSON.parse(localData) : {};

    // 存入分流后的结构
    allData[roleId] = {
      nickName: importedName.value,
      chars: data.chars,
      weps: data.weps,
      updateTs: Date.now(),
    };

    localStorage.setItem(CACHE_KEY, JSON.stringify(allData));
    localStorage.setItem(LAST_ROLE_ID_KEY, roleId);
  } catch (error) {
    console.error('保存失败', error);
  }
}

// ========== 对获取到的数据进行标准化 ==========
/**
 * 标准化单条记录：处理字段兼容性并映射角色/武器
 */
function normalizeRecord(item: any, isWeapon: boolean): GachaRecord {
  return {
    id: item.id ?? 0,
    endfieldUid: '',
    uid: item.roleId || item.uid || 'unknown',
    poolId: item.poolId || '',
    poolName: item.poolName || '',
    charName: isWeapon ? item.weaponName || item.charName : item.charName,
    charId: isWeapon ? item.weaponId || item.charId : item.charId,
    rarity: Number(item.rarity ?? 0),
    gachaTs: item.gachaTs ?? '',
    seqId: String(item.seqId ?? ''),
    lang: item.lang || 'zh-cn',
    poolType: item.poolType || '',
    serverId: item.serverId || '',
    isFree: (item.isFree !== undefined ? item.isFree : item.free) ?? false,
    isNew: (item.isNew !== undefined ? item.isNew : item.new) ?? false,
  };
}

// 比较seqid
function parseSeqId(seqId: string): number {
  const num = Number.parseInt(seqId, 10);
  return Number.isNaN(num) ? 0 : num;
}

function mergeAndSortRecords(oldList: GachaRecord[], newList: GachaRecord[]): GachaRecord[] {
  const map = new Map<string, GachaRecord>();
  // seqId 在同类卡池内是唯一的，直接作为 Key
  for (const r of oldList) map.set(String(r.seqId), r);
  for (const r of newList) map.set(String(r.seqId), r);

  return Array.from(map.values()).toSorted((a, b) => {
    return parseSeqId(a.seqId) - parseSeqId(b.seqId);
  });
}

// 启动时，若本地有缓存则读取缓存，直接进入分析页面
onMounted(() => {
  const LAST_ROLE_ID_KEY = 'endfield_last_role_id';
  const lastRoleId = safeStorage.getItem(LAST_ROLE_ID_KEY);

  if (lastRoleId) {
    const cached = loadCachedRecords(lastRoleId);
    // 只有当存在任意记录时才进入分析页
    if (cached.chars.length > 0 || cached.weps.length > 0) {
      importedName.value = cached.nickName ?? '';
      characterRecords.value = cached.chars;
      weaponRecords.value = cached.weps;

      // 执行全量分析（不需要传参）
      processGachaData();
      viewMode.value = 'analyze';
    }
  }
});

// 返回收集页
function goToUpdate() {
  stopImport();
  viewMode.value = 'collect';
  inputCredential.value = '';
}

// 确认并清除缓存
function confirmClearCache() {
  if (confirm('⚠️ 确定要删除所有本地抽卡记录吗？')) {
    stopImport();
    safeStorage.removeItem(CACHE_KEY);
    safeStorage.removeItem(LAST_ROLE_ID_KEY);

    importedName.value = '';
    characterRecords.value = [];
    weaponRecords.value = [];
    characterSixStarResults.value = [];
    weaponSixStarResults.value = [];

    inputCredential.value = '';
    collectError.value = '';
    viewMode.value = 'collect';
    alert('本地数据已完全清除');
  }
}

// ========== 处理抽卡数据：分组、统计、生成时间线，分别计算角色池和武器池的保底进度，互不干扰==========

function processGachaData() {
  const analyzeSingleType = (list: GachaRecord[]) => {
    const resultWithPadded: SixStarEntry[] = [];
    // 增加数据结构：freeRecords 用于存放免费产出
    const poolState: Record<
      string,
      {
        count: number;
        fiveStars: string[];
        freeCount: number;
        freeFiveStars: string[];
        freeRewards: string[];
      }
    > = {};

    for (const record of list) {
      if (!poolState[record.poolId]) {
        poolState[record.poolId] = {
          count: 0,
          fiveStars: [],
          freeCount: 0,
          freeFiveStars: [],
          freeRewards: [],
        };
      }
      const state = poolState[record.poolId]!;

      // --- 【核心逻辑：免费抽数分流】 ---
      if (record.isFree) {
        state.freeCount++;
        if (record.rarity >= 5) state.freeRewards.push(record.charId);
        if (record.rarity === 6) {
          resultWithPadded.push({
            ...record,
            character: record.charName,
            count: 0,
          });
        } else if (record.rarity === 5) {
          state.freeFiveStars.push(record.charId);
        }
        continue;
      }

      // --- 【正常保底水位逻辑】 ---
      state.count++;

      if (record.rarity === 6) {
        resultWithPadded.push({
          ...record,
          character: record.charName,
          count: state.count,
          fiveStars: [...state.fiveStars],
        });
        state.count = 0;
        state.fiveStars = [];
      } else if (record.rarity === 5) {
        state.fiveStars.push(record.charId);
      }
    }

    // --- 【特殊处理：将每个池子的免费统计作为虚拟节点插入】 ---
    for (const [poolId, state] of Object.entries(poolState)) {
      if (state.freeCount > 0) {
        // 找到该池子中 seqId 最小的记录作为锚点（用于让它显示在底端）
        const firstInPool = list.find((r) => r.poolId === poolId);

        resultWithPadded.push({
          poolId,
          poolType: firstInPool?.poolType,
          poolName: firstInPool?.poolName || '未知卡池',
          character: '赠送',
          charId: 'free_bundle',
          count: state.freeCount,
          seqId: (firstInPool?.seqId || '0') + '_bottom_free',
          fiveStars: state.freeFiveStars,
          freeRewards: state.freeRewards,
        });
      }
    }

    // 2. 垫刀逻辑
    for (const [poolId, state] of Object.entries(poolState)) {
      if (state.count > 0) {
        const last = list.findLast((r) => r.poolId === poolId);
        if (last) {
          resultWithPadded.push({
            poolId,
            poolName: last.poolName,
            poolType: last.poolType,
            character: '已垫',
            charId: 'padded',
            count: state.count,
            seqId: last.seqId,
            fiveStars: [...state.fiveStars],
          });
        }
      }
    }
    return resultWithPadded;
  };

  // 3. 执行分析并赋值给隔离的响应式变量
  // 按 parseSeqId 进行降序排列（最新的在前面）
  const sortByDesc = (a: SixStarEntry, b: SixStarEntry) =>
    parseSeqId(b.seqId) - parseSeqId(a.seqId);

  // 分别处理角色和武器
  const charAnalysis = analyzeSingleType(analysisCharacterRecords.value);
  const wepAnalysis = analyzeSingleType(analysisWeaponRecords.value);

  // 4. 更新响应式结果
  characterSixStarResults.value = charAnalysis.toSorted(sortByDesc);
  weaponSixStarResults.value = wepAnalysis.toSorted(sortByDesc);

  // 5. 兼容性适配：更新 rollData 供旧版 UI 模板渲染
  rollData.value = [...characterSixStarResults.value, ...weaponSixStarResults.value]
    .toSorted(sortByDesc)
    .map((item) => [item.poolId, item.poolName, item.character, item.count]);

  // console.log('✅ 分析完成：角色 6 星记录', characterSixStarResults.value.length, '条');
  // console.log('✅ 分析完成：武器 6 星记录', weaponSixStarResults.value.length, '条');
}

// 判断是否歪了
function isOffPool(record: SixStarEntry): boolean {
  // 联合寻访只标注表内 UP，记录中没有玩家自选目标。
  if (isVirtualRecord(record) || getPoolType(record) === 'joint') {
    return false;
  }
  return matchGachaUp(record, extraUpIds) === false;
}

const selectedPool = ref<GachaCategory>('limited');

// 六星、赠送和垫抽节点已按序号倒序排列，保留各池最近一抽的顺序。
const currentPoolGroup = computed(() => {
  const groups = new Map<
    string,
    {
      poolId: string;
      poolName: string;
      total: number;
      records: SixStarEntry[];
    }
  >();
  for (const record of sixStarRecordsWithCount.value) {
    if (getPoolType(record) !== selectedPool.value) continue;
    const { poolId, poolName } = record;
    let group = groups.get(poolId);
    if (!group) {
      group = { poolId, poolName, total: 0, records: [] };
      groups.set(poolId, group);
    }
    group.records.push(record);
    group.total += record.count;
  }
  return [...groups.values()];
});

const poolPage = ref(1);
const poolPageSize = 5;
const poolPageCount = computed(() => Math.ceil(currentPoolGroup.value.length / poolPageSize));
const failedPortraits = reactive(new Set<string>());

// 以原图中面部中心的纵坐标定位，同一干员的不同卡池共用。新立绘默认取 35%。
const portraitFocus: Record<string, string> = {
  chr_0037_minghe: '24%',
  chr_0032_lizhiyan: '29%',
  chr_0033_camille: '32%',
  chr_0016_laevat: '32%',
  chr_0040_sweetpie: '31%',
  chr_0036_jsspsi: '32%',
  chr_0017_yvonne: '41%',
};

function getPortraitUrl(id: string) {
  return `https://data.akedata.wiki/cdn-cgi/image/width=640,format=webp,quality=75/public/images/assets/beyond/dynamicassets/gameplay/ui/sprites/characterportrait/${encodeURIComponent(id)}.png`;
}

const paginatedPoolGroup = computed(() => {
  const start = (poolPage.value - 1) * poolPageSize;
  return currentPoolGroup.value.slice(start, start + poolPageSize).map((group) => {
    const ids = findPool(group)?.upIds ?? extraUpIds.get(group.poolId) ?? [];
    const portraits = ids.filter((id) => id.startsWith('chr_') && !failedPortraits.has(id));
    return { ...group, portraits };
  });
});

watch(poolPageCount, (count) => {
  poolPage.value = Math.min(poolPage.value, Math.max(count, 1));
});

// ========== 计算相关 ==========

const totalAllPulls = computed(() => analysisCharacterRecords.value.length);
const totalSixStarCount = computed(
  () => analysisCharacterRecords.value.filter((r) => r.rarity === 6).length,
);

// 五星计数
function countFiveStars(fiveStars: string[]): { name: string; count: number }[] {
  if (!fiveStars || fiveStars.length === 0) return [];

  const counter: Record<string, number> = {};
  for (const char of fiveStars) {
    counter[char] = (counter[char] || 0) + 1;
  }

  // 转为数组，按出现顺序或字母排序（可选）
  return Object.entries(counter).map(([name, count]) => ({ name, count }));
}

function emptyPoolStats() {
  return { total: 0, totalCount: 0, upCount: 0, average: null as number | null };
}

const poolSummary = computed(() => {
  const summary = {
    limited: emptyPoolStats(),
    rerun: emptyPoolStats(),
    joint: emptyPoolStats(),
    permanent: emptyPoolStats(),
    weapon: emptyPoolStats(),
  } satisfies Record<GachaCategory, ReturnType<typeof emptyPoolStats>>;

  // 毕业平均沿用限定池口径。其他池仅展示实际平均每个六星所需抽数。
  let paidPulls = 0;
  let pullsAtLastUp = 0;
  let paidUpCount = 0;
  for (const record of sixStarRecordsWithCount.value.toReversed()) {
    const type = getPoolType(record);
    const stats = summary[type];
    // 免费六星的 count 为 0，抽数已汇总在赠送节点中。
    stats.total += record.count;
    if (record.charId === 'free_bundle') continue;
    if (type === 'limited') paidPulls += record.count;
    if (record.charId === 'padded') continue;
    stats.totalCount++;
    if (isOnBanner(record)) {
      stats.upCount++;
      if (type === 'limited' && !record.isFree) {
        paidUpCount++;
        pullsAtLastUp = paidPulls;
      }
    }
  }

  for (const stats of Object.values(summary)) {
    if (stats.totalCount) stats.average = stats.total / stats.totalCount;
  }
  summary.limited.average = paidUpCount ? pullsAtLastUp / paidUpCount : null;
  return summary;
});

// 卡池分布
const poolDistribution = computed(() => {
  const map: Record<string, { count: number; ratio: number; type: GachaCategory; color?: string }> =
    {};
  for (const r of [...analysisCharacterRecords.value, ...analysisWeaponRecords.value]) {
    if (!map[r.poolName]) {
      map[r.poolName] = {
        count: 0,
        ratio: 0,
        type: getPoolType(r),
        color: findPool(r)?.color ?? extraColors.get(r.poolId),
      };
    }
    map[r.poolName]!.count++;
  }

  // 3. 计算总抽数（包含已垫）和占比
  const total = Object.values(map).reduce((sum, item) => sum + item.count, 0);

  for (const item of Object.values(map)) {
    item.ratio = total > 0 ? item.count / total : 0;
  }

  return map;
});

// 角色 ID → 名称映射（从原始记录构建，用于五星角色名解析）
const charIdToName = computed(() => {
  const map = new Map<string, string>();
  for (const r of analysisCharacterRecords.value) {
    if (r.charId && r.charName) {
      map.set(r.charId, r.charName);
    }
  }
  return map;
});

// 两种排行共用干员配色。保留六星优先的同频次顺序。
const characterFrequency = computed(() => {
  const freq = new Map<string, { name: string; count: number; color?: string }>();
  function addCharacter(id: string, name: string) {
    const entry = freq.get(name);
    if (entry) {
      entry.count++;
    } else {
      freq.set(name, { name, count: 1, color: getCharacterColor(id, name) ?? extraColors.get(id) });
    }
  }

  for (const r of realSixStarRecords.value) {
    if (getPoolType(r) !== 'weapon') addCharacter(r.charId, r.character);
  }

  if (freqMode.value === 'all') {
    for (const r of sixStarRecordsWithCount.value) {
      if (!r.fiveStars?.length || getPoolType(r) === 'weapon') continue;
      for (const id of r.fiveStars) addCharacter(id, charIdToName.value.get(id) || id);
    }
  }

  return [...freq.values()]
    .toSorted((a, b) => b.count - a.count)
    .slice(0, freqMode.value === 'all' ? 5 : 3);
});

// 只有角色记录从序号 1 连续完整时，才能确认每个卡池的首次付费 UP。
const bigPityRecords = computed(() => {
  const result = new Set<string>();
  const states = new Map<string, { paidCount: number; paidUp: boolean }>();
  const records = characterRecords.value.toSorted(
    (a, b) => parseSeqId(a.seqId) - parseSeqId(b.seqId),
  );

  for (const [index, record] of records.entries()) {
    if (record.seqId !== String(index + 1)) break;
    if (!isAnalysisRecord(record)) continue;
    if (getPoolType(record) !== 'limited' || record.isFree) continue;

    const isUp = matchGachaUp(record, extraUpIds);
    if (isUp === undefined) continue;
    const state = states.get(record.poolId) || { paidCount: 0, paidUp: false };
    state.paidCount++;
    if (record.rarity === 6 && isUp) {
      if (!state.paidUp && state.paidCount === 120) result.add(record.seqId);
      state.paidUp = true;
    }
    states.set(record.poolId, state);
  }
  return result;
});

const gachaTags = computed(() =>
  getGachaTags(
    analysisCharacterRecords.value,
    analysisWeaponRecords.value,
    extraUpIds,
    bigPityRecords.value,
  ),
);
// 判断虚拟记录
function isVirtualRecord(record: SixStarEntry) {
  return record.charId === 'padded' || record.charId === 'free_bundle';
}
/**
 * 核心逻辑：获取显示所需的“恰好在这一抽才出金”的全局概率
 */
function getProbabilityInfo(current: SixStarEntry, _allInGroup: SixStarEntry[]) {
  if (isVirtualRecord(current) || current.isFree) return null;

  const pullCount = current.count; // 当前出金时显示的垫抽数 (1-80)

  let probabilityOfNotPullingBefore = 1;
  for (let i = 1; i < pullCount; i++) {
    probabilityOfNotPullingBefore *= 1 - sixStarRate(i);
  }
  const chanceOfExactPull = probabilityOfNotPullingBefore * sixStarRate(pullCount) * 0.5;

  if (bigPityRecords.value.has(current.seqId)) {
    return { label: '大保底', subLabel: '', isBig: true };
  }

  return {
    // 转换为百分比并保留两位小数，例如 "1.49%"
    label: `${numberRound(chanceOfExactPull * 100, 2)}%`,
    subLabel: '事件概率',
    isBig: false,
  };
}

// ========== UI 相关 ==========

function getBarWidth(count: number) {
  return `${Math.min((count / 80) * 100, 100)}%`;
}

function getBarType(record: SixStarEntry) {
  if (record.charId === 'padded') return 'gacha-padded';
  if (record.charId === 'free_bundle' || record.isFree) return 'gacha-gift';
  if (isOnBanner(record)) return 'gacha-on-banner';
  if (record.count <= 10) return 'gacha-lucky';
  return record.count <= 50 ? 'gacha-normal' : 'gacha-unlucky';
}

function isOnBanner(record: SixStarEntry): boolean {
  return !isVirtualRecord(record) && matchGachaUp(record, extraUpIds) === true;
}

watch(selectedPool, () => {
  poolPage.value = 1;
  expandedSeqId.value = null;
});
watch(viewMode, (mode) => {
  if (mode === 'analyze') {
    void loadMissingGachaPools(
      [...analysisCharacterRecords.value, ...analysisWeaponRecords.value],
      extraUpIds,
      extraColors,
    ).catch((error) => console.warn('新卡池信息加载失败，继续使用内置卡池表', error));
  }
});

const expandedSeqId = ref<string | null>(null);

function toggleExpand(seqId: string) {
  if (expandedSeqId.value === seqId) {
    expandedSeqId.value = null; // 收起
  } else {
    expandedSeqId.value = seqId; // 展开
  }
}

// 获取头像 URL
function getAvatarUrl(id: string, isWeapon: boolean = false): string {
  if (isWeapon) {
    return `https://data.akedata.wiki/public/images/assets/beyond/dynamicassets/gameplay/ui/sprites/itemicon/${id}.png`;
  }

  return `https://data.akedata.wiki/public/images/assets/beyond/dynamicassets/gameplay/ui/sprites/charicon/icon_${id}.png`;
}

// 图片加载失败时
function handleImageError(e: Event) {
  const img = e.target as HTMLImageElement;
  img.style.opacity = '0.5';
}

// 头像加载失败状态追踪
const imageLoadFailed = ref<Record<string, boolean>>({});

function handleAvatarError(seqId: string) {
  imageLoadFailed.value[seqId] = true;
}

// ===== 导出数据文件 =====
function exportDataToJson() {
  // 1. 尝试从当前响应式变量中构建完整的原始数据
  const exportObj = {
    code: 200,
    data: {
      characterPoolRecord: characterRecords.value,
      weaponPoolRecord: weaponRecords.value,
      exportTs: Date.now(),
    },
  };

  // 2. 检查是否有数据（如果两个数组都为空，说明确实没数据）
  if (characterRecords.value.length === 0 && weaponRecords.value.length === 0) {
    // 如果内存没有，尝试去 localStorage 捞一把
    const CACHE_KEY = 'endfield_gacha_records_v2';
    const localRaw = safeStorage.getItem(CACHE_KEY);
    if (!localRaw) {
      alert('当前没有可导出的数据，请先更新或获取数据');
      return;
    }
    // 注意：这里导出的将是包含所有 roleId 的完整缓存对象
    const blob = new Blob([localRaw], { type: 'application/json' });
    triggerDownload(blob);
    return;
  }

  // 3. 执行内存数据的导出
  try {
    const jsonString = JSON.stringify(exportObj, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    triggerDownload(blob);
    console.log('✅ 内存数据导出成功');
  } catch (error) {
    console.error('导出失败:', error);
    alert('导出过程中出现错误');
  }
}

// 辅助下载函数，避免重复代码
function triggerDownload(blob: Blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const now = new Date();
  const dateStr = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;

  link.download = `endfield_gacha_backup_${dateStr}.json`;
  link.href = url;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

// 资料只匹配当前游戏角色。站点用户和游戏角色的 UID 不通用。
const firstRecord = computed(() => characterRecords.value[0] ?? weaponRecords.value[0]);
const displayUid = computed(() => String(firstRecord.value?.uid || '未知'));
const serverId = computed(() => String(firstRecord.value?.serverId || ''));
const cloudName = ref('');
const cloudAvatar = ref('');
const failedAvatars = reactive(new Set<string>());
const defaultAvatar = getAvatarUrl('chr_0003_endminf', false);
const playerName = computed(() => importedName.value || cloudName.value || '管理员');
const playerAvatar = computed(() => {
  if (cloudAvatar.value && !failedAvatars.has(cloudAvatar.value)) return cloudAvatar.value;
  return failedAvatars.has(defaultAvatar) ? '' : defaultAvatar;
});

watch(
  [viewMode, token, displayUid, serverId],
  async ([mode, session, roleId, server], _, onCleanup) => {
    cloudName.value = '';
    cloudAvatar.value = '';
    failedAvatars.clear();
    if (mode !== 'analyze' || !session || !firstRecord.value || roleId === 'unknown') return;

    let stale = false;
    onCleanup(() => {
      stale = true;
    });
    try {
      const accounts = await listEfAccounts();
      if (stale) return;
      // 旧备份没有服务器字段时，只接受唯一匹配的角色。
      const matches = accounts.filter(
        (account) => account.roleId === roleId && (!server || account.serverId === server),
      );
      const account = matches[0];
      if (matches.length !== 1 || !account) return;
      cloudName.value = account.nickName?.trim() ?? '';
      if (!account.serverId || account.playerDataImported === false) return;
      const result = await fetchEfPlayerData(roleId, account.serverId);
      if (stale || !result) return;
      const { base } = result.playerData as SklandEndfieldCardDetail;
      if (!base || (base.roleId && String(base.roleId) !== roleId)) return;
      cloudName.value = base.name?.trim() || cloudName.value;
      const avatar = base.avatarUrl?.trim();
      if (avatar?.startsWith('https://')) cloudAvatar.value = avatar;
    } catch {
      // 档案缺失、网络错误或会话失效时，保留导入昵称和默认头像。
    }
  },
);

const metricNames = { up: 'UP 干员', six: '全部六星' };
const luckMetric = ref<LuckMetric>('up');
const sample = computed(() => limitedSample(characterRecords.value, extraUpIds));
const luck = computed(() => {
  const { sizes, pulls, unknown } = sample.value;
  const metric = luckMetric.value;
  if (!pulls || (metric === 'up' && unknown)) return null;
  const actual = sample.value[metric];
  const probabilities = luckDistribution(sizes, metric);
  const position = luckPosition(probabilities, actual);
  // 隐去概率极低的长尾，始终保留玩家所在位置。分位和均值仍用完整分布计算。
  const start = Math.max(
    0,
    Math.min(
      actual,
      probabilities.findIndex((p) => p >= 0.0001),
    ) - 1,
  );
  const end = Math.min(
    pulls,
    Math.max(
      actual,
      probabilities.findLastIndex((p) => p >= 0.0001),
    ) + 1,
  );
  const rows = Array.from({ length: end - start + 1 }, (_, i) => ({
    count: i + start,
    chance: (probabilities[i + start] ?? 0) * 100,
  }));
  return { ...position, actual, rows };
});

const chartRef = ref<HTMLElement | null>(null);
let chart: ReturnType<(typeof import('echarts'))['init']> | undefined;
watch(
  chartRef,
  async (element, _, onCleanup) => {
    if (!element) return;
    let disposed = false;
    const observer = new ResizeObserver(() => chart?.resize());
    onCleanup(() => {
      disposed = true;
      observer.disconnect();
      chart?.dispose();
      chart = undefined;
    });
    const echarts = await import('echarts');
    if (disposed) return;
    chart = echarts.init(element);
    observer.observe(element);
    renderChart();
  },
  { flush: 'post' },
);
watch([luck, theme], renderChart, { flush: 'post' });

function formatChance(percent: number) {
  return percent > 0 && percent < 0.01 ? '<0.01%' : `${numberRound(percent, 2)}%`;
}

function renderChart() {
  const data = luck.value;
  if (!chart || !data) return;
  const dark = theme.value === 'dark';
  const ink = dark ? '#e5e5e5' : '#303030';
  const accent = dark ? '#ffe44b' : '#b87500';
  const actualIndex = data.rows.findIndex((row) => row.count === data.actual);
  const options: EChartsOption = {
    animation: false,
    grid: { left: 8, right: 34, top: 46, bottom: 34, containLabel: true },
    tooltip: {
      trigger: 'axis',
      confine: true,
      formatter: (params) => {
        const point = Array.isArray(params) ? params[0] : params;
        if (!point) return '';
        return `${point.name} 个 · 概率 ${formatChance(Number(point.value))}`;
      },
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: data.rows.map((r) => String(r.count)),
      name: `${metricNames[luckMetric.value]}数量（个）`,
      nameLocation: 'middle',
      nameGap: 26,
      nameTextStyle: { color: ink },
      axisLine: { lineStyle: { color: ink } },
      axisLabel: { color: ink },
    },
    yAxis: {
      type: 'value',
      axisLabel: { formatter: '{value}%', color: ink },
      splitLine: { lineStyle: { color: ink, opacity: 0.12, type: 'dashed' } },
    },
    series: [
      {
        type: 'line',
        data: data.rows.map((r) => r.chance),
        smooth: true,
        showSymbol: false,
        lineStyle: { color: ink, width: 2 },
        areaStyle: { color: ink, opacity: 0.07 },
        itemStyle: { color: accent },
        markLine: {
          silent: true,
          symbol: 'none',
          lineStyle: { color: accent, width: 2, type: 'solid' },
          label: {
            formatter: `你 · ${data.actual} 个`,
            color: ink,
            fontWeight: 'bold',
            fontSize: 13,
            distance: 10,
          },
          data: [{ xAxis: actualIndex }],
        },
        markPoint: {
          symbol: 'circle',
          symbolSize: 12,
          label: { show: false },
          itemStyle: { color: accent, borderColor: ink, borderWidth: 2 },
          data: [{ name: '你', coord: [actualIndex, data.tied * 100] }],
        },
      },
    ],
  };
  chart.setOption(options, true);
}
</script>

<style scoped>
@import 'assets/css/gacha-analysis.css';
</style>
