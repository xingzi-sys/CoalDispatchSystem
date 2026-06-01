import React from 'react';
import { Card, Statistic } from 'antd';
import { ArrowUpOutlined, ArrowDownOutlined } from '@ant-design/icons';

interface StatsCardProps {
  title: string;
  value: number | string;
  precision?: number;
  valueStyle?: React.CSSProperties;
  prefix?: React.ReactNode;
  suffix?: string;
  trend?: 'up' | 'down' | 'neutral';
  trendValue?: string;
  loading?: boolean;
  className?: string;
  onClick?: () => void;
}

const StatsCard: React.FC<StatsCardProps> = ({
  title,
  value,
  precision,
  valueStyle,
  prefix,
  suffix,
  trend,
  trendValue,
  loading = false,
  className,
  onClick,
}) => {
  const getTrendIcon = () => {
    if (!trend || trend === 'neutral') return null;
    return trend === 'up' ? (
      <ArrowUpOutlined style={{ color: '#52c41a' }} />
    ) : (
      <ArrowDownOutlined style={{ color: '#ff4d4f' }} />
    );
  };

  return (
    <Card
      className={className}
      hoverable={!!onClick}
      onClick={onClick}
      loading={loading}
    >
      <Statistic
        title={title}
        value={value}
        precision={precision}
        valueStyle={valueStyle}
        prefix={prefix}
        suffix={suffix}
      />
      {trend && trendValue && (
        <div style={{ marginTop: 8, fontSize: 14 }}>
          {getTrendIcon()}
          <span
            style={{
              marginLeft: 4,
              color: trend === 'up' ? '#52c41a' : trend === 'down' ? '#ff4d4f' : '#666',
            }}
          >
            {trendValue}
          </span>
        </div>
      )}
    </Card>
  );
};

export default StatsCard;
