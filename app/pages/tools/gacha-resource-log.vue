<script setup lang="ts">
import InternalToolsGate from '~/components/tools/InternalToolsGate.vue';
const GachaResourceLog = defineAsyncComponent(
  () => import('~/components/tools/GachaResourceLog.vue'),
);
const { t } = useI18n();
const prefix = 'page.tools.activityRewards';
usePageSeo({
  title: () => `${t('menu.activityRewards')} - ${t('layout.siteName')}`,
  description: () => t(`${prefix}.description`),
  robots: 'noindex, nofollow',
});
</script>

<template>
  <InternalToolsGate><GachaResourceLog /></InternalToolsGate>
</template>
