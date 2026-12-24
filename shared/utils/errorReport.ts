interface ClientError {
  statusCode?: number;
  name?: string;
  message?: string;
  statusMessage?: string;
  stack?: string;
  cause?: unknown;
}

// 只处理诊断需要的文本，不展开请求、响应、组件状态或本地存档。
function redact(text: string) {
  return text
    .replace(/https?:\/\/[^/\s]+/gi, '')
    .replace(/[?#][^\s)]*/g, '')
    .replace(
      /(?:cookie|authorization|bearer|(?:[\w-]*token|password|secret|credential|cred|api[_-]?key|session(?:id)?)["']?(?:\s*[:=]|\s+))\s*.*/gi,
      '[已隐藏]',
    )
    .replace(/eyJ[\w-]+\.[\w-]+\.[\w-]+/g, '[已隐藏]')
    .replace(/[\w.+-]+@[\w.-]+\.\w+/g, '[已隐藏]')
    .replace(/[a-z0-9_=-]{32,}/gi, '[已隐藏]');
}

export function clientEnvironment(userAgent: string) {
  const match =
    userAgent.match(/(EdgA?|EdgiOS|OPR|SamsungBrowser|Firefox|FxiOS)\/([\d.]+)/) ??
    userAgent.match(/(Chrome|CriOS)\/([\d.]+)/) ??
    userAgent.match(/(Version)\/([\d.]+).*Safari/);
  const names: Record<string, string> = {
    Edg: 'Edge',
    EdgA: 'Edge',
    EdgiOS: 'Edge',
    OPR: 'Opera',
    FxiOS: 'Firefox',
    CriOS: 'Chrome',
    Version: 'Safari',
  };
  const browser = match ? (names[match[1]!] ?? match[1]) + ' ' + match[2] : '未知';
  const os = userAgent.match(
    /Android [\d.]+|(?:iPhone )?OS [\d_]+|Windows NT [\d.]+|Mac OS X [\d_]+|Linux/i,
  )?.[0];
  return { browser, os: os?.replace(/_/g, '.').replace(/^(?:iPhone )?OS /, 'iOS ') ?? '未知' };
}

export function describeClientError(error: ClientError) {
  const cause = error.cause instanceof Error ? error.cause : error;
  const name = cause?.name || error?.name || 'Error';
  const type = /^[\w.]{1,40}Error$/.test(name) ? name : 'Error';
  const raw = cause?.message || error?.message || error?.statusMessage || '没有可用的错误信息';
  const message = redact(String(raw).slice(0, 1500));
  const stack = String(cause?.stack || error?.stack || '')
    .split('\n')
    .filter((line) => /^\s*at\s/.test(line) || line.includes('@http'))
    .slice(0, 12)
    .map((line) => redact(line.trim().slice(0, 400)))
    .join('\n');
  const signature = type + ' ' + message;
  let category = 'unknown';
  let hint = '请刷新页面后重试。如果问题仍然存在，请复制下方的错误信息并提交反馈。';
  if (
    /ChunkLoadError|dynamically imported module|module script failed|loading (?:css )?chunk|unable to preload css|importing a module script/i.test(
      signature,
    )
  ) {
    category = 'chunk';
    hint = '页面资源加载失败，请检查网络后重新加载。若仍然失败，请稍后重试或提交反馈。';
  } else if (/toSorted|toReversed|toSpliced/.test(signature)) {
    category = 'browser';
    hint = '浏览器可能缺少所需功能。请更新浏览器，或使用系统浏览器打开此页面。';
  } else if (/QuotaExceededError|storage quota/i.test(signature)) {
    category = 'quota';
    hint = '浏览器存储空间可能已满，请先备份重要数据，再释放存储空间。';
  } else if (/SecurityError|localStorage|sessionStorage/i.test(signature)) {
    category = 'storage';
    hint = '浏览器可能限制了本地存储。请检查本站权限，或使用其他浏览器重试。';
  }
  return { type, message, stack, category, hint };
}
