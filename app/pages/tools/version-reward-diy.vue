<script setup lang="ts">
import type { Reward } from '#shared/types/gacha-calculator';
import { dateFormat } from '#shared/utils/dateUtil';
import { getGachaWalletIconUrl } from '#shared/utils/gacha-calculator';
import { numberFloor, numberRound } from '#shared/utils/numberUtil';

import { useElementSize } from '@vueuse/core';
import { computed, onMounted, ref, watch } from 'vue';
import SklandRewardPoster from '@/app/components/tools/SklandRewardPoster.vue';
import {
  currentVersionReward,
  currentVersionRewardTotal,
  getVersionReward,
  versionTable,
} from '@/custom/core/gacha/versionReward';

usePageSeo({
  title: '版本资源作图 - 终末地一图流',
  description: '自定义版本资源统计图内容、KV 与展示文案，导出《明日方舟：终末地》版本奖励汇总图。',
});

// 长图按段落展示，森空岛首图按语义分行。
const rewardNotes = [
  [
    '数据由攒抽计算器自动生成，非当前版本完整奖励数据，',
    '以往期版本经验来看版本末总结会再多5到10抽',
  ],
  [
    '抽卡资源以实际发放为准，本图片时效性较低，',
    '攒抽计算器将会持续修订更新资源，可能有错漏资源，欢迎反馈',
  ],
  ['通行证循环等级获得的合成玉与保障配额交易未计入，', '可在攒抽计算器上根据个人情况自行调整'],
] as const;

const summaryResources = [
  { key: 'originiumRecharge', name: '衍质源石' },
  { key: 'diamond', name: '嵌晶玉' },
  { key: 'ticketgachaStandardSingle', name: '基础凭证' },
  { key: 'ticketgachaSpecialSingle', name: '特许凭证' },
  { key: 'ticketgachaLimitedSingle', name: '限时凭证' },
] as const;

const currentVersion = ref(versionTable.at(-1)!);
getVersionReward(currentVersion.value);

/** 控制台版本下拉框当前选中的版本名称 */
const selectedVersionName = ref(currentVersion.value.version);
const sklandOpen = ref(false);

/**
 * 切换当前展示版本
 * 更新当前版本、重新生成该版本奖励数据，并按新数据量重置绘图区高度
 * @param versionName 目标版本名称
 */
function handleVersionChange(versionName: string) {
  const target = versionTable.find((item) => item.version === versionName);
  if (!target) {
    return;
  }
  currentVersion.value = target;
  getVersionReward(target);
  controlPanel.value.rewardItemGroupHeight = getDefaultRewardItemGroupHeight();
}

const rewardItemGroupHeightMin = 800;
const rewardItemGroupHeightMax = 2600;
const rewardItemGroupHeightStep = 20;
const rewardItemGroupAutoHeightPadding = 50;

/** 单个奖励项 / 模块标题的基础间距：内容 64px + 下间距 12px，与 CSS 保持一致 */
const rewardItemGroupBlockPitch = 76;

/** 开启“显示奖励日期”后，奖励项额外增加的一行日期高度 */
const rewardItemGroupDatePitch = 24;

/** 奖励项区域的列数，与 CSS 的 columns: 2 保持一致 */
const rewardItemGroupColumnCount = 2;

/**
 * 计算奖励项区域的“自动高度”
 * 该区域是固定高度的双栏（columns）布局且 column-fill: auto，内容会先填满第一栏再流入第二栏，
 * 按“内容总高 / 列数”估算基础高度，再为自动布局预留额外空间。
 * @returns 自动高度（px），对齐到步进值并限制在 min/max 之间
 */
function getDefaultRewardItemGroupHeight() {
  const itemCount = currentVersionReward.value.length;
  const titleCount = Object.keys(groupedRewards.value).length;
  const itemHeight = rewardItemGroupBlockPitch + (showDates.value ? rewardItemGroupDatePitch : 0);
  // 模块标题始终为固定高度，奖励项在显示日期时更高
  const totalHeight = itemCount * itemHeight + titleCount * rewardItemGroupBlockPitch;
  const columnHeight = Math.ceil(totalHeight / rewardItemGroupColumnCount);
  const steppedHeight =
    Math.ceil(columnHeight / rewardItemGroupHeightStep) * rewardItemGroupHeightStep;
  const baseHeight = Math.max(rewardItemGroupHeightMin, steppedHeight);
  return Math.min(rewardItemGroupHeightMax, baseHeight + rewardItemGroupAutoHeightPadding);
}

/**
 * 生成 #rewards-area 的动态背景样式
 * 根据 currentVersion.primaryColor 动态设置渐变的第二个颜色
 */
const rewardsAreaStyle = computed(() => {
  const secondColor = currentVersion.value.primaryColor || 'rgba(87, 224, 210, 1)';
  return {
    background: `linear-gradient(
      to bottom,
      rgba(255, 250, 0, 0) 0%,
      ${secondColor} ${controlPanel.value.kvImage ? 200 : 65}px,
      rgba(216, 216, 216, 0.8) 720px,
      rgba(216, 216, 216, 0)
    )`,
  };
});

/**
 * 生成 #version-reward-footer 的动态背景样式
 * 根据 currentVersion.primaryColor 和 currentVersion.colorOpacity 动态设置渐变
 */
const footerStyle = computed(() => {
  const primaryColor = currentVersion.value.primaryColor || 'rgba(121, 13, 26, 1)';
  const opacityColor = currentVersion.value.colorOpacity || 'rgba(121, 13, 26, 0.3)';
  return {
    background: `linear-gradient(to right, ${primaryColor}, ${opacityColor})`,
  };
});

