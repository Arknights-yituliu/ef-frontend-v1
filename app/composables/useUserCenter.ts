import type {
  UcCodeUsage,
  UcEfAccount,
  UcEfPlayerData,
  UcEfPlayerDataSaveParams,
  UcEfPlayerDataSaveResult,
  UcEfPoolRecordData,
  UcEfPoolRecordTaskResult,
  UcLoginByEmailParams,
  UcLoginByPasswordParams,
  UcLoginVO,
  UcProfileVO,
  UcRegisterParams,
  UcRequestConfig,
  UcResponse,
  UcUpdateProfileParams,
} from '@/shared/types/userCenter';
import { ucBaseUrl, ucClientId } from '@/custom/config/base-url';

/** 会话令牌在 localStorage 中的存储键（与 UserCenter 前端保持一致） */
const UC_TOKEN_KEY = 'UC_TOKEN';
/** 用户 id 在 localStorage 中的存储键 */
const UC_UID_KEY = 'UC_UID';

/** UserCenter 业务错误（HTTP 200 但 code !== 200，或网络层错误） */
export class UcApiError extends Error {
  /** 业务错误码；网络层错误时为 HTTP 状态码或 -1 */
  code: number;

  constructor(code: number, message: string) {
    super(message);
    this.name = 'UcApiError';
    this.code = code;
  }
}

/** 统一业务失败与 HTTP 错误响应中的登录提示，兼容旧版服务。 */
function requestError(url: string, data: unknown, body?: UcResponse): UcApiError {
  const code = body?.code ?? -1;
  if (
    url === '/auth/login' &&
    (data as UcLoginByPasswordParams | null)?.accountType === 'password' &&
    (code === 20_001 || code === 20_002)
  ) {
    return new UcApiError(20_002, '账号或密码错误');
  }
  if (
    (url === '/auth/reset-code' || url === '/auth/reset-password') &&
    (code === 20_001 || code === 20_006)
  ) {
    return new UcApiError(20_001, '账号不存在');
  }
  if (code === 30_003 || code === 30_004 || code === 30_005) {
    const seconds = (body?.data as { retryAfterSeconds?: unknown } | null)?.retryAfterSeconds;
    if (typeof seconds === 'number' && Number.isSafeInteger(seconds) && seconds > 0) {
      const reason = {
        30_003: '验证码发送过于频繁',
        30_004: '登录失败次数过多，账号已临时锁定',
        30_005: '请求过于频繁',
      }[code];
      return new UcApiError(code, `${reason}，请在 ${seconds} 秒后重试。`);
    }
  }
  return new UcApiError(code, body?.msg || '请求失败');
}

/** 401/未登录相关的错误码，统一触发本地会话清理 */
const UNAUTHORIZED_CODES = new Set([80_001, 80_002]);

/**
 * UserCenter 用户中心能力集合：会话状态、请求封装、登录注册与个人中心相关接口
 * @returns 会话状态、弹窗状态与全部接口方法
 */
