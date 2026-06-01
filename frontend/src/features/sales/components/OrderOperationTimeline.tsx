import { Timeline } from 'antd';
import type { SalesOrder, DispatchOrchestrationPlan } from '../../../types/domain';
import { formatDateTime } from '../../../utils/format';

interface OrderOperationTimelineProps {
  order: SalesOrder;
  orchestrationPlan: DispatchOrchestrationPlan | null;
}

const OrderOperationTimeline: React.FC<OrderOperationTimelineProps> = ({ order, orchestrationPlan }) => {
  const isFailed = orchestrationPlan?.matchType === 'infeasible';

  const items = [
    { children: `${formatDateTime(order.createdAt)} - 订单创建` },
    ...(orchestrationPlan
      ? [
          {
            children: `${formatDateTime(orchestrationPlan.createdAt)} - ${
              isFailed ? '自动编排失败' : '自动生成调度编排方案'
            } (${orchestrationPlan.planNo})`,
          },
        ]
      : []),
    ...(order.status !== 'pending_match' ? [{ children: '订单已匹配资源' }] : []),
    ...(order.status === 'shipping' || order.status === 'arrived' || order.status === 'completed'
      ? [{ children: '订单已开始发运' }]
      : []),
    ...(order.status === 'arrived' || order.status === 'completed' ? [{ children: '货物已到达' }] : []),
    ...(order.status === 'completed' ? [{ children: '订单已完成' }] : []),
  ];

  return <Timeline items={items} />;
};

export default OrderOperationTimeline;