/**
 * 模块 -> 顶层分组 映射
 * 归并为 日常 / 版本活动 / 地区探索 / 任务，未配置的模块自动归入“其他”
 */
const moduleGroupMap: Record<string, string> = {
  日常: '日常',
  版本活动: '版本活动',
  常驻活动: '版本活动',
  干员叙事: '版本活动',
  地区探索: '地区探索',
  地区建设: '地区探索',
  地区探索与建设: '地区探索',
  主线任务: '任务',
  重要任务: '任务',
  次要任务: '任务',
  支线任务: '任务',
};

/**
 * 顶层分组显示顺序，按数组顺序排列
 */
const moduleGroupOrder = ['日常', '版本活动', '地区探索', '任务', '其他'];

/**
 * 模块展示顺序（组内排序用）
 * 按数组顺序排列，未列出的模块自动追加到末尾
 */
const moduleOrder = ref(['日常', '版本活动', '地区探索', '任务', '其他']);

/**
 * 按顶层分组归并 currentVersionReward，并按 moduleGroupOrder 排序
 * 组内按 moduleOrder 顺序排列，未配置的模块自动追加到末尾
 */
const groupedRewards = computed(() => {
  const groups: Record<string, Reward[]> = {};
  for (const reward of currentVersionReward.value) {
    const group = moduleGroupMap[reward.module || '其他'] || '其他';
    if (!groups[group]) {
      groups[group] = [];
    }
    groups[group]!.push(reward);
  }

  // 预构建 module -> 排序下标 映射，供组内排序使用
  const moduleIndexMap = new Map(moduleOrder.value.map((module, index) => [module, index]));
  const getModuleIndex = (module: string): number =>
    moduleIndexMap.get(module) ?? moduleOrder.value.length;

  const sorted: Record<string, Reward[]> = {};
  for (const key of moduleGroupOrder) {
    const groupRewards = groups[key];
    if (groupRewards) {
      sorted[key] = groupRewards.toSorted(
        (a, b) => getModuleIndex(a.module || '其他') - getModuleIndex(b.module || '其他'),
      );
    }
  }
  for (const key of Object.keys(groups)) {
    if (!moduleGroupOrder.includes(key)) {
      const groupRewards = groups[key];
      if (groupRewards) {
        sorted[key] = groupRewards;
      }
    }
  }
  return sorted;
});

/** 是否在奖励项中显示开始和结束日期 */
const showDates = ref(false);

/** 是否在模块名称下方显示该模块的限定抽卡数（侧边控制） */
const showModuleLimitedPulls = ref(false);

/** 是否隐藏页脚的「信息发布」行（侧边控制，默认隐藏） */
const hideInfoPublish = ref(true);

/**
 * 统计各顶层分组（模块）的限定抽卡数
 * 限定抽卡 = 特许寻访 + 限时寻访 + 衍质源石折算 + 合成玉折算（不含标准寻访）
 * 折算口径与攒抽计算器一致：衍质源石 75/500，合成玉 1/500
 * @returns 以模块名称为键、限定抽卡数为值的映射
 */
const moduleLimitedPulls = computed<Record<string, number>>(() => {
  const result: Record<string, number> = {};
  for (const [module, rewards] of Object.entries(groupedRewards.value)) {
    const pulls = rewards.reduce((sum, reward) => {
      const content = reward.content;
      return (
        sum +
        content.ticketgachaSpecialSingle +
        content.ticketgachaLimitedSingle +
        (content.originiumRecharge * 75) / 500 +
        content.diamond / 500
      );
    }, 0);
    result[module] = numberFloor(pulls, 0);
  }
  return result;
});

/**
 * 格式化奖励日期为 yyyy-MM-dd 格式
 * @param date 日期（Date 或 string）
 * @returns yyyy-MM-dd 格式的日期字符串
 */
function formatRewardDate(date: string | Date): string {
  return dateFormat(date, 'yyyy-MM-dd');
}

// 控制台数据 - 初始化时使用默认图片
const controlPanel = ref({
  title: '版本资源估算',
  updateDate: dateFormat(new Date()),
  otherInfo: '施工中，非版本完整资源，部分资源为保守估算，仅供参考',
  kvImage: '',
  rewardItemGroupHeight: getDefaultRewardItemGroupHeight(),
});

// 自定义头图优先，未公布主视觉的版本沿用原先的 1.1 头图。
const kvRetry = ref(0);
const defaultKv = computed(() => {
  const url = currentVersion.value.kvImage ?? versionTable[1]!.kvImage!;
  return kvRetry.value ? `${url}?retry=${kvRetry.value}` : url;
});
watch(currentVersion, () => {
  kvRetry.value = 0;
  kvFailed.value = false;
});
const kvFailed = ref(false);

function resetKvImage() {
  controlPanel.value.kvImage = '';
  safeStorage.removeItem('version-reward-kv-image');
}

const rewardItemGroupStyle = computed(() => ({
  height: `${controlPanel.value.rewardItemGroupHeight}px`,
}));

// 组件挂载时从localStorage读取保存的数据
onMounted(() => {
  const image = safeStorage.getItem('version-reward-kv-image');
  const title = safeStorage.getItem('version-reward-title');
  const info = safeStorage.getItem('version-reward-other-info');
  if (image) controlPanel.value.kvImage = image;
  if (title) controlPanel.value.title = title;
  if (info) controlPanel.value.otherInfo = info;
});

watch(
  () => controlPanel.value.title,
  (value) => safeStorage.setItem('version-reward-title', value),
);
watch(
  () => controlPanel.value.otherInfo,
  (value) => safeStorage.setItem('version-reward-other-info', value),
);

