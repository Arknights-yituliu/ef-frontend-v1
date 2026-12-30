<script setup lang="ts">
import type {
  Reward,
  RewardContent,
  RewardStatisticsResultDetail,
  VersionTableItem,
} from '#shared/types/gacha-calculator';
import { dateFormat } from '#shared/utils/dateUtil';
import { getGachaWalletIconUrl } from '#shared/utils/gacha-calculator';
import { numberFloor } from '#shared/utils/numberUtil';
import QRCode from 'qrcode';
import { computed, onMounted, ref, shallowRef } from 'vue';

const props = defineProps<{
  version: VersionTableItem;
  groups: Record<string, Reward[]>;
  totals: RewardStatisticsResultDetail[];
  resources: readonly { key: keyof RewardContent; name: string }[];
  kv: string;
  notes: readonly (readonly [string, string])[];
  panel: { title: string; updateDate: string; otherInfo: string };
  showDates: boolean;
}>();
const emit = defineEmits<{ close: [] }>();
const page = ref(0);
const busy = ref(false);
const error = ref('');
const cover = shallowRef<HTMLImageElement>();
const ready = ref(false);
const ink = '#151b25',
  yellow = '#ffdf00',
  paper = '#f6f7f9',
  muted = '#526073';
const serial = (i: number) => String(i + 1).padStart(2, '0');

// 地图与任务相邻展示，其他分类独立分页。超出一页时均分，避免末页只剩一行。
const pages = computed(() => {
  const sections = new Map<string, { group: string; item: Reward }[]>();
  for (const [group, items] of Object.entries(props.groups)) {
    const key = group === '任务' ? '地区探索' : group;
    const rows = sections.get(key) ?? [];
    rows.push(...items.map((item) => ({ group, item })));
    sections.set(key, rows);
  }
  return [...sections.values()].flatMap((rows) => {
    const parts = Math.ceil(rows.length / (props.showDates ? 8 : 10));
    return Array.from({ length: parts }, (_, i) => ({
      rows: rows.slice(
        Math.round((i * rows.length) / parts),
        Math.round(((i + 1) * rows.length) / parts),
      ),
      suffix: parts > 1 ? '  ' + (i + 1) + '/' + parts : '',
    }));
  });
});
const count = computed(() => pages.value.length + 2);
const calculatorUrl = 'https://ef.yituliu.cn/tools/gacha-calculator/';
const qr = shallowRef<HTMLCanvasElement>();
const icons = new Map<keyof RewardContent, HTMLImageElement>();
async function loadImage(src: string) {
  const image = new Image();
  image.crossOrigin = 'anonymous';
  image.src = src;
  try {
    await image.decode();
    return image;
  } catch {
    return undefined;
  }
}

onMounted(async () => {
  await Promise.all([
    loadImage(props.kv).then((image) => {
      cover.value = image;
      if (!image) error.value = '头图加载失败，已使用版本主题色。';
    }),
    ...props.resources.map(async ({ key }) => {
      const icon = await loadImage(getGachaWalletIconUrl(key));
      if (icon) icons.set(key, icon);
    }),
  ]);
  qr.value = await QRCode.toCanvas(calculatorUrl, { margin: 4, scale: 5 });
  ready.value = true;
});

