import { Card, Descriptions, Tag, Space } from 'antd';
import type { SalesOrder } from '../../../types/domain';
import { TRANSPORT_MODE_CONFIG, TRANSPORT_STRATEGY_CONFIG } from '../../../utils/constants';
import { formatDate } from '../../../utils/format';

interface OrderBasicInfoProps {
  order: SalesOrder;
}

const OrderBasicInfo: React.FC<OrderBasicInfoProps> = ({ order }) => {
  const priorityConfig = order.priority ? { 1: { color: 'red', label: '紧急' }, 2: { color: 'orange', label: '高' }, 3: { color: 'blue', label: '普通' }, 4: { color: 'default', label: '低' } }[order.priority] : null;

  const deadlineStatus = (() => {
    if (!order.deliveryDeadline) return { text: '待定', color: '#999' };
    const now = new Date();
    const deadline = new Date(order.deliveryDeadline);
    const days = Math.ceil((deadline.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    if (days < 0) return { text: `已过期${Math.abs(days)}天`, color: '#ff4d4f' };
    if (days === 0) return { text: '今天到期', color: '#ff4d4f' };
    if (days <= 3) return { text: `${days}天后到期`, color: '#faad14' };
    return { text: `${days}天后到期`, color: '#52c41a' };
  })();

  return (
    <Card title="订单基本信息" style={{ marginBottom: 16 }}>
      <Descriptions column={4}>
        <Descriptions.Item label="订单编号">{order.orderNo}</Descriptions.Item>
        <Descriptions.Item label="合同编号">{order.contractNo || '-'}</Descriptions.Item>
        <Descriptions.Item label="客户名称">{order.customerName}</Descriptions.Item>
        <Descriptions.Item label="产品名称">{order.productName}</Descriptions.Item>
        <Descriptions.Item label="产品用途">{order.productUsage}</Descriptions.Item>
        <Descriptions.Item label="煤种">{order.coalType}</Descriptions.Item>
        <Descriptions.Item label="需求数量">{order.requiredQuantity.toLocaleString()} 吨</Descriptions.Item>
        <Descriptions.Item label="已发运数量">{order.shippedQuantity.toLocaleString()} 吨</Descriptions.Item>
        <Descriptions.Item label="运输偏好">{(order.preferredTransportModes || []).map(m => TRANSPORT_MODE_CONFIG[m]?.label).join('、') || '系统推荐'}</Descriptions.Item>
        <Descriptions.Item label="运输策略">{TRANSPORT_STRATEGY_CONFIG[order.transportModeStrategy]?.label || '系统推荐'}</Descriptions.Item>
        <Descriptions.Item label="交货地点">{order.deliveryLocation}</Descriptions.Item>
        <Descriptions.Item label="交货期限"><span style={{ color: deadlineStatus.color }}>{formatDate(order.deliveryDeadline)} ({deadlineStatus.text})</span></Descriptions.Item>
        <Descriptions.Item label="优先级">{priorityConfig && <Tag color={priorityConfig.color}>{priorityConfig.label}</Tag>}</Descriptions.Item>
        <Descriptions.Item label="灵活选项" span={3}>
          <Space>
            {order.allowSplitDelivery && <Tag color="blue">允许分批</Tag>}
            {order.allowAlternativeProduct && <Tag color="blue">允许替代</Tag>}
            {order.allowQualityNegotiation && <Tag color="blue">允许质量协商</Tag>}
            {order.allowBlending !== false && <Tag color="blue">允许配煤</Tag>}
          </Space>
        </Descriptions.Item>
      </Descriptions>
    </Card>
  );
};

export default OrderBasicInfo;