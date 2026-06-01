import { Steps } from 'antd';
import type { OrderStatus } from '../../../types/domain';

interface OrderStatusStepsProps {
  currentStatus: OrderStatus;
}

const STATUS_MAP: Record<string, number> = {
  pending_match: 0,
  matched: 1,
  pending_shipment: 2,
  shipping: 3,
  arrived: 4,
  completed: 5,
  partial_shipped: 2,
};

const ORDER_STATUS_STEPS = [
  { key: 'pending_match', title: '待匹配' },
  { key: 'matched', title: '已匹配' },
  { key: 'pending_shipment', title: '待发运' },
  { key: 'shipping', title: '发运中' },
  { key: 'arrived', title: '已到货' },
  { key: 'completed', title: '已完成' },
];

const OrderStatusSteps: React.FC<OrderStatusStepsProps> = ({ currentStatus }) => {
  const current = STATUS_MAP[currentStatus as OrderStatus] ?? 0;
  return <Steps current={current} items={ORDER_STATUS_STEPS} size="small" />;
};

export default OrderStatusSteps;