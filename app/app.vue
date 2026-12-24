<template>
  <!-- 页面访问记录 -->
  <ToolsPageTracker />
  <NuxtRouteAnnouncer />
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>
<script lang="ts" setup>
// 部分旧版 WebView 缺少非原地排序方法，所有页面在首次渲染前统一补齐。
import 'core-js/modules/es.array.to-sorted.js';

// 初始化主题（确保主题系统在页面加载时就初始化）
useTheme();
</script>