function resetRewardItemGroupHeight() {
  controlPanel.value.rewardItemGroupHeight = getDefaultRewardItemGroupHeight();
}

/** 左侧绘图区 DOM 引用，供图片导出使用 */
const canvasAreaRef = ref<HTMLElement | null>(null);

// 只缩放预览外层，保留海报内部 1080px 的排版尺寸。
const previewRef = ref<HTMLElement | null>(null);
const { width: previewWidth } = useElementSize(previewRef);
const { height: posterHeight } = useElementSize(canvasAreaRef);
const previewScale = computed(() => Math.min(1, previewWidth.value / 1080));

/** 是否正在导出图片，用于禁用按钮并显示提示文案 */
const isExporting = ref(false);
const settingsOpen = ref(false);

/**
 * 将左侧绘图区导出为 PNG 图片并触发下载
 * 使用 html2canvas 按设备像素比放大截图，再通过临时 <a> 触发浏览器下载
 */
async function exportCanvasAsImage() {
  const element = canvasAreaRef.value;
  if (!element || isExporting.value) {
    return;
  }
  const cover = element.querySelector<HTMLImageElement>('.default-kv img');
  if (cover && !cover.naturalWidth) {
    alert(
      kvFailed.value
        ? '版本头图加载失败，请在海报设置中重试或上传本地图片。'
        : '头图正在加载，请稍后再导出。',
    );
    return;
  }
  isExporting.value = true;
  try {
    const { default: html2canvas } = await import('html2canvas');
    const canvas = await html2canvas(element, {
      // 允许截取跨域图片（头图、资源图标等）
      allowTaint: false,
      onclone(doc) {
        const frame = doc.querySelector<HTMLElement>('.preview-frame');
        if (frame) {
          frame.style.overflow = 'visible';
          frame.style.height = 'auto';
          frame.style.width = '1080px';
        }
        doc.querySelector<HTMLElement>('.poster-scale')?.style.setProperty('transform', 'none');
      },
      backgroundColor: '#ffffff',
      imageTimeout: 20_000,
      logging: false,
      scale: window.devicePixelRatio || 1,
      useCORS: true,
    });
    const dataUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.download = `版本资源作图-${currentVersion.value.version}-${dateFormat(new Date(), 'yyyyMMdd')}.png`;
    link.href = dataUrl;
    link.click();
  } catch (error) {
    console.error('导出图片失败:', error);
    alert('导出图片失败，请重试。');
  } finally {
    isExporting.value = false;
  }
}

// 图片上传处理
function handleImageUpload(event: Event) {
  console.log('=== handleImageUpload 开始执行 ===');
  const target = event.target as HTMLInputElement;
  const file = target.files?.[0];
  console.log('选择的文件:', file);

  if (file) {
    console.log('文件名:', file.name, '原始文件大小:', file.size);

    // 创建Canvas压缩图片
    const img = new Image();
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    img.addEventListener('load', () => {
      console.log('图片加载成功，开始压缩');
      console.log('原始图片尺寸:', img.width, 'x', img.height);

      // 设置最大宽度和高度
      const maxWidth = 1920;
      const maxHeight = 1080;

      let width = img.width;
      let height = img.height;

      // 计算缩放比例
      if (width > maxWidth || height > maxHeight) {
        const ratio = Math.min(maxWidth / width, maxHeight / height);
        width = width * ratio;
        height = height * ratio;
        console.log('缩放后的尺寸:', width, 'x', height);
      }

      canvas.width = width;
      canvas.height = height;

      // 绘制并压缩
      ctx?.drawImage(img, 0, 0, width, height);

      // 压缩为JPEG，质量0.7
      const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.7);
      console.log(
        '压缩后数据长度:',
        compressedDataUrl.length,
        '约',
        numberRound(compressedDataUrl.length / 1024 / 1024, 2),
        'MB',
      );

      controlPanel.value.kvImage = compressedDataUrl;

      // 保存到localStorage
      try {
        localStorage.setItem('version-reward-kv-image', compressedDataUrl);
        console.log('✓ 图片已成功保存到localStorage');

        // 验证保存是否成功
        const saved = localStorage.getItem('version-reward-kv-image');
        console.log('验证保存:', saved ? '成功' : '失败');
        if (saved) {
          console.log('保存的数据长度:', saved.length);
        }
      } catch (error: any) {
        console.error('✗ 保存图片到localStorage失败:', error.message);

        // 如果压缩后还是太大，尝试更低的压缩率
        if (error.name === 'QuotaExceededError') {
          console.log('尝试更低的压缩率（0.5）...');
          try {
            const lowerQuality = canvas.toDataURL('image/jpeg', 0.5);
            console.log(
              '更低保真压缩后数据长度:',
              lowerQuality.length,
              '约',
              numberRound(lowerQuality.length / 1024 / 1024, 2),
              'MB',
            );
            localStorage.setItem('version-reward-kv-image', lowerQuality);
            console.log('✓ 图片已保存到localStorage（低质量）');
            controlPanel.value.kvImage = lowerQuality;
          } catch (error: any) {
            console.error('✗ 低质量压缩也失败了:', error.message);
            alert('图片太大，无法保存到localStorage。请使用小于2MB的图片。');
          }
        }
      }
    });

    img.addEventListener('error', () => {
      console.error('图片加载失败');
      alert('图片加载失败，请尝试其他图片。');
    });

    img.src = URL.createObjectURL(file);
  } else {
    console.log('没有选择文件');
  }
  console.log('=== handleImageUpload 执行结束 ===');
}
</script>

