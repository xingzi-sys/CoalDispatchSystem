import React from 'react';
import { Card, Descriptions, Tag, Progress, Space, Alert } from 'antd';
import {
  RocketOutlined,
} from '@ant-design/icons';
import type { DispatchOrchestrationPlan } from '../../types/domain';
import { ORCHESTRATION_STATUS_CONFIG, ORCHESTRATION_MATCH_TYPE_CONFIG } from '../../utils/constants';
import { formatDateTime, formatQuantity } from '../../utils/format';

interface OrchestrationPlanSummaryProps {
  plan: DispatchOrchestrationPlan;
  onViewChain?: () => void;
  onViewMap?: () => void;
}

const OrchestrationPlanSummary: React.FC<OrchestrationPlanSummaryProps> = ({
  plan,
  onViewChain,
  onViewMap,
}) => {
  const riskColors = { low: '#52c41a', medium: '#faad14', high: '#fa8c16', critical: '#ff4d4f' };
  const riskLabels = { low: '低风险', medium: '中风险', high: '高风险', critical: '极高风险' };

  const completedNodes = plan.nodes.filter(n => n.status === 'completed').length;
  const totalNodes = plan.nodes.length;
  const progress = totalNodes > 0 ? Math.round((completedNodes / totalNodes) * 100) : 0;

  const matchConfig = ORCHESTRATION_MATCH_TYPE_CONFIG[plan.matchType];
  const statusConfig = ORCHESTRATION_STATUS_CONFIG[plan.status];

  return (
    <Card
      title={
        <Space>
          <RocketOutlined />
          <span>调度编排方案</span>
          <Tag color={statusConfig?.color}>{statusConfig?.label}</Tag>
          <Tag color={riskColors[plan.riskLevel]}>{riskLabels[plan.riskLevel]}</Tag>
        </Space>
      }
      extra={
        <Space>
          {onViewChain && <a onClick={onViewChain}>查看完整链路</a>}
          {onViewMap && <a onClick={onViewMap}>地图查看</a>}
        </Space>
      }
    >
      {/* 匹配类型提示 */}
      <Alert
        message={matchConfig?.label || plan.matchType}
        description={plan.remark || matchConfig?.description}
        type={plan.matchType === 'infeasible' ? 'error' : plan.matchType === 'direct_inventory' ? 'success' : 'info'}
        showIcon
        style={{ marginBottom: 16 }}
      />

      {/* 进度条 */}
      {totalNodes > 0 && (
        <div style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
            <span>执行进度</span>
            <span>{completedNodes}/{totalNodes} 节点完成</span>
          </div>
          <Progress percent={progress} status={plan.status === 'exception' ? 'exception' : 'active'} />
        </div>
      )}

      {/* 方案摘要 */}
      <Descriptions column={3} size="small" bordered>
        <Descriptions.Item label="方案编号">{plan.planNo}</Descriptions.Item>
        <Descriptions.Item label="关联订单">{plan.orderNo}</Descriptions.Item>
        <Descriptions.Item label="客户">{plan.customerName}</Descriptions.Item>
        <Descriptions.Item label="产品">{plan.productName}</Descriptions.Item>
        <Descriptions.Item label="目标数量">{formatQuantity(plan.targetQuantity)} 吨</Descriptions.Item>
        <Descriptions.Item label="交货期限">{formatDateTime(plan.deliveryDeadline)}</Descriptions.Item>
        <Descriptions.Item label="交货地点">{plan.deliveryLocation}</Descriptions.Item>
        <Descriptions.Item label="编排策略">
          {plan.strategy === 'fulfillment_first' ? '履约优先' : plan.strategy === 'cost_first' ? '成本优先' : '库存消纳优先'}
        </Descriptions.Item>
        <Descriptions.Item label="创建时间">{formatDateTime(plan.createdAt)}</Descriptions.Item>
      </Descriptions>

      {/* 质量要求 */}
      <Card type="inner" title="目标质量要求" size="small" style={{ marginTop: 16 }}>
        <Space size="large">
          {plan.targetQuality.calorificValue && <span>发热量: ≥{plan.targetQuality.calorificValue} kcal/kg</span>}
          {plan.targetQuality.ash && <span>灰分: ≤{plan.targetQuality.ash}%</span>}
          {plan.targetQuality.sulfur && <span>硫分: ≤{plan.targetQuality.sulfur}%</span>}
          {plan.targetQuality.totalMoisture && <span>全水: ≤{plan.targetQuality.totalMoisture}%</span>}
        </Space>
      </Card>
    </Card>
  );
};

export default OrchestrationPlanSummary;