export function useUserCenter() {
  /** 当前会话令牌（空串表示未登录） */
  const token = useState<string>('uc-token', () => '');
  /** 当前用户 id */
  const uid = useState<string>('uc-uid', () => '');
  const incomeJob = useState<IncomeJob | null>('tcl-income-job', () => null);
  /** 当前用户资料，加载成功前为 null */
  const profile = useState<UcProfileVO | null>('uc-profile', () => null);
  /** 登录弹窗是否打开 */
  const isLoginDialogOpen = useState<boolean>('uc-login-dialog-open', () => false);
  /** 是否已完成本地会话恢复（避免重复读取 localStorage） */
  const hasRestored = useState<boolean>('uc-has-restored', () => false);

  /** 是否已登录（仅有令牌即视为已登录，资料可能尚未加载） */
  const isLoggedIn = computed(() => Boolean(token.value));

  /** 延迟返回的旧请求不能清掉刚建立的新会话。 */
  function clearRequestSession(requestToken: string): void {
    if (!requestToken || token.value !== requestToken) return;
    clearSession();
  }

  /** 清空本地会话与用户资料 */
  function clearSession(): void {
    const previousToken = token.value;
    incomeJob.value = null;
    token.value = '';
    uid.value = '';
    profile.value = null;
    if (import.meta.client && safeStorage.getItem(UC_TOKEN_KEY) === previousToken) {
      safeStorage.removeItem(UC_TOKEN_KEY);
      safeStorage.removeItem(UC_UID_KEY);
    }
  }

  /**
   * 保存会话令牌与用户 id 到内存与 localStorage
   * @param loginVO 登录/注册接口返回的会话信息
   */
  function setSession(loginVO: UcLoginVO): void {
    incomeJob.value = null;
    token.value = loginVO.token;
    uid.value = loginVO.uid ? String(loginVO.uid) : '';
    if (import.meta.client) {
      safeStorage.setItem(UC_TOKEN_KEY, token.value);
      safeStorage.setItem(UC_UID_KEY, uid.value);
    }
  }

  /** 从 localStorage 恢复会话（仅执行一次） */
  function restoreSession(): void {
    if (!import.meta.client || hasRestored.value) {
      return;
    }
    hasRestored.value = true;
    token.value = safeStorage.getItem(UC_TOKEN_KEY) || '';
    uid.value = safeStorage.getItem(UC_UID_KEY) || '';
  }

  /**
   * UserCenter 统一请求封装
   * - 自动携带 `TCL-Client-Id`（登录/注册必需，其余接口用于记录来源客户端）
   * - `auth` 为 true 时携带 `Authorization: Bearer <token>`
   * - 统一判定 `code === 200`，其余情况抛出 UcApiError
   * @param config 请求配置
   * @returns 成功时的完整响应体
   */
  async function ucRequest<T = unknown>({
    method = 'GET',
    url = '',
    data = null,
    auth = true,
  }: UcRequestConfig = {}): Promise<UcResponse<T>> {
    const headers: Record<string, string> = { 'TCL-Client-Id': ucClientId };
    const requestToken = auth ? token.value : '';
    if (requestToken) {
      headers.Authorization = `Bearer ${requestToken}`;
    }

    let body: UcResponse<T> | undefined;
    try {
      body = await $fetch<UcResponse<T>>(url, {
        baseURL: ucBaseUrl,
        method,
        headers,
        body: method === 'POST' ? ((data as Record<string, unknown>) ?? {}) : undefined,
        credentials: 'omit',
        retry: 0,
        timeout: 15_000,
      });
    } catch (error) {
      const fetchError = error as {
        status?: number;
        statusCode?: number;
        data?: UcResponse<T>;
        message?: string;
      };
      const status = fetchError.status ?? fetchError.statusCode;
      if (status === 401 || UNAUTHORIZED_CODES.has(fetchError.data?.code ?? -1)) {
        clearRequestSession(requestToken);
      }
      if (fetchError.data && typeof fetchError.data.code === 'number') {
        throw requestError(url, data, fetchError.data);
      }
      throw new UcApiError(status ?? -1, status ? `HTTP ${status}` : '网络异常，请稍后再试');
    }

    if (!body || body.code !== 200) {
      if (body && UNAUTHORIZED_CODES.has(body.code)) {
        clearRequestSession(requestToken);
      }
      throw requestError(url, data, body);
    }

    return body;
  }

  // ---------------- 认证相关 ----------------

  /**
   * 发送邮箱验证码
   * @param email 接收验证码的邮箱
   * @param usage 验证码用途（注册/登录/重置密码/邮箱管理）
   */
  async function sendCode(email: string, usage: UcCodeUsage): Promise<void> {
    await ucRequest({
      method: 'POST',
      url: '/auth/send-code',
      data: { email, usage },
      auth: false,
    });
  }

  /**
   * 密码登录（邮箱或用户名二选一）
   * @param params 登录参数
   */
  async function loginByPassword(params: UcLoginByPasswordParams): Promise<UcLoginVO> {
    const response = await ucRequest<UcLoginVO>({
      method: 'POST',
      url: '/auth/login',
      data: params,
      auth: false,
    });
    setSession(response.data);
    return response.data;
  }

  /**
   * 邮箱验证码登录
   * @param params 登录参数
   */
  async function loginByEmail(params: UcLoginByEmailParams): Promise<UcLoginVO> {
    const response = await ucRequest<UcLoginVO>({
      method: 'POST',
      url: '/auth/login',
      data: params,
      auth: false,
    });
    setSession(response.data);
    return response.data;
  }

  /**
   * 注册（成功后服务端直接返回会话，等同于已登录）
   * @param params 注册参数
   */
  async function register(params: UcRegisterParams): Promise<UcLoginVO> {
    const response = await ucRequest<UcLoginVO>({
      method: 'POST',
      url: '/auth/register',
      data: params,
      auth: false,
    });
    setSession(response.data);
    return response.data;
  }

  /**
   * 发送重置密码验证码（发送到账号绑定的邮箱）
   * @param account 邮箱或用户名
   */
  async function sendResetCode(account: string): Promise<void> {
    await ucRequest({
      method: 'POST',
      url: '/auth/reset-code',
      data: { account },
      auth: false,
    });
  }

  /**
   * 通过验证码重置密码（成功后服务端会踢出全部会话）
   * @param account 邮箱或用户名
   * @param code 邮箱验证码
   * @param newPassword 新密码
   */
  async function resetPassword(account: string, code: string, newPassword: string): Promise<void> {
    await ucRequest({
      method: 'POST',
      url: '/auth/reset-password',
      data: { account, code, newPassword },
      auth: false,
    });
  }

  /** 退出登录：通知服务端吊销会话，并始终清理本地状态 */
  async function logout(): Promise<void> {
    const requestToken = token.value;
    try {
      if (token.value) {
        await ucRequest({ method: 'POST', url: '/auth/logout' });
      }
    } catch {
      // 令牌可能已失效，退出流程不因此中断
    } finally {
      clearRequestSession(requestToken);
    }
  }

  // ---------------- 个人资料 ----------------

  /**
   * 获取当前用户资料
   * @returns 用户资料，同时写入本地状态
   */
  async function fetchProfile(): Promise<UcProfileVO> {
    const response = await ucRequest<UcProfileVO>({ url: '/user/profile' });
    profile.value = response.data;
    return response.data;
  }

  /**
   * 更新昵称与头像
   * @param params 需要更新的字段
   */
  async function updateProfile(params: UcUpdateProfileParams): Promise<void> {
    await ucRequest({ method: 'POST', url: '/user/profile/update', data: params });
    if (profile.value) {
      profile.value = { ...profile.value, ...params };
    }
  }

  /**
   * 修改密码（成功后建议重新登录）
   * @param oldPassword 原密码
   * @param newPassword 新密码
   */
  async function changePassword(oldPassword: string, newPassword: string): Promise<void> {
    await ucRequest({ method: 'POST', url: '/user/password', data: { oldPassword, newPassword } });
  }

  // ---------------- 邮箱绑定 ----------------

  /**
   * 绑定邮箱（仅未绑定邮箱时可用）
   * @param email 待绑定邮箱
   * @param code 邮箱验证码
   */
  async function bindEmail(email: string, code: string): Promise<void> {
    await ucRequest({ method: 'POST', url: '/user/email/bind', data: { email, code } });
  }

  /** 发送换绑邮箱验证码（验证码发送到当前已绑定邮箱） */
  async function sendChangeEmailCode(): Promise<void> {
    await ucRequest({ method: 'POST', url: '/user/email/send-change-code' });
  }

  /**
   * 换绑邮箱
   * @param oldCode 旧邮箱收到的验证码
   * @param newEmail 新邮箱
   * @param newCode 新邮箱收到的验证码
   */
  async function changeEmail(oldCode: string, newEmail: string, newCode: string): Promise<void> {
    await ucRequest({
      method: 'POST',
      url: '/user/email/change',
      data: { oldCode, newEmail, newCode },
    });
  }

  // ---------------- 终末地玩家数据 ----------------

  /**
   * 查询当前用户已绑定的终末地角色列表（不含玩家数据正文）
   * @returns 已绑定角色列表，按最近导入时间倒序
   */
  async function listEfAccounts(): Promise<UcEfAccount[]> {
    const response = await ucRequest<UcEfAccount[]>({ url: '/user/ef-accounts' });
    return response.data ?? [];
  }

  /**
   * 读取指定角色的终末地玩家数据
   * @param roleId 终末地游戏内角色 UID
   * @param serverId 角色列表返回的服务器 ID
   * @returns 玩家数据；绑定存在但数据行缺失时返回 null
   */
  async function fetchEfPlayerData(
    roleId: string,
    serverId: string,
  ): Promise<UcEfPlayerData | null> {
    const params = new URLSearchParams({ roleId, serverId });
    const response = await ucRequest<UcEfPlayerData | null>({
      url: `/user/ef-accounts/player-data?${params.toString()}`,
    });
    if (response.data && (response.data.roleId !== roleId || response.data.serverId !== serverId)) {
      throw new UcApiError(10_002, '云端数据与所选角色或服务器不一致');
    }
    return response.data ?? null;
  }

  /**
   * 保存终末地玩家数据（已存在则整份覆盖，首次上传同时建立角色绑定）
   * @param params 角色标识与玩家数据 JSON 对象
   * @returns 本次写入的角色标识与保存时间
   */
  async function saveEfPlayerData(
    params: UcEfPlayerDataSaveParams,
  ): Promise<UcEfPlayerDataSaveResult> {
    if (!params.roleId?.trim() || !params.serverId?.trim()) {
      throw new UcApiError(10_002, '缺少角色或服务器 ID，请重新选择角色');
    }
    const response = await ucRequest<UcEfPlayerDataSaveResult>({
      method: 'POST',
      url: '/user/ef-accounts/player-data/save',
      data: params,
    });
    return response.data;
  }

  /**
   * 创建寻访记录导入任务（任务归属当前登录用户）
   * @param hgToken 鹰角通行证 token
   * @returns 任务 ID，供轮询任务状态
   */
  async function createEfPoolRecordTask(hgToken: string): Promise<string> {
    const response = await ucRequest<string>({
      method: 'POST',
      url: `/user/ef-pool-records/create-task?hgToken=${encodeURIComponent(hgToken)}`,
    });
    return response.data;
  }

  /**
   * 查询寻访记录导入任务状态
   * @param taskId 创建任务时返回的任务 ID
   * @returns 任务完成时的角色档案；未完成时抛出 code 10003
   */
  async function checkEfPoolRecordTask(taskId: string): Promise<UcEfPoolRecordTaskResult> {
    const response = await ucRequest<UcEfPoolRecordTaskResult>({
      url: `/user/ef-pool-records/check-task?taskId=${encodeURIComponent(taskId)}`,
    });
    return response.data;
  }

  /**
   * 按角色读取当前用户的干员与武器寻访记录
   * @param roleId 终末地游戏内角色 UID
   * @returns 干员与武器寻访记录
   */
  async function fetchEfPoolRecords(roleId: string): Promise<UcEfPoolRecordData> {
    const response = await ucRequest<UcEfPoolRecordData>({
      url: `/user/ef-pool-records/record?roleId=${encodeURIComponent(roleId)}`,
    });
    return response.data;
  }

  /** 打开登录弹窗 */
  function openLoginDialog(): void {
    isLoginDialogOpen.value = true;
  }

  /** 关闭登录弹窗 */
  function closeLoginDialog(): void {
    isLoginDialogOpen.value = false;
  }

  async function fetchIncome(roleId: string, serverId: string) {
    return (
      await ucRequest<
        { seqId: string; key: string; time: number; amount: number; source: string }[]
      >({
        url: '/user/ef-gacha-income?' + new URLSearchParams({ roleId, serverId }),
      })
    ).data;
  }
  type IncomeJob = {
    id: string;
    state: 'running' | 'done' | 'failed';
    pages: number;
    inserted: number;
    started: number;
  };
  async function checkIncome(id: string) {
    return (
      await ucRequest<IncomeJob>({
        url: '/user/ef-gacha-income/status?' + new URLSearchParams({ id }),
      })
    ).data;
  }

  // 客户端首次调用时恢复本地会话
  if (import.meta.client) {
    restoreSession();
  }

  return {
    token: readonly(token),
    uid: readonly(uid),
    profile: readonly(profile),
    isLoggedIn,
    isLoginDialogOpen,
    openLoginDialog,
    closeLoginDialog,
    restoreSession,
    clearSession,
    fetchProfile,
    updateProfile,
    changePassword,
    sendCode,
    loginByPassword,
    loginByEmail,
    register,
    sendResetCode,
    resetPassword,
    logout,
    bindEmail,
    sendChangeEmailCode,
    changeEmail,
    fetchIncome,
    checkIncome,
    incomeJob,
    listEfAccounts,
    fetchEfPlayerData,
    saveEfPlayerData,
    createEfPoolRecordTask,
    checkEfPoolRecordTask,
    fetchEfPoolRecords,
  };
}