<template>
  <div class="version-reward-diy-container">
    <section class="preview-pane">
      <div class="pane-title">
        <h2>海报预览</h2>
        <span class="preview-size"
          >1080 × {{ Math.round(posterHeight) }} px · {{ Math.round(previewScale * 100) }}%</span
        >
        <button id="open-poster-settings" class="settings-button" type="button">
          <v-icon icon="mdi-tune-variant" size="18" />海报设置
        </button>
        <button class="settings-button" type="button" @click="sklandOpen = true">
          <v-icon icon="mdi-image-multiple-outline" size="18" />森空岛分图
        </button>
        <button
          class="export-button"
          :disabled="isExporting"
          type="button"
          @click="exportCanvasAsImage"
        >
          <v-icon icon="mdi-download" size="18" />
          {{ isExporting ? '导出中…' : '导出图片' }}
        </button>
      </div>
      <SklandRewardPoster
        v-if="sklandOpen"
        :groups="groupedRewards"
        :kv="controlPanel.kvImage || defaultKv"
        :notes="rewardNotes"
        :panel="controlPanel"
        :resources="summaryResources"
        :show-dates="showDates"
        :totals="currentVersionRewardTotal"
        :version="currentVersion"
        @close="sklandOpen = false"
      />
      <div
        ref="previewRef"
        class="preview-frame"
        :style="{ height: posterHeight * previewScale + 'px' }"
      >
        <div class="poster-scale" :style="{ transform: 'scale(' + previewScale + ')' }">
          <div ref="canvasAreaRef" class="canvas-area">
            <!-- 头图 -->
            <img
              v-if="controlPanel.kvImage"
              alt=""
              class="version-reward-bg-kv"
              :src="controlPanel.kvImage"
            />
            <div
              v-else
              class="version-reward-bg-kv default-kv"
              :style="{ backgroundColor: currentVersion.primaryColor }"
            >
              <img
                :key="defaultKv"
                alt=""
                :class="{ 'kv-zoom': currentVersion.kvPosition }"
                crossorigin="anonymous"
                :src="defaultKv"
                @error="kvFailed = true"
                @load="kvFailed = false"
              />
              <div
                :style="{
                  background:
                    'linear-gradient(transparent, ' + currentVersion.primaryColor + ' 52%)',
                }"
              ></div>
            </div>
            <!-- 等高线背景 -->
            <div class="contour-bg">
              <img alt="Map Background" src="/svg/map-bg.svg" />
            </div>
            <!-- 内容区 -->
            <div id="rewards-area" :style="rewardsAreaStyle">
              <div id="title-area">
                <!-- 大标题 -->
                <div class="title-background"></div>
                <div class="title-section">
                  <h1 v-if="controlPanel.title" class="main-title">{{ controlPanel.title }}</h1>
                </div>

                <!-- 版本名称 -->
                <div class="version-section">
                  <h2 class="version-title">{{ currentVersion.version }}</h2>
                </div>

                <!-- 其他文本（更新日期和说明） -->
                <div class="info-section">
                  <div class="info-item">更新日期：{{ controlPanel.updateDate }}</div>
                  <div v-if="controlPanel.otherInfo" class="info-item">
                    {{ controlPanel.otherInfo }}
                  </div>
                </div>
              </div>
              <h2 class="poster-section-title">
                资源汇总
                <small aria-hidden="true">SUMMARY</small>
              </h2>
              <table class="version-reward-result-table">
                <thead>
                  <tr>
                    <th scope="col">资源类型</th>
                    <th v-for="result in currentVersionRewardTotal" :key="result.name" scope="col">
                      {{ result.name }}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="{ key, name } in summaryResources" :key="key">
                    <th scope="row"><img alt="" :src="getGachaWalletIconUrl(key)" />{{ name }}</th>
                    <td v-for="result in currentVersionRewardTotal" :key="result.name">
                      {{ key === 'diamond' ? numberFloor(result[key], 0) : result[key] }}
                    </td>
                  </tr>
                </tbody>
                <tfoot>
                  <tr>
                    <th scope="row">特许抽数</th>
                    <td v-for="result in currentVersionRewardTotal" :key="result.name">
                      {{ numberFloor(result.totalPulls ?? 0).toFixed(2) }}
                    </td>
                  </tr>
                  <tr>
                    <th scope="row">含限时抽数</th>
                    <td v-for="result in currentVersionRewardTotal" :key="result.name">
                      {{
                        numberFloor(
                          (result.totalPulls ?? 0) + result.ticketgachaLimitedSingle,
                        ).toFixed(2)
                      }}
                    </td>
                  </tr>
                </tfoot>
              </table>

              <h2 class="poster-section-title">
                资源明细
                <small aria-hidden="true">DETAILS</small>
              </h2>
              <div
                id="version-reward-item-group"
                class="version-reward-item-group"
                :style="rewardItemGroupStyle"
              >
                <template v-for="(rewards, module) in groupedRewards" :key="module">
                  <!-- 分组标题 -->
                  <div class="version-reward-module-title">
                    <span>{{ module }}</span>
                    <span
                      v-if="showModuleLimitedPulls && moduleLimitedPulls[module]"
                      class="version-reward-module-pulls"
                    >
                      限定 {{ moduleLimitedPulls[module] }} 抽
                    </span>
                  </div>
                  <!-- 分组内的奖励项 -->
                  <div v-for="reward in rewards" :key="reward.id" class="version-reward-item">
                    <div class="version-reward-item-row">
                      <div>
                        <div class="version-reward-item-bar yellow-bar"></div>
                      </div>
                      <div class="version-reward-item-name">{{ reward.name.zh }}</div>
                      <div
                        v-if="reward.content.originiumRecharge > 0"
                        class="version-reward-item-content"
                      >
                        <img
                          alt="衍质源石"
                          class="version-reward-item-icon"
                          src="https://data.akedata.wiki/public/images/assets/beyond/dynamicassets/gameplay/ui/sprites/walleticon/item_originium_recharge.png"
                        />× {{ reward.content.originiumRecharge }}
                      </div>
                      <div v-if="reward.content.diamond > 0" class="version-reward-item-content">
                        <img
                          alt="嵌晶玉"
                          class="version-reward-item-icon"
                          src="https://data.akedata.wiki/public/images/assets/beyond/dynamicassets/gameplay/ui/sprites/walleticon/item_diamond.png"
                        />× {{ numberFloor(reward.content.diamond, 0) }}
                      </div>
                      <div
                        v-if="reward.content.ticketgachaStandardSingle > 0"
                        class="version-reward-item-content"
                      >
                        <img
                          alt="基础寻访凭证"
                          class="version-reward-item-icon"
                          src="https://data.akedata.wiki/public/images/assets/beyond/dynamicassets/gameplay/ui/sprites/walleticon/item_ticketgacha_standard_single.png"
                        />× {{ reward.content.ticketgachaStandardSingle }}
                      </div>
                      <div
                        v-if="reward.content.ticketgachaSpecialSingle > 0"
                        class="version-reward-item-content"
                      >
                        <img
                          alt="特许寻访凭证"
                          class="version-reward-item-icon"
                          src="https://data.akedata.wiki/public/images/assets/beyond/dynamicassets/gameplay/ui/sprites/walleticon/item_ticketgacha_special_single.png"
                        />× {{ reward.content.ticketgachaSpecialSingle }}
                      </div>
                      <div
                        v-if="reward.content.ticketgachaLimitedSingle > 0"
                        class="version-reward-item-content"
                      >
                        <img
                          alt="限时寻访凭证"
                          class="version-reward-item-icon"
                          src="https://data.akedata.wiki/public/images/assets/beyond/dynamicassets/gameplay/ui/sprites/walleticon/item_ticketgacha_special_single_lt.png"
                        />× {{ reward.content.ticketgachaLimitedSingle }}
                      </div>
                    </div>
                    <div v-if="showDates" class="version-reward-item-date">
                      {{ formatRewardDate(reward.start) }} ~ {{ formatRewardDate(reward.end) }}
                    </div>
                  </div>
                </template>
              </div>

              <table style="display: none">
                <thead>
                  <tr>
                    <th>活动名称</th>
                    <th>衍质源石</th>
                    <th>嵌晶玉</th>
                    <th>标准寻访</th>
                    <th>特许寻访</th>
                    <th>限时特许寻访</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="reward in currentVersionReward" :key="reward.id">
                    <td>{{ reward.name.zh }}</td>
                    <td>{{ reward.content.originiumRecharge }}</td>
                    <td>{{ reward.content.diamond }}</td>
                    <td>{{ reward.content.ticketgachaStandardSingle }}</td>
                    <td>{{ reward.content.ticketgachaSpecialSingle }}</td>
                    <td>{{ reward.content.ticketgachaLimitedSingle }}</td>
                  </tr>
                </tbody>
              </table>

              <div id="shield" style="padding: 12px">
                <p v-for="note in rewardNotes" :key="note[0]">{{ note.join('') }}</p>
              </div>
            </div>
            <!-- 页脚区 -->
            <div id="version-reward-footer" :style="footerStyle">
              <table class="footer-table">
                <tbody>
                  <tr>
                    <td>数据来源：</td>
                    <td>终末地一图流·攒抽计算器</td>
                  </tr>
                  <tr>
                    <td></td>
                    <td>https://ef.yituliu.cn/tools/gacha-calculator/</td>
                  </tr>
                  <tr v-if="!hideInfoPublish">
                    <td>信息发布：</td>
                    <td>逻辑元LogicalByte@Bilibili</td>
                  </tr>
                </tbody>
              </table>
              <img
                alt="攒抽计算器二维码"
                crossorigin="anonymous"
                src="https://cos.yituliu.cn/endfield/QR/httpsef.yituliu.cntoolsgacha-calculator.png"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
    <v-dialog
      v-model="settingsOpen"
      activator="#open-poster-settings"
      aria-label="海报设置"
      :content-props="{ style: { right: 0, margin: 0 } }"
      height="100%"
      max-height="100%"
      max-width="100%"
      :opacity="0.28"
      transition="v-slide-x-reverse-transition"
      width="380"
    >
      <aside class="control-panel">
        <div class="pane-title">
          <h2 style="margin-right: auto">海报设置</h2>
          <button
            class="export-button"
            :disabled="isExporting"
            type="button"
            @click="exportCanvasAsImage"
          >
            <v-icon icon="mdi-download" size="18" />
            {{ isExporting ? '导出中…' : '导出图片' }}
          </button>
          <v-btn
            aria-label="关闭海报设置"
            icon="mdi-close"
            size="small"
            variant="text"
            @click="settingsOpen = false"
          />
        </div>
        <div class="panel-fields">
          <!-- 版本切换 -->
          <div class="control-item">
            <label for="poster-version">版本</label>
            <select
              id="poster-version"
              v-model="selectedVersionName"
              @change="handleVersionChange(selectedVersionName)"
            >
              <option v-for="item in versionTable" :key="item.version" :value="item.version">
                {{ item.version }}
              </option>
            </select>
          </div>

          <!-- 图片上传 -->
          <div class="control-item">
            <p v-if="kvFailed && !controlPanel.kvImage" role="status">
              版本头图加载失败，可上传本地图片
              <button class="reset-kv" type="button" @click="kvRetry = Date.now()">重新加载</button>
            </p>
            <label class="image-picker">
              <input
                :key="controlPanel.kvImage"
                accept="image/*"
                type="file"
                @change="handleImageUpload"
              />
              <img
                alt="当前头图"
                crossorigin="anonymous"
                :src="controlPanel.kvImage || defaultKv"
              />
              <span><v-icon icon="mdi-image-edit-outline" size="18" /> 更换头图</span>
            </label>
            <button
              v-if="controlPanel.kvImage"
              class="reset-kv"
              type="button"
              @click="resetKvImage"
            >
              恢复版本头图
            </button>
          </div>

          <!-- 标题输入 -->
          <div class="control-item">
            <label for="poster-title">标题</label>
            <input
              id="poster-title"
              v-model="controlPanel.title"
              placeholder="请输入标题"
              type="text"
            />
          </div>

          <!-- 其他说明输入 -->
          <div class="control-item">
            <label for="poster-info">其他说明</label>
            <textarea
              id="poster-info"
              v-model="controlPanel.otherInfo"
              placeholder="请输入其他说明"
              rows="2"
            ></textarea>
          </div>

          <div class="display-options">
            <div class="control-item">
              <label>
                <input v-model="showDates" type="checkbox" />
                显示奖励起止日期
              </label>
            </div>

            <!-- 显示模块限定抽卡数开关 -->
            <div class="control-item">
              <label>
                <input v-model="showModuleLimitedPulls" type="checkbox" />
                显示模块抽数（特许 + 限时）
              </label>
            </div>

            <!-- 隐藏信息发布开关 -->
            <div class="control-item">
              <label>
                <input v-model="hideInfoPublish" type="checkbox" />
                隐藏页脚署名
              </label>
            </div>
          </div>
          <div class="control-item">
            <label for="poster-height">奖励项区域高度</label>
            <div class="height-control">
              <input
                id="poster-height"
                v-model.number="controlPanel.rewardItemGroupHeight"
                :max="rewardItemGroupHeightMax"
                :min="rewardItemGroupHeightMin"
                :step="rewardItemGroupHeightStep"
                type="range"
              />
              <div class="height-control-row">
                <input
                  v-model.number="controlPanel.rewardItemGroupHeight"
                  aria-label="奖励项区域高度（像素）"
                  :max="rewardItemGroupHeightMax"
                  :min="rewardItemGroupHeightMin"
                  :step="rewardItemGroupHeightStep"
                  type="number"
                />
                <span class="height-unit">px</span>
                <button type="button" @click="resetRewardItemGroupHeight">自动高度</button>
              </div>
            </div>
          </div>
        </div>
      </aside>
    </v-dialog>
  </div>
