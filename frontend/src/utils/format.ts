import dayjs from 'dayjs';

/**
 * 格式化日期时间
 */
export function formatDateTime(date: string | Date | undefined): string {
  if (!date) return '-';
  return dayjs(date).format('YYYY-MM-DD HH:mm:ss');
}

/**
 * 格式化日期
 */
export function formatDate(date: string | Date | undefined): string {
  if (!date) return '-';
  return dayjs(date).format('YYYY-MM-DD');
}

/**
 * 格式化数量（添加千分位）
 */
export function formatQuantity(num: number | undefined): string {
  if (num === undefined || num === null) return '-';
  return num.toLocaleString('zh-CN');
}

/**
 * 格式化百分比
 */
export function formatPercent(num: number | undefined, decimals: number = 1): string {
  if (num === undefined || num === null) return '-';
  return `${num.toFixed(decimals)}%`;
}

/**
 * 计算煤质偏差百分比
 */
export function calcQualityDeviation(actual: number | undefined, required: number | undefined): number | undefined {
  if (actual === undefined || required === undefined || required === 0) return undefined;
  return ((actual - required) / required) * 100;
}

/**
 * 获取煤质偏差颜色
 * 偏差在5%以内为绿色，5-10%为黄色，10%以上为红色
 */
export function getDeviationColor(deviation: number | undefined): string {
  if (deviation === undefined) return '#d9d9d9';
  const abs = Math.abs(deviation);
  if (abs <= 5) return '#52c41a';
  if (abs <= 10) return '#faad14';
  return '#ff4d4f';
}

/**
 * 计算天数差
 */
export function daysUntil(date: string | Date): number {
  return dayjs(date).diff(dayjs(), 'day');
}

/**
 * 获取交货期限状态
 */
export function getDeadlineStatus(deadline: string): { text: string; color: string } {
  const days = daysUntil(deadline);
  if (days < 0) return { text: `已逾期${Math.abs(days)}天`, color: '#ff4d4f' };
  if (days <= 3) return { text: `剩余${days}天`, color: '#fa8c16' };
  if (days <= 7) return { text: `剩余${days}天`, color: '#fadb14' };
  return { text: `剩余${days}天`, color: '#52c41a' };
}
