export function useTheme() {
  const theme = useState<'light' | 'dark'>('theme', () => {
    const saved = safeStorage.getItem('theme');
    if (saved === 'light' || saved === 'dark') return saved;
    return import.meta.client && window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
  });

  const setTheme = (newTheme: 'light' | 'dark', persist = true) => {
    theme.value = newTheme;
    if (import.meta.client) {
      document.documentElement.dataset.theme = newTheme;

      // Nuxt Content 会以根元素是否存在 dark 类来确定主题
      document.documentElement.classList.toggle('dark', newTheme === 'dark');
      if (persist) safeStorage.setItem('theme', newTheme);
    }
  };

  const toggleTheme = () => {
    const newTheme = theme.value === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
  };

  // 在客户端初始化主题
  if (import.meta.client) {
    setTheme(theme.value, false);
  }

  return {
    theme: readonly(theme),
    setTheme,
    toggleTheme,
  };
}