function draw(index: number) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1440;
  const ctx = canvas.getContext('2d')!;
  const { version, panel, totals, resources } = props;
  function box(x: number, y: number, w: number, h: number, color: string | CanvasGradient) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }
  function label(
    value: string | number,
    x: number,
    y: number,
    size: number,
    width: number,
    color = ink,
    weight = 600,
    align: CanvasTextAlign = 'left',
  ) {
    ctx.font = weight + ' ' + size + 'px Arial, "Microsoft YaHei", "PingFang SC", sans-serif';
    ctx.fillStyle = color;
    ctx.textBaseline = 'middle';
    ctx.textAlign = align;
    ctx.fillText(String(value), x, y, width);
  }
  const height = index === 0 ? 516 : 218;
  box(0, 0, 1080, 1440, paper);
  box(0, 0, 1080, height, version.primaryColor);
  if (cover.value) {
    const image = cover.value;
    const scale = Math.max(1080 / image.width, height / image.height);
    const w = image.width * scale,
      h = image.height * scale;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, 1080, height);
    ctx.clip();
    ctx.drawImage(image, (1080 - w) / 2, (height - h) * 0.35, w, h);
    ctx.restore();
  }
  const shade = ctx.createLinearGradient(0, 0, 0, height);
  shade.addColorStop(0, index ? 'rgba(15,21,32,.64)' : 'rgba(15,21,32,.05)');
  shade.addColorStop(1, ink);
  box(0, 0, 1080, height, shade);
  box(854, 36, 180, 55, ink);
  label(serial(index) + ' / ' + serial(count.value - 1), 944, 65, 34, 156, 'white', 700, 'center');
  if (index === 0) {
    label(version.version, 52, 332, 50, 970, yellow);
    label(panel.title || '版本资源估算', 48, 436, 100, 978, 'white', 800);
    box(0, height, 1080, 188, ink);
    for (const [i, total] of totals.entries()) {
      const x = 180 + 360 * i;
      if (i) box(i * 360, 531, 2, 142, '#4e5661');
      label(total.name, x, 558, 39, 338, 'white', 600, 'center');
      const pulls = numberFloor((total.totalPulls ?? 0) + total.ticketgachaLimitedSingle).toFixed(
        2,
      );
      label(pulls + ' 抽', x, 641, 72, 322, yellow, 800, 'center');
    }
    label('以上含限时凭证，基础寻访另计', 540, 746, 36, 990, muted, 500, 'center');
    label(
      panel.otherInfo || '资源为版本预估，以实际发放为准',
      540,
      802,
      32,
      990,
      muted,
      500,
      'center',
    );
    box(38, 842, 1004, 2, '#ccd3dd');
    for (const [i, note] of props.notes.entries()) {
      const y = 886 + i * 107;
      box(40, y - 9, 12, 20, version.primaryColor);
      label(note[0], 70, y, 36, 972, ink, 500);
      label(note[1], 70, y + 44, 36, 972, ink, 500);
    }
    box(0, 1200, 1080, 240, ink);
    if (qr.value) ctx.drawImage(qr.value, 42, 1200 + (240 - qr.value.height) / 2);
    label('终末地一图流 · 攒抽计算器', 280, 1258, 45, 740, yellow, 700);
    label(calculatorUrl, 280, 1320, 33, 740, 'white', 500);
    label('估算更新于 ' + panel.updateDate, 280, 1381, 31, 476, 'white', 500);
    return canvas;
  }
  box(0, height, 1080, 8, yellow);
  label(version.version, 1034, 160, 35, 308, yellow, 600, 'right');
  if (index === 1) {
    label('资源汇总', 44, 156, 61, 673, 'white', 800);
    const col = (i: number) => 410 + i * 252;
    box(38, 280, 1004, 110, ink);
    label('资源明细', 62, 336, 40, 238, 'white');
    for (const [i, t] of totals.entries())
      label(t.name, col(i), 336, 37, 239, 'white', 600, 'center');
    const lines = [
      ...resources.map(({ key, name }) => ({
        icon: icons.get(key),
        name,
        values: totals.map((t) => numberFloor(t[key], 0)),
      })),
      {
        icon: undefined,
        name: '特许抽数',
        values: totals.map((t) => numberFloor(t.totalPulls ?? 0).toFixed(2)),
      },
      {
        icon: undefined,
        name: '含限时抽数',
        values: totals.map((t) =>
          numberFloor((t.totalPulls ?? 0) + t.ticketgachaLimitedSingle).toFixed(2),
        ),
      },
    ];
    for (const [i, { name, icon, values }] of lines.entries()) {
      const y = 390 + i * 118;
      box(
        38,
        y,
        1004,
        118,
        i === lines.length - 1 ? version.colorOpacity : i % 2 ? '#e7ebf1' : 'white',
      );
      if (icon) ctx.drawImage(icon, 114, y + 13, 92, 92);
      else label(name, 160, y + 60, 40, 229, ink, 600, 'center');
      for (const [j, v] of values.entries()) label(v, col(j), y + 60, 48, 220, ink, 700, 'center');
    }
    label(
      '含限时抽数 = 特许抽数 + 限时凭证，基础寻访另计',
      540,
      1296,
      36,
      990,
      muted,
      500,
      'center',
    );
  } else {
    const { rows, suffix } = pages.value[index - 2]!;
    const title = [...new Set(rows.map((r) => r.group))].join(' / ') + suffix;
    label(title, 44, 156, 61, 673, 'white', 800);
    const step = Math.min(190, 1100 / rows.length);
    for (const [i, { group, item }] of rows.entries()) {
      const top = 246 + step * i;
      const y = top + step / 2;
      box(36, top, 1008, step - 5, i % 2 ? '#e8ecf2' : 'white');
      box(36, top, 8, step - 5, version.primaryColor);
      const category = item.module === '地区探索与建设' ? group : item.module;
      label(category, 67, y - 25, 29, props.showDates ? 380 : 550, muted);
      const date = props.showDates
        ? dateFormat(item.start, 'MM/dd') +
          (new Date(item.end).getFullYear() < 2099 ? ' – ' + dateFormat(item.end, 'MM/dd') : ' 起')
        : '';
      if (date) label(date, 648, y - 25, 28, 194, muted, 500, 'right');
      const amounts = resources.filter(({ key }) => item.content[key] > 0);
      // 从右向左排，按实际数字宽度给活动名留出空间。
      let right = 1017;
      const size = amounts.length > 3 ? 48 : Math.min(60, step - 54);
      const slot = Math.min(218, 630 / Math.max(1, amounts.length));
      for (const { key, name } of amounts.toReversed()) {
        const icon = icons.get(key);
        const amount = numberFloor(item.content[key], 0);
        const value = icon ? String(amount) : name + ' × ' + amount;
        const width = slot - 16 - (icon ? size + 4 : 0);
        label(value, right, y + 21, 38, width, ink, 700, 'right');
        right -= Math.min(width, ctx.measureText(value).width);
        if (icon) {
          right -= size + 4;
          ctx.drawImage(icon, right, y + 21 - size / 2, size, size);
        }
        right -= 16;
      }
      const name =
        item.name.zh +
        (item.tips?.some((t) => t.includes('估算')) && !item.name.zh.includes('估')
          ? '（预估）'
          : '');
      label(name, 65, y + 21, step >= 135 ? 45 : 40, right - 65, ink, 700);
    }
  }
  box(0, 1364, 1080, 76, ink);
  box(0, 1364, 14, 76, yellow);
  label('估算更新于 ' + panel.updateDate, 44, 1402, 30, 426, 'white', 500, 'left');
  return canvas;
}

