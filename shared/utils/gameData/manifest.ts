export const defaultManifestUrl = 'https://data.akedata.wiki/manifest.json';

interface ManifestVersion {
  id: string;
  tableCfgPath: string;
}

/** 脚本和抽卡页按同一份版本清单定位解包表。 */
export async function resolveGameDataVersion(url: string, signal?: AbortSignal) {
  const response = await fetch(url, { signal, credentials: 'omit' });
  if (!response.ok) {
    throw new Error(`获取版本清单失败 ${url}: ${response.status} ${response.statusText}`);
  }
  const manifest: { latest: string; versions: ManifestVersion[] } = await response.json();
  const version = manifest.versions.find((item) => item.id === manifest.latest);
  if (!version?.tableCfgPath) {
    throw new Error(`版本清单中找不到最新版本 ${manifest.latest}`);
  }
  return { id: version.id, tableCfgUrl: `${new URL(url).origin}/${version.tableCfgPath}` };
}