</template>

<style scoped>
.version-reward-diy-container {
  display: grid;
  grid-template-columns: minmax(0, 1080px);
  align-items: start;
  justify-content: center;
  padding: 0 24px 20px;
  color: var(--theme-text-primary);
  background: var(--theme-bg-primary);
}

.preview-pane > .pane-title {
  position: sticky;
  top: var(--v-layout-top, 64px);
  z-index: 3;
  background: var(--theme-bg-primary);
  font-size: 14px;
}
.preview-pane h2 {
  margin-right: auto;
}
.preview-size {
  margin-right: 8px;
}
.settings-button {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 7px 12px;
  font-weight: 600;
  border: 1px solid var(--theme-border);
  border-radius: 6px;
  background: var(--theme-bg-secondary);
}
.settings-button:hover {
  border-color: var(--theme-border-active);
}

.preview-frame {
  overflow: hidden;
  border-radius: 8px;
  box-shadow: 0 4px 18px var(--theme-shadow-accent);
}

.poster-scale {
  width: 1080px;
  transform-origin: top left;
}

.pane-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 58px;
  gap: 8px;
}

.pane-title h2 {
  font-size: 18px;
  line-height: 1.1;
  padding-left: 10px;
  border-left: 5px solid #ffdf00;
}

.pane-title span {
  font-size: 13px;
  font-variant-numeric: tabular-nums;
  color: var(--theme-text-secondary);
}

