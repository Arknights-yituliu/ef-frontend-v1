import { clientEnvironment, describeClientError } from '#shared/utils/errorReport';

export default defineNuxtPlugin((nuxtApp) => {
  const router = useRouter();
  const retryKey = 'ef:chunk-retry';
  const endpoint = import.meta.env.VITE_ERROR_REPORT_URL;
  const reported = new Set<string>();
  const failedRoute = useState<string>('failed-route', () => '');

  function report(error: unknown, path = location.pathname) {
    if (
      !endpoint ||
      !(error instanceof Error) ||
      ('statusCode' in error && error.statusCode === 404)
    )
      return;
    const { category, type, stack } = describeClientError(error);
    // 自动上报只发送分类和构建位置。完整的脱敏文本由用户在错误页自行复制。
    const matched = router.resolve(path).matched;
    const route = matched.at(-1)?.path ?? 'unknown';
    const frame = stack.match(/\/_nuxt\/[\w.-]+\.js:\d+:\d+/)?.[0];
    const key = [route, category, type, frame].join('|');
    if (reported.has(key) || reported.size >= 10) return;
    reported.add(key);
    void fetch(endpoint, {
      method: 'POST',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      keepalive: true,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        route,
        category,
        type,
        frame,
        ...clientEnvironment(navigator.userAgent),
        time: new Date().toISOString(),
      }),
    }).catch(() => {
      /* 上报失败不能影响页面 */
    });
  }

  function retryChunk(path: string) {
    const target = new URL(path, location.href);
    if (target.origin !== location.origin) return false;
    try {
      // 成功加载后解除限制。无法持久化标记时只允许手动重试。
      if (sessionStorage.getItem(retryKey) === target.pathname) return false;
      sessionStorage.setItem(retryKey, target.pathname);
      if (sessionStorage.getItem(retryKey) !== target.pathname) return false;
    } catch {
      return false;
    }
    // 当前 URL 带锚点时 replace 可能只触发页内跳转。
    if (target.href === location.href) location.reload();
    else location.assign(target.href);
    return true;
  }

  // 保留 Nuxt 发现新构建时于下次导航加载新版的行为。
  nuxtApp.hook('app:manifest:update', () => {
    router.beforeResolve((to) => {
      if (retryChunk(to.fullPath)) return false;
    });
  });
  router.onError((error, to) => {
    if (describeClientError(error).category !== 'chunk') return;
    report(error, to.path);
    failedRoute.value = to.fullPath;
    if (!retryChunk(to.fullPath)) {
      nuxtApp.runWithContext(() => showError(error));
    }
  });
  nuxtApp.hook('page:finish', () => {
    if (nuxtApp.payload.error) return;
    failedRoute.value = '';
    try {
      sessionStorage.removeItem(retryKey);
    } catch {
      /* 会话存储不可用 */
    }
  });
  nuxtApp.hook('app:error:cleared', () => {
    failedRoute.value = '';
  });
  nuxtApp.hook('vue:error', (error) => report(error));
  nuxtApp.hook('app:error', (error) => report(error));
  window.addEventListener('error', (event) => report(event.error));
  window.addEventListener('unhandledrejection', (event) => report(event.reason));

  // 首次直达链接时，路由可能已经在插件初始化前加载失败。
  const initial = nuxtApp.payload.error;
  if (initial) {
    report(initial);
    if (describeClientError(initial).category === 'chunk') retryChunk(location.href);
  }
});
