<!--{-->
<!--"i18nKey": "gachaAnalysis",-->
<!--"nameKey": "menu.gachaAnalysis",-->
<!--"routePath": "/tools/gacha-analysis",-->
<!--"vuetifyIcon": "mdi-chart-bar"-->
<!--},-->

<template>
  <div class="gacha-analysis-page">
    <!-- 数据收集 -->
    <div v-if="viewMode === 'collect'" class="collect-form">
      <h1 class="analysis-toolbar-title mb-4">导入抽卡记录</h1>

      <div class="import-method-tabs">
        <button
          class="import-method-btn"
          :class="{ 'import-method-btn--active': importMethod === 'online' }"
          @click="importMethod = 'online'"
        >
          链接导入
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

        <div class="analysis-toolbar-actions">
          <button class="btn update-btn" @click="goToUpdate">更新数据</button>

          <button class="btn export-btn" @click="exportDataToJson">导出数据</button>

          <button class="btn clear-btn" @click="confirmClearCache">删除记录</button>
        </div>
      </div>

      <div class="gacha-overview mb-5">
        <div class="gacha-overview-left">
          <div class="user-card">
            <div class="user-avatar">
              <img
                alt="用户头像"
                class="avatar-img"
                src="https://data.akedata.wiki/public/images/assets/beyond/dynamicassets/gameplay/ui/sprites/charicon/icon_chr_0003_endminf.png"
              />
            </div>

            <div class="user-info">
              <div>
                <h3 class="user-name">{{ userNickName || '管理员' }}</h3>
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

            <div class="user-tags">
              <div
                v-for="(tag, index) in gachaTags"
                :key="index"
                class="gacha-tag"
                :class="`gacha-tag--${tag.type}`"
              >
                {{ tag.name }}
              </div>
              <div v-if="gachaTags.length === 0" class="no-tags">
                {{ '暂无特色抽卡记录' }}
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
                label
                size="small"
              >
                {{ pool }}: {{ item.count }} ({{ Math.round(item.ratio * 100) }}%)
              </v-chip>
            </div>
          </div>

          <div class="mt-4">
            <div class="freq-header">
              <h3 class="text-subtitle-2 mb-0">抽取频次</h3>
              <div aria-label="抽取频次" class="freq-toggle" role="group">
                <button
                  :aria-pressed="freqMode === 'all'"
                  class="freq-toggle-label"
                  type="button"
                  @click="freqMode = 'all'"
                >
                  全部
                </button>
                <button
                  :aria-pressed="freqMode === 'sixStar'"
                  class="freq-toggle-label"
                  type="button"
                  @click="freqMode = 'sixStar'"
                >
                  六星
                </button>
              </div>
            </div>
            <div class="d-flex flex-wrap gap-2">
              <template v-if="freqMode === 'all'">
                <v-chip
                  v-for="char in allCharFrequency"
                  :key="char.name"
                  class="top-character-chip"
                  label
                  size="small"
                >
                  {{ char.name }} ×{{ char.count }}
                </v-chip>
                <span v-if="allCharFrequency.length === 0" class="no-data-hint">暂无角色记录</span>
              </template>
              <template v-else>
                <v-chip
                  v-for="char in topCharacters"
                  :key="char.name"
                  class="top-character-chip"
                  label
                  size="small"
                >
                  {{ char.name }} ×{{ char.times }}
                </v-chip>
                <span v-if="topCharacters.length === 0" class="no-data-hint">暂无六星记录</span>
              </template>
            </div>
          </div>
        </div>
      </div>

      <div class="gacha-dashboard">
        <div aria-label="选择卡池" class="pool-cards" role="group">
          <button
            v-for="(info, type) in poolSummary"
            :key="type"
            :aria-pressed="selectedPool === type"
            class="pool-card"
            :class="`pool-card--${type}`"
            type="button"
            @click="selectedPool = type"
          >
            <span class="pool-card-name">{{ DISPLAY_NAMES[type] }}</span>
            <span class="pool-card-core">
              <strong class="total-gacha-count">{{ info.total }}</strong> 抽
            </span>
            <span class="stat-item">
              <span class="label">{{ type === 'permanent' ? '六星' : 'UP / 六星' }}</span>
              <strong>
                <template v-if="type !== 'permanent'">{{ info.upCount }} / </template>
                {{ info.totalCount }}
              </strong>
            </span>
            <span class="stat-item">
              <span class="label">{{ type === 'limited' ? '毕业平均' : '六星平均' }}</span>
              <strong>{{
                info.average == null ? '—' : numberRound(info.average, 1) + ' 抽'
              }}</strong>
            </span>
          </button>
        </div>
        <div v-if="currentPoolGroup.length === 0" class="empty-state">
          <div class="empty-state-text">暂无{{ DISPLAY_NAMES[selectedPool] }}记录</div>
        </div>

        <!-- 卡池明细 -->
        <div v-for="group in paginatedPoolGroup" :key="group.poolId" class="mb-8">
          <h2 class="text-h5 mb-3 pool-group-title">
            <span class="pool-heading">
              {{ group.poolName }}
              <span v-if="group.upNames?.length" class="pool-up-names"
                >UP {{ group.upNames.join('、') }}</span
              >
            </span>

            <div class="pool-total-pulls">
              <span class="pool-total-label">共计</span>
              <span class="pool-total-value">
                {{ group.total }}
              </span>
              <span class="pool-total-label">抽</span>
            </div>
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
                :class="{ 'on-banner': isOnBanner(record) }"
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
                <div class="gacha-drawer-container" style="flex: 1">
                  <div class="gacha-bar-container">
                    <span class="pull-count">{{
                      record.isFree ? '免费' : `${record.count} 抽`
                    }}</span>
                    <div
                      class="gacha-bar"
                      :class="getBarType(record)"
                      :style="{
                        width: Math.min(getBarWidth(record.isFree ? 10 : record.count), 100) + '%',
                      }"
                    ></div>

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

      <div class="chart-container">
        <!-- 顶部控制栏 -->
        <div class="header-panel">
          <div class="title-section">
            <h2>限定寻访 · 六星出货概率</h2>
            <!-- 切换按钮 -->
            <div class="toggle-group">
              <button
                class="toggle-btn"
                :class="{ active: viewType === 'chart' }"
                @click="viewType = 'chart'"
              >
                曲线图
              </button>
              <button
                class="toggle-btn"
                :class="{ active: viewType === 'table' }"
                @click="viewType = 'table'"
              >
                数据表
              </button>
            </div>
          </div>

          <div class="header-panel-content">
            <ClientOnly>
              <div class="gacha-stats">
                <!-- 概率峰值 -->
                <div class="gacha-stat-row">
                  <span class="stat-label">概率峰值:</span>
                  <span class="stat-value highlight">
                    第
                    <CountTo
                      class="count-text"
                      :decimals="0"
                      :duration="1500"
                      :end-val="animatedPeakInfo.n"
                      :start-val="0"
                    />
                    抽 (
                    <CountTo
                      class="count-text"
                      :decimals="2"
                      :duration="1500"
                      :end-val="animatedPeakInfo.chance"
                      :start-val="0"
                    />
                    %)
                  </span>
                </div>

                <!-- 数学期望 -->
                <div class="gacha-stat-row">
                  <span class="stat-label">数学期望 (平均出货):</span>
                  <span class="stat-value primary">
                    <CountTo
                      class="count-text"
                      :decimals="2"
                      :duration="1500"
                      :end-val="expectationResult.average"
                      :start-val="0"
                    />
                    抽
                  </span>
                </div>

                <!-- 综合出率 -->
                <div class="gacha-stat-row">
                  <span class="stat-label">综合出率:</span>
                  <span class="stat-value">
                    <CountTo
                      class="count-text"
                      :decimals="2"
                      :duration="1500"
                      :end-val="expectationResult.overallRate"
                      :start-val="0"
                    />%
                  </span>
                </div>
              </div>
            </ClientOnly>
          </div>
        </div>

        <!-- 视图内容区域 -->
        <div class="content-area">
          <!-- 1. 曲线图视图 -->
          <div v-show="viewType === 'chart'" ref="chartRef" class="echarts-canvas"></div>

          <!-- 2. 数据表视图 -->
          <div v-show="viewType === 'table'" class="data-table-wrapper">
            <table class="gacha-table">
              <thead>
                <tr>
                  <th>抽数 (n)</th>
                  <th>当前面板概率</th>
                  <th>恰好在此抽出金概率 P(n)</th>
                  <th>累积未中概率</th>
                  <th>期望贡献 (n × P)</th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="row in expectationResult.detailList"
                  :key="row.n"
                  :class="{
                    'highlight-row':
                      row.n === Math.round(expectationResult.average) || row.n === 80,
                  }"
                >
                  <td>
                    <strong>{{ row.n }}</strong>
                    <span v-if="row.n === Math.round(expectationResult.average)" class="badge"
                      >期望附近</span
                    >
                    <span v-if="row.n === 80" class="badge">小保底</span>
                  </td>
                  <td>{{ numberRound(row.rate * 100, 2) }}%</td>
                  <td class="prob-cell">{{ numberRound(row.exactChance * 100, 4) }}%</td>
                  <td class="dim-text">{{ numberRound(row.cumulativeFail * 100, 4) }}%</td>
                  <td>{{ numberRound(row.contribution, 6) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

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
import type { EChartsOption } from 'echarts';
import { type GachaCategory, getPoolType } from '#shared/utils/gameData/gacha';
import { numberRound } from '#shared/utils/numberUtil';
import { computed, defineAsyncComponent, onMounted, reactive, ref, watch } from 'vue';
import { UcApiError } from '@/app/composables/useUserCenter';
import debugGachaData from '@/custom/core/gacha-analysis-example.json';

import { findPool, loadMissingGachaPools, matchGachaUp } from '@/custom/core/gacha-pool-info';

const CountTo = defineAsyncComponent(() => import('vue3-count-to').then((m) => m.CountTo));
let echartsInstance: any = null;

const { t } = useI18n();
/** UserCenter 会话状态与寻访记录接口 */
const {
  isLoggedIn,
  openLoginDialog,
  createEfPoolRecordTask,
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
const userNickName = ref('');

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

// 角色频次切换（默认全部角色，点击切换为仅六星）
const freqMode = ref<'all' | 'sixStar'>('all');

const characterRecords = ref<GachaRecord[]>([]);
const weaponRecords = ref<GachaRecord[]>([]);

function isAnalysisRecord(record: GachaRecord) {
  return record.rarity !== 0 && !!record.charName?.trim() && record.charName !== '寻访情报书';
}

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
  timestamp: string | number;
  fiveStars?: string[];
}

function safeTimestamp(ts: string | number): number {
  if (typeof ts === 'number') return ts;
  const num = Number(ts);
  if (Number.isNaN(num)) return num;
  return new Date(ts).getTime();
}

const DISPLAY_NAMES: Record<GachaCategory, string> = {
  limited: '限定寻访',
  rerun: '重构寻访',
  joint: '联合寻访',
  permanent: '常驻寻访',
  weapon: '武库申领',
};

const extraUpIds = reactive(new Map<string, string[]>());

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
    if (!taskId) throw new Error('获取任务ID失败');

    // Step 2: 轮询任务状态
    let roleId = '';
    for (let i = 0; i < 30; i++) {
      await new Promise((res) => setTimeout(res, 2000));
      try {
        const taskResult = await checkEfPoolRecordTask(taskId);
        roleId = taskResult.roleId;
        if (taskResult.nickName) {
          userNickName.value = taskResult.nickName;
        }
        break;
      } catch (error) {
        // 10003 表示任务尚未完成，继续轮询；其余错误直接中止
        if (error instanceof UcApiError && error.code === 10_003) continue;
        throw error;
      }
    }
    if (!roleId) throw new Error('任务处理超时');

    // Step 3: 按角色读取寻访记录并分流处理
    const recordData = await fetchEfPoolRecords(roleId);
    if (!recordData) throw new Error('返回数据无效');

    const rawChar = recordData.characterPoolRecord || [];
    const rawWep = recordData.weaponPoolRecord || [];

    // 标准化新抓取的数据
    const newCharRecords = rawChar.map((item: any) => normalizeRecord(item, false));
    const newWepRecords = rawWep.map((item: any) => normalizeRecord(item, true));

    // Step 4: 加载并合并缓存 (针对不同类型分别去重合并)
    const cachedData = loadCachedRecords(roleId);
    // 注意：这里的 cachedData 结构应修改为 { chars: GachaRecord[], weps: GachaRecord[] }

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
    console.error('分析失败:', error);
    // 会话失效时清理后引导重新登录
    if (error instanceof UcApiError && (error.code === 80_001 || error.code === 80_002)) {
      openLoginDialog();
    }
    collectError.value = error.message || '网络错误';
  } finally {
    isSubmitting.value = false;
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

function loadCachedRecords(roleId: string): { chars: GachaRecord[]; weps: GachaRecord[] } {
  const CACHE_KEY = 'endfield_gacha_records_v2';
  const localData = localStorage.getItem(CACHE_KEY);
  if (!localData) return { chars: [], weps: [] };

  try {
    const parsed = JSON.parse(localData);
    const userData = parsed[roleId] || {};
    // 确保返回的是分流后的对象结构
    return {
      chars: Array.isArray(userData.chars) ? userData.chars : [],
      weps: Array.isArray(userData.weps) ? userData.weps : [],
    };
  } catch {
    return { chars: [], weps: [] };
  }
}

// 保存记录到 localStorage
function saveRecordsToCache(roleId: string, data: { chars: GachaRecord[]; weps: GachaRecord[] }) {
  const CACHE_KEY = 'endfield_gacha_records_v2';
  const LAST_ROLE_ID_KEY = 'endfield_last_role_id';
  try {
    const localData = localStorage.getItem(CACHE_KEY);
    const allData = localData ? JSON.parse(localData) : {};

    // 存入分流后的结构
    allData[roleId] = {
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
    gachaTs: item.gachaTs ?? Date.now(),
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
  const lastRoleId = localStorage.getItem(LAST_ROLE_ID_KEY);

  if (lastRoleId) {
    const cached = loadCachedRecords(lastRoleId);
    // 只有当存在任意记录时才进入分析页
    if (cached.chars.length > 0 || cached.weps.length > 0) {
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
  viewMode.value = 'collect';
  inputCredential.value = '';
}

// 确认并清除缓存
function confirmClearCache() {
  if (confirm('⚠️ 确定要删除所有本地抽卡记录吗？')) {
    localStorage.removeItem(CACHE_KEY);
    localStorage.removeItem(LAST_ROLE_ID_KEY);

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
            timestamp: record.gachaTs,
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
          timestamp: record.gachaTs,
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
          timestamp: firstInPool?.gachaTs || Date.now(),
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
            timestamp: last.gachaTs,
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
      upNames?: string[];
      total: number;
      records: SixStarEntry[];
    }
  >();
  for (const record of sixStarRecordsWithCount.value) {
    if (getPoolType(record) !== selectedPool.value) continue;
    const { poolId, poolName } = record;
    let group = groups.get(poolId);
    if (!group) {
      group = { poolId, poolName, upNames: findPool(record)?.upNames, total: 0, records: [] };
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
const paginatedPoolGroup = computed(() => {
  const start = (poolPage.value - 1) * poolPageSize;
  return currentPoolGroup.value.slice(start, start + poolPageSize);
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
  const map: Record<string, { count: number; ratio: number }> = {};
  for (const r of [...analysisCharacterRecords.value, ...analysisWeaponRecords.value]) {
    if (!map[r.poolName]) {
      map[r.poolName] = { count: 0, ratio: 0 };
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

const topCharacters = computed(() => {
  const freq: Record<string, number> = {};

  for (const r of realSixStarRecords.value) {
    const type = getPoolType(r);
    if (type === 'weapon') continue;

    freq[r.character] = (freq[r.character] || 0) + 1;
  }

  return Object.entries(freq)
    .map(([name, times]) => ({ name, times }))
    .toSorted((a, b) => b.times - a.times)
    .slice(0, 3);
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

// 全部角色抽取频次（六星 + 五星合并，top5）
const allCharFrequency = computed(() => {
  const freq: Record<string, number> = {};
  const nameMap = charIdToName.value;

  // 六星角色
  for (const r of realSixStarRecords.value) {
    const type = getPoolType(r);
    if (type === 'weapon') continue;
    freq[r.character] = (freq[r.character] || 0) + 1;
  }

  // 五星角色（将 charId 解析为角色名；与六星部分一致，跳过武器池）
  for (const r of sixStarRecordsWithCount.value) {
    if (!r.fiveStars || r.fiveStars.length === 0) continue;
    if (getPoolType(r) === 'weapon') continue;
    for (const charId of r.fiveStars) {
      const displayName = nameMap.get(charId) || charId;
      freq[displayName] = (freq[displayName] || 0) + 1;
    }
  }

  return Object.entries(freq)
    .map(([name, count]) => ({ name, count }))
    .toSorted((a, b) => b.count - a.count)
    .slice(0, 5);
});

// ========== 特色抽卡 Tag 计算逻辑 ==========
interface GachaTag {
  name: string;
  type: 'lucky' | 'normal' | 'unlucky';
}

// 计算特色抽卡标签
const gachaTags = computed(() => {
  const tags: GachaTag[] = [];
  const realSixStars = realSixStarRecords.value;
  const graduateAverage = poolSummary.value.limited.average ?? 0;
  // 2. 添加平均出货数对应的等级标签
  if (graduateAverage > 0) {
    if (graduateAverage <= 40) {
      tags.push({ name: '至尊欧皇', type: 'lucky' });
    } else if (graduateAverage <= 65) {
      tags.push({ name: '欧皇', type: 'lucky' });
    } else if (graduateAverage <= 85) {
      tags.push({ name: '路过的欧洲人', type: 'lucky' });
    } else if (graduateAverage <= 105) {
      tags.push({ name: '小非酋', type: 'unlucky' });
    } else {
      tags.push({ name: '血统纯正的非酋', type: 'unlucky' });
    }
  }

  // 1. 统计十连内多金标签（十连双金/三金）
  const sortedByTime = realSixStars
    .filter((r) => !r.isFree)
    .toSorted((a, b) => {
      const tsA = safeTimestamp(a.timestamp);
      const tsB = safeTimestamp(b.timestamp);
      return tsA - tsB;
    });

  for (let i = 0; i < sortedByTime.length; i++) {
    const current = sortedByTime[i]!;
    let multiCount = 1; // 至少1个六星
    let totalPullsInRange = current.count;

    // 检查后续的六星是否在当前六星的10抽范围内
    for (let j = i + 1; j < sortedByTime.length; j++) {
      const next = sortedByTime[j]!;
      if (next.poolId !== current.poolId) break;
      totalPullsInRange += next.count;

      if (totalPullsInRange <= 10) {
        multiCount++;
      } else {
        break;
      }
    }

    // 添加对应标签（只添加一次，避免重复）
    if (multiCount === 2 && !tags.some((t) => t.name === '十连双金' || t.name === '十连三金')) {
      tags.push({ name: '十连双金', type: 'lucky' });
    } else if (multiCount >= 3 && !tags.some((t) => t.name === '十连三金')) {
      tags.push({ name: '十连三金', type: 'lucky' });
      // 有三金就移除已有的双金标签
      const duplicateIndex = tags.findIndex((t) => t.name === '十连双金');
      if (duplicateIndex !== -1) {
        tags.splice(duplicateIndex, 1);
      }
    }
  }

  // 不同寻访类型分开统计连中，联合寻访不判定个人目标。
  const streaks = new Map<GachaCategory, number>();
  for (const record of realSixStars) {
    const type = getPoolType(record);
    if (type === 'joint' || type === 'permanent') continue;
    const streak = isOnBanner(record) ? (streaks.get(type) ?? 0) + 1 : 0;
    if (streak >= 3) {
      tags.push({ name: '三连不歪', type: 'lucky' });
      break;
    }
    streaks.set(type, streak);
  }

  // 3. 单抽出金
  if (
    realSixStars.some((r) => !r.isFree && r.count === 1) &&
    !tags.some((t) => t.name === '单抽出金')
  ) {
    tags.push({ name: '单抽出金', type: 'lucky' });
  }

  // 4. 八十连保底
  if (
    realSixStars.some((r) => getPoolType(r) === 'limited' && r.count >= 80) &&
    !tags.some((t) => t.name === '八十连保底')
  ) {
    tags.push({ name: '小保底吃满', type: 'unlucky' });
  }

  // 5. 全勤不歪
  const limitedSixStars = realSixStars.filter((r) => getPoolType(r) === 'limited');
  if (
    limitedSixStars.length > 0 &&
    limitedSixStars.every((r) => isOnBanner(r)) &&
    !tags.some((t) => t.name === '全勤不歪')
  ) {
    tags.push({ name: '全勤不歪', type: 'lucky' });
  }

  return tags;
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

// 1. 判断虚拟记录的辅助函数
function isVirtualRecord(record: SixStarEntry) {
  return record.charId === 'padded' || record.charId === 'free_bundle';
}
/**
 * 核心逻辑：获取显示所需的“恰好在这一抽才出金”的全局概率
 */
function getProbabilityInfo(current: SixStarEntry, _allInGroup: SixStarEntry[]) {
  if (isVirtualRecord(current) || current.isFree) return null;

  const pullCount = current.count; // 当前出金时显示的垫抽数 (1-80)

  // --- 第一步：计算“前 N-1 抽都没出金”的累积概率 ---
  let probabilityOfNotPullingBefore = 1;

  for (let i = 1; i < pullCount; i++) {
    let rateAtI = 0.008; // 基础 0.8%
    if (i >= 80) {
      rateAtI = 1;
    } else if (i > 65) {
      rateAtI = 0.008 + (i - 65) * 0.05;
    }
    probabilityOfNotPullingBefore *= 1 - Math.min(rateAtI, 1);
  }

  // --- 第二步：计算“第 N 抽刚好出金”的即时概率 ---
  let rateAtCurrent = 0.008;
  if (pullCount >= 80) {
    rateAtCurrent = 1;
  } else if (pullCount > 65) {
    rateAtCurrent = 0.008 + (pullCount - 65) * 0.05;
  }
  rateAtCurrent = Math.min(rateAtCurrent, 1);

  // --- 第三步：组合最终概率 ---
  // P = (前N-1抽没出) * (这一抽中了) * (50% 歪或不歪)
  const chanceOfExactPull = probabilityOfNotPullingBefore * rateAtCurrent * 0.5;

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
  return (count / 80) * 95;
}

// 返回用于样式的状态标识
function getBarType(record: SixStarEntry): string {
  if (isOnBanner(record)) {
    return 'gacha-on-banner';
  }
  if (record.count <= 10) {
    return 'gacha-lucky';
  }
  if (record.count > 10 && record.count <= 50) {
    return 'gacha-normal';
  }
  if (record.count > 50) {
    return 'gacha-unlucky';
  }
  if (isOffPool(record)) {
    if (record.count > 70) {
      return 'gacha-unlucky';
    } else {
      return 'gacha-normal';
    }
  }

  return 'default';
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
    const localRaw = localStorage.getItem(CACHE_KEY);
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

// 获取用户uid
const displayUid = computed(() => {
  const firstRecord = characterRecords.value[0] || weaponRecords.value[0];
  return firstRecord?.uid || '未知';
});

const chartRef = ref<HTMLElement | null>(null);
let myChart: any = null;
const viewType = ref<'chart' | 'table'>('chart'); // 默认显示图表

// ================= 核心算法：计算分布与期望 =================
const probabilityData = computed(() => {
  const xAxis: number[] = [];
  const probValues: number[] = [];

  let pNotPullingBefore = 1;
  const BASE_RATE = 0.008;
  const SOFT_PITY_START = 65;
  const RATE_INCREMENT = 0.05;
  const HARD_PITY = 80;

  for (let n = 1; n <= HARD_PITY; n++) {
    xAxis.push(n);

    let rateAtN = BASE_RATE;

    if (n > SOFT_PITY_START && n < HARD_PITY) {
      rateAtN = BASE_RATE + (n - SOFT_PITY_START) * RATE_INCREMENT;
    }

    if (n === HARD_PITY) {
      rateAtN = 1;
    } else {
      rateAtN = Math.min(rateAtN, 1);
    }

    const exactChance = pNotPullingBefore * rateAtN;

    probValues.push(exactChance * 100);

    pNotPullingBefore *= 1 - rateAtN;

    if (rateAtN >= 1 || pNotPullingBefore < 1e-9) {
      break;
    }
  }

  return { xAxis, probValues };
});

// 计算峰值
const peakInfo = computed(() => {
  const { probValues } = probabilityData.value;
  if (probValues.length === 0) return { n: 0, chance: 0 };
  const maxVal = Math.max(...probValues);
  const index = probValues.indexOf(maxVal);
  return { n: index + 1, chance: maxVal };
});

const animatedPeakInfo = computed(() => peakInfo.value);

const expectationResult = computed(() => {
  let expectedValue = 0;
  const detailList: Array<{
    n: number;
    rate: number;
    exactChance: number;
    cumulativeFail: number;
    contribution: number;
  }> = [];

  let pNotPullingBefore = 1;
  const BASE_RATE = 0.008;
  const SOFT_PITY_START = 65;
  const RATE_INCREMENT = 0.05;
  const HARD_PITY = 80;

  for (let n = 1; n <= HARD_PITY; n++) {
    let rateAtN = BASE_RATE;

    if (n > SOFT_PITY_START && n < HARD_PITY) {
      rateAtN = BASE_RATE + (n - SOFT_PITY_START) * RATE_INCREMENT;
    }

    if (n === HARD_PITY) {
      rateAtN = 1;
    } else {
      rateAtN = Math.min(rateAtN, 1);
    }

    const exactChance = pNotPullingBefore * rateAtN;
    const contribution = n * exactChance;

    expectedValue += contribution;

    if (n <= 80 || exactChance > 0.0001) {
      detailList.push({
        n,
        rate: rateAtN,
        exactChance,
        cumulativeFail: pNotPullingBefore * (1 - rateAtN),
        contribution,
      });
    }

    pNotPullingBefore *= 1 - rateAtN;

    if (rateAtN >= 1 || pNotPullingBefore < 1e-9) {
      break;
    }
  }

  // 期望值
  const overallRate = expectedValue > 0 ? (1 / expectedValue) * 100 : 0;

  return {
    average: expectedValue,
    overallRate,
    detailList,
  };
});

// 导入后才会挂载图表，切回导入页时同步释放。
watch(
  chartRef,
  async (element, _, onCleanup) => {
    if (!element) return;
    let disposed = false;
    const observer = new ResizeObserver(() => myChart?.resize());
    onCleanup(() => {
      disposed = true;
      observer.disconnect();
      myChart?.dispose();
      myChart = null;
    });
    echartsInstance ??= await import('echarts');
    if (disposed) return;
    myChart = echartsInstance.init(element);
    observer.observe(element);
    renderChart();
  },
  { flush: 'post' },
);

function renderChart() {
  if (!myChart || !echartsInstance) return;
  const data = probabilityData.value;

  const option: EChartsOption = {
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(0,0,0,0.8)',
      borderColor: '#444',
      textStyle: { color: '#fff' },
      formatter: (params: any) => {
        const n = params[0].name;
        const val = params[0].data as number;
        return `<b>第 ${n} 抽</b><br/>出金概率: <b>${numberRound(val, 4)}%</b>`;
      },
    },
    grid: { left: '3%', right: '4%', bottom: '10%', containLabel: true },
    xAxis: {
      type: 'category',
      name: '抽数',
      data: data.xAxis,
      axisLine: { lineStyle: { color: '#666' } },
      axisLabel: { color: '#aaa' },
    },
    yAxis: {
      type: 'value',
      name: '概率 (%)',
      splitLine: { lineStyle: { color: '#333' } },
      axisLabel: { color: '#aaa' },
    },
    series: [
      {
        name: '出金概率',
        type: 'line',
        data: data.probValues,
        smooth: true,
        symbol: 'circle',
        symbolSize: 4,
        lineStyle: { color: '#f1c40f', width: 3 },
        itemStyle: { color: '#f1c40f' },
        areaStyle: {
          color: new (echartsInstance as any).graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(241, 196, 15, 0.3)' },
            { offset: 1, color: 'transparent' },
          ]),
        },
      },
    ],
  };

  myChart.setOption(option, true);
}
</script>

<style scoped>
@import 'assets/css/gacha-analysis.css';
</style>