/* ========== 2. 左侧绘图区 ========== */
.canvas-area {
  width: 1080px;
  flex-shrink: 0;
  font-family: 'HarmonyOS Sans SC', 'Source Han Sans SC', 'Noto Sans SC', sans-serif;

  background-color: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  display: flow-root;
  position: relative;
}

/* ========== 2.1 头图 ========== */
.version-reward-bg-kv {
  width: 1080px;
  height: 580px;
  position: absolute;
  top: 0;
  object-fit: cover;
  object-position: top;
}

.default-kv {
  height: 446px;
  overflow: hidden;
}
.default-kv > img {
  display: block;
  width: 100%;
  max-width: none;
}
.default-kv > .kv-zoom {
  width: 180%;
  position: relative;
  top: -205px;
}
.default-kv > div {
  position: absolute;
  inset: 240px 0 0;
}

/* ========== 2.1.1 等高线背景 ========== */
.contour-bg {
  position: absolute;
  bottom: 0;
  left: 0;
  width: 1080px;
  height: 1600px;
  pointer-events: none;
  z-index: 0;
}

.contour-bg img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  filter: grayscale(100%) brightness(150%) contrast(80%);
}

/* ========== 2.2 内容区 ========== */
#rewards-area {
  position: relative;
  margin-top: 380px;

  background: linear-gradient(
    to bottom,
    rgba(255, 250, 0, 0) 0%,
    rgba(87, 224, 210, 1) 200px,
    rgba(216, 216, 216, 0.8) 720px,
    rgba(216, 216, 216, 0)
  );
}

/* ========== 2.2.1 标题区 ========== */
#title-area {
  padding: 40px;
  height: 264px;
}

/* 大标题区块 */
.title-section {
  height: 84px;
  text-align: right;
  position: relative;
}