/** 两个页面共享当前任务，只有正在查看该角色的页面轮询。 */
export function useIncomeProgress(activeRole?: Ref<string>) {
  const { incomeJob, checkIncome } = useUserCenter();
  const { t } = useI18n();
  const role = useState<string>('tcl-income-role', () => '');
  const unavailable = ref(false);
  const visible = computed(() => {
    if (!activeRole || (role.value && role.value === activeRole.value)) return incomeJob.value;
    return null;
  });

  function start(id: string) {
    role.value = '';
    incomeJob.value = { id, started: Date.now(), state: 'running', pages: 0, inserted: 0 };
  }

  watch(
    () => visible.value?.id,
    (id, _, onCleanup) => {
      unavailable.value = false;
      if (!id || visible.value?.state !== 'running') return;
      let stopped = false;
      let timer: ReturnType<typeof setTimeout>;
      let failures = 0;
      const deadline = Date.now() + 21 * 60_000;
      onCleanup(() => {
        stopped = true;
        clearTimeout(timer);
      });
      async function poll() {
        if (stopped || !id || visible.value?.id !== id) return;
        try {
          const result = await checkIncome(id);
          if (stopped || visible.value?.id !== id) return;
          if (result.id !== id) throw new Error('Unexpected task');
          incomeJob.value = result;
          failures = 0;
          if (result.state !== 'running') return;
        } catch {
          if (stopped || visible.value?.id !== id) return;
          failures++;
        }
        if (failures >= 3 || Date.now() >= deadline) {
          unavailable.value = true;
          return;
        }
        timer = setTimeout(poll, 5000);
      }
      void poll();
    },
    { immediate: true },
  );

  const notice = computed(() => {
    const job = visible.value;
    if (!job) return '';
    if (unavailable.value) return t('gachaIncome.syncUnavailable');
    return t('gachaIncome.sync.' + job.state, { pages: job.pages, inserted: job.inserted });
  });
  const status = computed(() => visible.value?.state);
  return { start, role, notice, status, unavailable };
}
