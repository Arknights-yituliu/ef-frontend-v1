import type { VersionTableItem } from '#shared/types/gacha-calculator';

const kvBaseUrl = 'https://cos.yituliu.cn/endfield/image/KV';

/**
 * 版本信息表（单一数据源）
 *
 * 汇总各版本的时间区间与主题配色，供攒抽计算器、版本奖励表、版本资源作图等页面复用。
 * 新增版本时只需在本数组末尾追加一条记录，无需再维护独立的 JSON 数据文件。
 */
const versionTable: VersionTableItem[] = [
  {
    start: new Date('2026/01/22 12:00:00'),
    end: new Date('2026/03/12 12:00:00'),
    kvImage: `${kvBaseUrl}/零号委托.jpg`,
    primaryColor: 'rgba(250, 232, 76, 1)',
    colorOpacity: 'rgba(108, 152, 204, 0.3)',
    version: '零号委托',
  },
  {
    start: new Date('2026/03/12 12:00:00'),
    end: new Date('2026/04/17 12:00:00'),
    kvImage: `${kvBaseUrl}/新潮起·故渊离.jpg`,
    primaryColor: 'rgba(255, 209, 61, 1)',
    colorOpacity: 'rgba(206, 54, 40, 0.3)',
    version: '新潮起·故渊离',
  },
  {
    start: new Date('2026/04/17 12:00:00'),
    end: new Date('2026/06/05 12:00:00'),
    kvImage: `${kvBaseUrl}/春晓时.jpg`,
    primaryColor: 'rgba(142, 216, 191, 1)',
    colorOpacity: 'rgba(198, 226, 71, 0.3)',
    version: '春晓时',
  },
  {
    start: new Date('2026/06/05 12:00:00'),
    end: new Date('2026/07/16 12:00:00'),
    kvImage: `${kvBaseUrl}/寻遗散记.jpg`,
    primaryColor: 'rgba(233, 111, 145, 1)',
    colorOpacity: 'rgba(127, 29, 64, 0.3)',
    version: '寻遗散记',
  },
  {
    start: new Date('2026/07/16 12:00:00'),
    end: new Date('2026/09/02 12:00:00'),
    kvImage: `${kvBaseUrl}/向渊行.jpg`,
    kvPosition: 'left -19cqw / 180% auto',
    primaryColor: 'rgba(144, 196, 185, 1)',
    colorOpacity: 'rgba(70, 89, 138, 0.3)',
    version: '向渊行',
  },
  {
    start: new Date('2026/09/02 12:00:00'),
    end: new Date('2026/10/15 12:00:00'),
    kvImage: `${kvBaseUrl}/雪凇幽梦.jpg`,
    primaryColor: 'rgba(195, 179, 239, 1)',
    colorOpacity: 'rgba(110, 202, 247, 0.3)',
    version: '雪凇幽梦',
  },
  {
    start: new Date('2026/10/15 12:00:00'),
    end: new Date('2026/11/25 12:00:00'),
    kvImage: `${kvBaseUrl}/丹青渡.jpg`,
    primaryColor: 'rgba(235, 201, 131, 1)',
    colorOpacity: 'rgba(136, 166, 83, 0.3)',
    version: '丹青渡',
  },
  {
    start: new Date('2026/11/25 12:00:00'),
    end: new Date('2027/01/07 12:00:00'),
    kvImage: `${kvBaseUrl}/穿越甚大蘑境与你相逢.jpg`,
    primaryColor: 'rgba(255, 191, 117, 1)',
    colorOpacity: 'rgba(136, 83, 184, 0.3)',
    version: '穿越甚大蘑境与你相逢',
  },
  {
    start: new Date('2027/01/07 12:00:00'),
    end: new Date('2027/02/18 12:00:00'),
    kvImage: `${kvBaseUrl}/苍白的终结者.jpg`,
    primaryColor: 'rgba(143, 168, 204, 1)',
    colorOpacity: 'rgba(59, 72, 163, 0.3)',
    version: '苍白的终结者',
  },
];

export { versionTable };
