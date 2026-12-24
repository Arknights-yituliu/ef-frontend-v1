<script setup lang="ts">
import { useElementSize, useSwipe } from '@vueuse/core';
import { versionTable } from '@/custom/core/gacha/versionTable';
import VersionRewardPoster from '~/components/tools/VersionRewardPoster.vue';

const { t } = useI18n();
const prefix = 'page.tools.versionRewardHorizontal';
usePageSeo({
  title: () => `${t('menu.versionRewardHorizontal')} - ${t('layout.siteName')}`,
  description: () => t(`${prefix}.description`),
});

const versions = versionTable.filter(({ showInGallery }) => showInGallery);
const now = new Date();
const current = versions.findIndex(({ start, end }) => start <= now && now < end);
const last = versions.length - 1;
const target = ref(current === -1 ? last : current);
const viewport = ref<HTMLElement>();
const { width } = useElementSize(viewport);
const posterWidth = 500;
const pitch = posterWidth + 12;

// 以第一张图的中心为原点。两端贴边时，计数器显示离窗口中心最近的版本。
const inset = computed(() =>
  Math.max(0, Math.min((width.value - posterWidth) / 2, (last * pitch) / 2)),
);
const firstIndex = computed(() => {
  const index = Math.round(inset.value / pitch);
  // 例如只开放三个版本，但窗口只放得下两个时，仍需能移到两端。
  return index * 2 === last && inset.value * 2 < last * pitch ? index - 1 : index;
});
const lastIndex = computed(() => Math.max(firstIndex.value, last - firstIndex.value));
const selected = computed(() =>
  Math.min(lastIndex.value, Math.max(firstIndex.value, target.value)),
);

// 只挂载选中版本和左右各两张图，切换时按版本名复用仍在窗口内的图。
const posters = computed(() => {
  const start = Math.max(0, selected.value - 2);
  let center = selected.value * pitch;
  if (selected.value === firstIndex.value) center = inset.value;
  else if (selected.value === lastIndex.value) center = last * pitch - inset.value;
  return versions.slice(start, selected.value + 3).map((version, index) => {
    const x = (start + index) * pitch - center;
    return {
      version,
      x,
      active: start + index === selected.value,
      offscreen: Math.abs(x) >= (width.value + posterWidth) / 2,
    };
  });
});

function move(step: number) {
  const next = selected.value + step;
  if (next >= firstIndex.value && next <= lastIndex.value) target.value = next;
}

useSwipe(viewport, {
  onSwipeEnd(_, direction) {
    if (direction === 'left') move(1);
    if (direction === 'right') move(-1);
  },
});
</script>

<template>
  <div
    v-if="versions.length > 0"
    class="version-gallery"
    :style="{ '--poster-width': `${posterWidth}px` }"
    @keydown.left.prevent="move(-1)"
    @keydown.right.prevent="move(1)"
  >
    <nav :aria-label="t('menu.versionRewardHorizontal')">
      <v-btn
        :aria-label="t(`${prefix}.previous`)"
        :disabled="selected === firstIndex"
        icon="mdi-chevron-left"
        rounded="sm"
        size="small"
        variant="tonal"
        @click="move(-1)"
      />
      <span aria-live="polite">
        <strong>{{ selected + 1 }}</strong> / {{ versions.length }}
      </span>
      <v-btn
        :aria-label="t(`${prefix}.next`)"
        :disabled="selected === lastIndex"
        icon="mdi-chevron-right"
        rounded="sm"
        size="small"
        variant="tonal"
        @click="move(1)"
      />
    </nav>
    <div ref="viewport" class="poster-window" tabindex="0">
      <div
        v-for="{ version, x, active, offscreen } in posters"
        :key="version.version"
        :aria-current="active"
        :aria-hidden="offscreen"
        class="poster-slot"
        :style="{ transform: `translateX(${x}px)` }"
      >
        <VersionRewardPoster :version="version" />
      </div>
    </div>
  </div>
  <p v-else class="text-center pa-6">{{ t(`${prefix}.empty`) }}</p>
</template>

<style scoped>
.version-gallery {
  max-width: calc(3.5 * var(--poster-width));
  margin: auto;
}

.version-gallery nav {
  position: sticky;
  top: var(--v-layout-top, 64px);
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 12px 0;
  background: var(--theme-bg-primary);
}

nav > span {
  min-width: 64px;
  text-align: center;
  font-variant-numeric: tabular-nums;
  color: var(--theme-text-secondary);
}

nav strong {
  color: var(--theme-text-primary);
  font-size: 18px;
}

.poster-window {
  display: grid;
  grid-template-columns: min(100%, var(--poster-width));
  justify-content: center;
  overflow: clip;
  touch-action: pan-y pinch-zoom;
}

.poster-slot {
  grid-area: 1 / 1;
  min-width: 0;
  container-type: inline-size;
}

/* 完全在屏外的图不参与高度计算，切换时仍可平滑移入。 */
.poster-slot[aria-hidden='true'] {
  contain: size;
}

@media (prefers-reduced-motion: no-preference) {
  .poster-slot {
    transition: transform 280ms ease-out;
  }
}
</style>