const preview = computed(() => (ready.value ? draw(page.value).toDataURL('image/png') : ''));
async function save(all: boolean) {
  busy.value = true;
  try {
    const base = props.version.version + '-版本资源-';
    const link = document.createElement('a');
    if (all) {
      const { zipSync } = await import('fflate');
      const files: Record<string, Uint8Array> = {};
      for (let i = 0; i < count.value; i++) {
        const canvas = draw(i);
        const blob = await new Promise<Blob>((resolve, reject) =>
          canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG 导出失败')))),
        );
        files[serial(i) + '.png'] = new Uint8Array(await blob.arrayBuffer());
        canvas.width = 0;
      }
      const zip = zipSync(files, { level: 0 });
      link.href = URL.createObjectURL(new Blob([new Uint8Array(zip)], { type: 'application/zip' }));
      link.download = base + '森空岛.zip';
    } else {
      link.href = preview.value;
      link.download = base + serial(page.value) + '.png';
    }
    link.click();
    if (all) window.setTimeout(() => URL.revokeObjectURL(link.href), 30_000);
  } catch {
    error.value = '导出失败，请重试或单张保存。';
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <v-dialog
    aria-label="森空岛分图"
    max-width="670"
    :model-value="true"
    :persistent="busy"
    @update:model-value="!$event && emit('close')"
  >
    <section class="slides">
      <header>
        <strong>森空岛分图</strong>
        <small>1080 × 1440</small>
        <v-btn
          aria-label="关闭分图"
          :disabled="busy"
          icon="mdi-close"
          size="small"
          variant="text"
          @click="emit('close')"
        />
      </header>
      <p v-if="error" role="status">{{ error }}</p>
      <img v-if="preview" :alt="'版本资源第 ' + (page + 1) + ' 页'" :src="preview" />
      <p v-else>正在加载头图和资源图标…</p>
      <nav aria-label="分图翻页">
        <button :disabled="!page || busy" type="button" @click="page--">上一张</button
        ><span>{{ page + 1 }} / {{ count }}</span
        ><button :disabled="page === count - 1 || busy" type="button" @click="page++">
          下一张
        </button>
      </nav>
      <footer>
        <button :disabled="busy || !ready" type="button" @click="save(false)">保存当前图片</button
        ><button :disabled="busy || !ready" type="button" @click="save(true)">
          {{ busy ? '打包中…' : '下载全部 ZIP' }}
        </button>
      </footer>
    </section>
  </v-dialog>
</template>

<style scoped>
.slides {
  background: var(--theme-bg-primary);
  color: var(--theme-text-primary);
  border-radius: 12px;
  padding: 12px;
  overflow: auto;
}
header,
nav,
footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
header {
  margin-bottom: 8px;
}
small {
  margin-right: auto;
}
img {
  display: block;
  width: 100%;
  max-height: calc(100dvh - 258px);
  object-fit: contain;
}
nav {
  justify-content: center;
  margin: 8px 0;
  font-variant-numeric: tabular-nums;
}
nav button,
footer button {
  padding: 9px 12px;
  font-weight: 600;
  font-size: 14px;
  border-radius: 6px;
  background: var(--theme-bg-secondary);
}
footer button {
  flex: 1;
}
footer button:last-child {
  background: #ffdf00;
  color: #151b25;
}
button:disabled {
  opacity: 0.5;
}
</style>
