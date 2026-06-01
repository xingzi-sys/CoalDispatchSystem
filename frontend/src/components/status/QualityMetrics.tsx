import React from 'react';
import { Space, Tag, Tooltip } from 'antd';
import type { QualityMetrics as QualityMetricsType } from '../../types/domain';

interface QualityMetricsProps {
  metrics: QualityMetricsType;
  /** 目标质量，用于动态判断颜色。不传则使用通用分级 */
  targetQuality?: QualityMetricsType;
  showLabels?: boolean;
  size?: 'small' | 'middle' | 'large';
  className?: string;
}

const QualityMetrics: React.FC<QualityMetricsProps> = ({
  metrics,
  targetQuality,
  showLabels = true,
  size = 'middle',
  className,
}) => {
  const getQualityColor = (value: number, type: string) => {
    // 如果有目标质量，根据达标情况动态判断
    if (targetQuality) {
      switch (type) {
        case 'calorificValue': {
          const target = targetQuality.calorificValue;
          if (target) return value >= target ? '#52c41a' : value >= target * 0.95 ? '#fa8c16' : '#ff4d4f';
          break;
        }
        case 'ash': {
          const target = targetQuality.ash;
          if (target) return value <= target ? '#52c41a' : value <= target * 1.1 ? '#fa8c16' : '#ff4d4f';
          break;
        }
        case 'sulfur': {
          const target = targetQuality.sulfur;
          if (target) return value <= target ? '#52c41a' : value <= target * 1.1 ? '#fa8c16' : '#ff4d4f';
          break;
        }
        case 'totalMoisture': {
          const target = targetQuality.totalMoisture;
          if (target) return value <= target ? '#52c41a' : value <= target * 1.1 ? '#fa8c16' : '#ff4d4f';
          break;
        }
        case 'cakingIndex': {
          const target = targetQuality.cakingIndex;
          if (target) return value >= target ? '#52c41a' : value >= target * 0.95 ? '#fa8c16' : '#ff4d4f';
          break;
        }
      }
    }

    // 无目标质量时，使用通用分级（按行业常见范围）
    switch (type) {
      case 'calorificValue':
        return value >= 5500 ? '#52c41a' : value >= 4500 ? '#fa8c16' : '#ff4d4f';
      case 'ash':
        return value <= 12 ? '#52c41a' : value <= 25 ? '#fa8c16' : '#ff4d4f';
      case 'sulfur':
        return value <= 0.8 ? '#52c41a' : value <= 1.2 ? '#fa8c16' : '#ff4d4f';
      case 'totalMoisture':
        return value <= 12 ? '#52c41a' : value <= 18 ? '#fa8c16' : '#ff4d4f';
      case 'cakingIndex':
        return value >= 80 ? '#52c41a' : value >= 55 ? '#fa8c16' : '#ff4d4f';
      default:
        return '#666';
    }
  };

  const formatValue = (value: number | undefined, unit: string) => {
    if (value === undefined || value === null) return '-';
    return `${value}${unit}`;
  };

  return (
    <Space size={size === 'small' ? 4 : size === 'large' ? 16 : 8} className={className}>
      {metrics.calorificValue !== undefined && (
        <Tooltip title="发热量">
          <Tag color={getQualityColor(metrics.calorificValue, 'calorificValue')}>
            {showLabels && '发热量: '}
            {formatValue(metrics.calorificValue, 'kcal/kg')}
          </Tag>
        </Tooltip>
      )}
      {metrics.ash !== undefined && (
        <Tooltip title="灰分">
          <Tag color={getQualityColor(metrics.ash, 'ash')}>
            {showLabels && '灰分: '}
            {formatValue(metrics.ash, '%')}
          </Tag>
        </Tooltip>
      )}
      {metrics.sulfur !== undefined && (
        <Tooltip title="硫分">
          <Tag color={getQualityColor(metrics.sulfur, 'sulfur')}>
            {showLabels && '硫分: '}
            {formatValue(metrics.sulfur, '%')}
          </Tag>
        </Tooltip>
      )}
      {metrics.totalMoisture !== undefined && (
        <Tooltip title="全水分">
          <Tag color={getQualityColor(metrics.totalMoisture, 'totalMoisture')}>
            {showLabels && '全水分: '}
            {formatValue(metrics.totalMoisture, '%')}
          </Tag>
        </Tooltip>
      )}
      {metrics.cakingIndex !== undefined && (
        <Tooltip title="G值（粘结指数）">
          <Tag color={getQualityColor(metrics.cakingIndex, 'cakingIndex')}>
            {showLabels && 'G值: '}
            {metrics.cakingIndex}
          </Tag>
        </Tooltip>
      )}
    </Space>
  );
};

export default QualityMetrics;
