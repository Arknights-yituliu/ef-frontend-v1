<script setup lang="ts">
import { watch } from 'vue';
import { useRoute } from 'vue-router';
import { accessLogUrl } from '@/custom/config/base-url';

const route = useRoute();

// 监听路由变化
watch(
  () => route.path,
  async (path) => {
    if (!import.meta.client) return;
    try {
      // BackEndV3 按来源域名区分站点，查询参数和锚点可能包含用户凭据。
      const response = await fetch(accessLogUrl, {
        method: 'POST',
        credentials: 'omit',
        referrerPolicy: 'origin',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ url: window.location.origin + path }),
      });

      if (!response.ok || (await response.json()).code !== 200) {
        console.warn('访问上报失败', response.status);
      }
    } catch (error) {
      console.warn('访问上报失败', error);
    }
  },
  { immediate: true }, // 页面加载时立即执行一次
);
</script>

<template>
  <div />
</template>