.title-background {
  position: absolute;
  right: 0;
  top: 30px;
  width: 480px;
  height: 120px;
  background: repeating-linear-gradient(
    45deg,
    rgba(192, 192, 192, 0.2),
    rgba(192, 192, 192, 0.2) 6px,
    rgba(64, 64, 64, 0.2) 6px,
    rgba(64, 64, 64, 0.2) 12px
  );
  z-index: 1;
}

/* 版本名称区块 */
.version-section {
  height: 48px;
  width: 400px;
  text-align: right;
  margin-left: auto;
  background-color: black;
  border-top: 6px solid;
  border-image-source: linear-gradient(
    to right,
    #ff00f0 0px,
    #ff00f0 100px,
    #fffa00 100px,
    #fffa00 200px,
    #00ffa2 200px,
    #00ffa2 300px
  );
  border-image-slice: 1;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding: 0 20px;
  position: relative;
  z-index: 2;
}

.main-title {
  font-size: 60px;
  font-weight: bold;
  color: #111;
  text-shadow: 0 0 16px rgba(255, 255, 255, 1);
  position: relative;
  z-index: 1;
}

.version-title {
  font-size: 24px;
  font-weight: bold;
  color: #fffa00;
  margin: 0;
  -webkit-text-stroke: 2px #333;
  paint-order: stroke fill;
}

/* 其他文本区块 */
.info-section {
  height: 60px;
  text-align: right;
  margin-top: 8px;
}

.info-item {
  font-size: 24px;
  font-weight: bold;
  color: #111;
}

/* ========== 2.2.2 奖励项组 ========== */
.version-reward-item-group {
  width: 1080px;
  padding: 0px 36px;
  display: block;
  columns: 2;
  column-gap: 24px;
  column-fill: auto;
  height: 1700px;
  box-sizing: border-box;
}

/* 模块分组标题 */
.version-reward-module-title {
  font-size: 32px;
  height: 64px;
  width: 500px;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  line-height: 1.05;
  padding: 0 20px;
  margin-bottom: 12px;
  background-color: rgb(32, 32, 32, 0.85);
  color: #fffa00;
  border-left: 8px solid #fffa00;
  break-inside: avoid;
  border-radius: 8px;
}

/* 模块名称下方的限定抽卡数 */
.version-reward-module-pulls {
  font-size: 18px;
  font-weight: bold;
  line-height: 1.2;
  color: #fff;
  opacity: 0.8;
}

/* ========== 2.2.2.1 单个奖励项 ========== */
.version-reward-item {
  font-size: 26px;
  width: 500px;
  display: flex;
  flex-direction: column;
  margin-bottom: 12px;
  background-color: rgb(32, 32, 32, 0.85);
  color: white;
  break-inside: avoid;
  border-radius: 8px;
}

.version-reward-item-row {
  display: flex;
  align-items: center;
  height: 64px;
  padding: 0 4px;
}

.version-reward-item-name {
  padding: 0px 0px 0px 12px;
  width: 240px;
  overflow: hidden;
  white-space: nowrap;
}

.version-reward-item-date {
  padding: 2px 16px 6px 16px;
  font-size: 0.65rem;
  opacity: 0.6;
}

.version-reward-item-content {
  padding: 0 4px;
  display: flex;
  align-items: center;
}

.version-reward-item-bar {
  height: 24px;
  width: 4px;
}

.version-reward-item-icon {
  display: block;
  width: 48px;
  height: 48px;
  margin: auto;
}

/* ========== 2.2.3 结果组 ========== */

.poster-section-title {
  display: flex;
  align-items: center;
  width: 1016px;
  height: 72px;
  margin: 8px 28px 16px 36px;
  overflow: hidden;
  border-radius: 8px;
  background: #181818;
  color: white;
  font-size: 36px;
  font-weight: 800;
  letter-spacing: 3px;
}

.poster-section-title::before {
  content: '';
  width: 48px;
  height: 100%;
  margin: 0 28px 0 -12px;
  background: #fffa00;
  transform: skewX(-14deg);
  border-right: 6px solid #181818;
  outline: 4px solid #fffa00;
}

.poster-section-title small {
  margin: 0 22px 0 auto;
  color: #dedede;
  font:
    700 18px/1 Arial,
    sans-serif;
  letter-spacing: 4px;
}

.poster-section-title::after {
  content: '';
  width: 36px;
  height: 24px;
  margin-right: 28px;
  transform: skewX(-18deg);
  border-left: 9px solid #fffa00;
  border-right: 9px solid #fffa00;
  background: linear-gradient(to right, transparent 25%, #fffa00 25% 75%, transparent 75%);
}

.version-reward-result-table {
  width: 1016px;
  margin: -8px 36px 22px;
  border-collapse: separate;
  border-spacing: 0 8px;
  font-size: 26px;
  font-variant-numeric: tabular-nums;
  color: white;

  th,
  td {
    height: 64px;
    padding: 0 28px;
    background-color: rgba(32, 32, 32, 0.85);
    text-align: right;
    vertical-align: middle;
    white-space: nowrap;
  }

  th:first-child {
    width: 33%;
    text-align: left;
    border-radius: 8px 0 0 8px;
  }

  tr > :last-child {
    border-radius: 0 8px 8px 0;
  }

  tfoot tr:last-child th {
    border-left: 8px solid #fffa00;
    padding-left: 20px;
    font-size: 32px;
    color: #fffa00;
  }

  tbody th {
    padding-left: 16px;
    font-weight: 400;
  }

  img {
    display: inline-block;
    width: 48px;
    height: 48px;
    margin-right: 12px;
    vertical-align: middle;
  }

  tfoot {
    font-size: 28px;
    font-weight: bold;
  }

  tfoot tr:last-child td {
    color: #fffa00;
    font-size: 34px;
  }
}

#shield {
  font-size: 20px;
  width: 96%;
  background-color: #ffffff90;
  color: rgba(0, 0, 0, 0.87);
  padding: 4px 12px;
  margin: 0 auto 8px;
}
#version-reward-footer-12 {
  position: relative;
  z-index: 1;
  height: 144px;
  background: linear-gradient(to right, rgba(87, 224, 210, 1), rgba(87, 224, 210, 0.3));
  font-size: 28px;
  font-weight: 600;
  color: black;
  display: flex;
  align-items: center;
}

