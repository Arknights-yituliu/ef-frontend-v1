<script setup lang="ts">
import InternalToolsGate from '~/components/tools/InternalToolsGate.vue';
const VersionRewardEditor = defineAsyncComponent(
  () => import('~/components/tools/VersionRewardEditor.vue'),
);
const { t } = useI18n();
usePageSeo({
  title: () => t('menu.versionRewardDiy') + ' - ' + t('layout.siteName'),
  description: () => t('page.tools.internalTools.poster'),
  robots: 'noindex, nofollow',
});
</script>
<template>
  <InternalToolsGate><VersionRewardEditor /></InternalToolsGate>
</template>
