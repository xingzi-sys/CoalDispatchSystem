import React from 'react';
import { Tag } from 'antd';
import {
  ORDER_STATUS_CONFIG,
  INVENTORY_STATUS_CONFIG,
  EXCEPTION_LEVEL_CONFIG,
  COMMAND_STATUS_CONFIG,
  SHIPMENT_STATUS_CONFIG,
} from '../../utils/constants';

type StatusType = 'order' | 'inventory' | 'exception' | 'command' | 'shipment';

interface StatusTagProps {
  type: StatusType;
  status: string;
  className?: string;
}

const STATUS_CONFIGS: Record<StatusType, Record<string, { label: string; color: string }>> = {
  order: ORDER_STATUS_CONFIG,
  inventory: INVENTORY_STATUS_CONFIG,
  exception: EXCEPTION_LEVEL_CONFIG,
  command: COMMAND_STATUS_CONFIG,
  shipment: SHIPMENT_STATUS_CONFIG,
};

const StatusTag: React.FC<StatusTagProps> = ({ type, status, className }) => {
  const config = STATUS_CONFIGS[type];
  const statusConfig = config[status];

  if (!statusConfig) {
    return <Tag className={className}>{status}</Tag>;
  }

  return (
    <Tag color={statusConfig.color} className={className}>
      {statusConfig.label}
    </Tag>
  );
};

export default StatusTag;