/* ========== 2.3 页脚区 ========== */
#version-reward-footer {
  position: relative;
  z-index: 1;
  height: 144px;
  background: linear-gradient(to right, rgba(121, 13, 26, 1), rgba(121, 13, 26, 0.3));
  font-size: 28px;
  font-weight: 600;
  color: black;
  display: flex;
  align-items: center;
}

.footer-table {
  margin: 12px 32px 0px;
  flex: 1;
  /* height: 100%; */
  border-collapse: collapse;
  line-height: 1;
}

.footer-table tr:nth-child(1) {
  height: 36px;
}

.footer-table tr:nth-child(2) {
  height: 36px;
}

.footer-table tr:nth-child(3) {
  height: 60px;
}

.footer-table td:first-child {
  width: 96px;
}

.footer-table td:last-child {
  width: 480px;
}

#version-reward-footer img {
  width: 144px;
  height: 144px;
}

/* 右侧控制台 */
.control-panel {
  height: 100%;
  color: var(--theme-text-primary);
  overscroll-behavior: contain;
  overflow: auto;
  background: var(--theme-bg-secondary);
  border: 1px solid var(--theme-border);
  box-shadow: -4px 0 16px var(--theme-decorative-overlay-medium);
  font-size: 14px;
}

.control-panel .pane-title {
  position: sticky;
  top: 0;
  z-index: 1;
  padding: 0 18px;
  background: var(--theme-bg-secondary);
  border-bottom: 1px solid var(--theme-border);
}

.panel-fields {
  display: grid;
  gap: 14px;
  padding: 16px 18px 20px;
}

.control-item label[for] {
  display: block;
  margin-bottom: 6px;
  font-weight: 600;
}

.control-item :is(input[type='text'], input[type='number'], select, textarea),
.height-control button {
  display: block;
  width: 100%;
  padding: 8px 10px;
  border: 1px solid var(--theme-border);
  border-radius: 6px;
  background-color: var(--theme-bg-primary);
  color: inherit;
}

.control-item select {
  appearance: auto;
  cursor: pointer;
}

.control-item textarea {
  resize: vertical;
  min-height: 64px;
}

.image-picker {
  position: relative;
  display: block;
  overflow: hidden;
  border-radius: 7px;
  cursor: pointer;
}

.reset-kv {
  margin-top: 6px;
  font-size: 13px;
  text-decoration: underline;
  color: var(--theme-text-secondary);
}

.image-picker img {
  display: block;
  width: 100%;
  height: 100px;
  object-fit: cover;
  object-position: center 30%;
}

.image-picker input {
  position: absolute;
  inset: 0;
  opacity: 0;
  width: 100%;
  height: 100%;
  cursor: pointer;
}

.image-picker span {
  position: absolute;
  right: 8px;
  bottom: 8px;
  background: #111c;
  color: white;
  padding: 5px 9px;
  font-size: 13px;
  border-radius: 5px;
  pointer-events: none;
}

.display-options {
  padding: 8px 0;
  border-block: 1px solid var(--theme-border);
}

.display-options label {
  display: flex;
  flex-direction: row-reverse;
  justify-content: space-between;
  align-items: center;
  min-height: 36px;
  cursor: pointer;
}

.display-options input {
  appearance: none;
  width: 34px;
  height: 20px;
  border-radius: 12px;
  padding: 3px;
  background: var(--theme-text-tertiary);
  cursor: pointer;
}

.display-options input::before {
  content: '';
  display: block;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: white;
}

.display-options input:checked,
.export-button {
  background: #ffed00;
  color: #202020;
}

.display-options input:checked::before {
  transform: translateX(14px);
  background: #202020;
}

.height-control input[type='range'] {
  width: 100%;
  accent-color: var(--theme-accent-color);
  cursor: pointer;
}

.height-control-row {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  gap: 10px;
  align-items: center;
  margin-top: 6px;
}

.height-control button,
.export-button {
  cursor: pointer;
  font-weight: 600;
}

.export-button {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  border-radius: 6px;
}

.export-button:disabled {
  opacity: 0.6;
  cursor: wait;
}
.export-button:hover:not(:disabled) {
  background: #ffdf00;
}
.height-control button:hover {
  border-color: var(--theme-border-active);
}
.image-picker:focus-within,
.control-panel :focus-visible {
  outline: 2px solid var(--theme-accent-color);
}

@media (max-width: 760px) {
  .version-reward-diy-container {
    padding: 0 12px 12px;
  }
  .preview-size {
    display: none;
  }
  .preview-pane :is(.settings-button, .export-button) {
    padding-inline: 8px;
  }
}
@media (max-width: 530px) {
  .preview-pane h2 {
    display: none;
  }
  .preview-pane > .pane-title {
    flex-wrap: wrap;
    gap: 4px;
    padding-block: 6px;
  }
  .preview-pane .settings-button .v-icon {
    display: none;
  }
  .control-panel .pane-title {
    padding-inline: 8px;
  }
}
</style>
