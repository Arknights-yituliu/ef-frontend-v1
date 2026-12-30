export interface PieChartData {
  value: number;
  name: string;
}

/**
 * 版本表条目类型
 */
export interface VersionTableItem {
  /** 版本开始日期 */
  start: Date;
  /** 版本结束日期 */
  end: Date;
  /** 版本主视觉，未公布的版本可暂缺 */
  kvImage?: string;
  /** 海报背景的位置和尺寸，用于避开原图文案 */
  kvPosition?: string;
  /** 主题色（rgba 格式） */
  primaryColor: string;
  /** 半透明辅色（rgba 格式，用于渐变等场景） */
  colorOpacity: string;
  /** 版本名称 */
  version: string;
}

export type ItemDict = Record<string, string>;

export type RewardStatisticsResultDetail = {
  name: string;
  /** 衍质源石 */
  originiumRecharge: number;
  /** 嵌晶玉数量 */
  diamond: number;
  /**  基础寻访凭证 */
  ticketgachaStandardSingle: number;
  /** 特许寻访凭证 */
  ticketgachaSpecialSingle: number;
  /** 限时寻访凭证 */
  ticketgachaLimitedSingle: number;
  totalPulls?: number;
};

export interface TotalPullsSingle {
  /** 基础寻访凭证 */
  ticketgachaStandardSingle: number;
  /** 特许寻访凭证 */
  ticketgachaSpecialSingle: number;
  /** 限时寻访凭证 */
  ticketgachaLimitedSingle: number;
}

export interface Reward {
  id: string;
  name: {
    en: string;
    zh: string;
  };
  start: string | Date;
  end: string | Date;
  /** 活动奖励默认为限时。同一活动的常驻和限时奖励分条记录。 */
  availability?: 'timed' | 'permanent';
  /** 关卡轮换开放，首通奖励常驻。 */
  rotatingStages?: boolean;
  gachaRewardDays?: number;
  /** 权限等阶新手活动的分档明细，供计算器按原有领取进度勾选。 */
  authorityMilestones?: { level: number; diamond: number; ticketgachaStandardSingle: number }[];
  type: string;
  module: string;
  regional?: string;
  active: boolean;
  version: string;
  content: RewardContent;
  tips?: string[];
}

export interface RewardContent {
  /** 衍质源石 */
  originiumRecharge: number;
  /** 嵌晶玉数量 */
  diamond: number;
  /**  基础寻访凭证 */
  ticketgachaStandardSingle: number;
  /** 特许寻访凭证 */
  ticketgachaSpecialSingle: number;

  ticketgachaLimitedSingle: number;
}

export type TotalPulls = Record<string, TotalPullsSingle>;

export interface GachaResourceStatisticsResult {
  totalPulls: TotalPulls;
  rechargeAmount: number;
  originiumRecharge: number;
  diamond: number;
  ticketgachaStandardSingle: number;
  ticketgachaSpecialSingle: number;
  ticketgachaLimitedSingle: number;
}

export type GachaCalculatorRechargeResources = {
  monthlyPass: boolean;
  battlePass: boolean;
  protocolCustomization: boolean;
  monthlyPassDays: number;
  selectedPacks: Record<string, number>;
  selectedPoolPacks: Record<string, Record<string, number>>;
  originiumStones: Record<string, number>;
};

export interface GachaCalculatorUserConfig {
  existingResource: {
    [key: string]: number;
  };
  buttonActive: {
    [key: string]: boolean;
  };
  buttonGroupActive: {
    [key: string]: boolean;
  };
  rangeSlider: {
    [key: string]: number[];
  };
  slider: {
    [key: string]: number;
  };
  versionVisible?: {
    [key: string]: boolean;
  };
  /** 已完成版本配置迁移的最新版本 */
  lastProcessedVersion?: string;
  arsenalExistingQuota?: number;
  arsenalOriginiumAllocation?: number;
  originiumReserveForGacha?: number;
  currentPoolName?: string;
  displayPoolOptions?: string[];
  leftPartPanel?: string[];
  rechargeResources?: GachaCalculatorRechargeResources;
  rightPartPanel?: string[];
}

export type PoolMember = {
  poolName: string;
  character: string;
  packId?: string;
};

export type PoolOption = {
  name: string;
  start: Date;
  end: Date;
  /** 卡池按钮隐藏时间；未配置时回退到结束时间 */
  hideAt?: Date;
  dateText: string;
  type: string;
  poolMembers: PoolMember[];
  disabled: boolean;
};

/**
 * 卡池排期表（pool_info_table.json）中的单条记录结构
 * 每条记录直接对应攒抽计算器中的一个卡池选项
 */
export type PoolSchedule = {
  /** 仅展示排期，不允许选择该卡池 */
  disabled?: boolean;
  /** 卡池名称 */
  poolName: string;
  /** 卡池角色名 */
  character: string;
  /** 卡池开始时间 */
  poolStart: string;
  /** 卡池结束时间 */
  poolEnd: string;
  /** 卡池按钮隐藏时间；未配置时回退到 poolEnd */
  hideAt?: string;
  /** 卡池日期字符串 */
  poolDateStr: string;
  /** 所属版本开始时间 */
  versionStart: string;
  /** 所属版本结束时间 */
  versionEnd: string;
  /** 所属版本名称 */
  version: string;
  /** 是否生成作战演练奖励 */
  combatDrills?: boolean;
  /** 是否生成干员叙事奖励 */
  narrative?: boolean;
  /** 该记录包含的卡池名称列表：单池填自身，合池填全部成员 */
  poolMembers: string[];
  /** 卡池专属礼包 ID */
  poolPackId?: string;
  /** 生成动态奖励时是否跳过该条记录（合池等仅用于生成选项的记录） */
  skipReward?: boolean;
};
