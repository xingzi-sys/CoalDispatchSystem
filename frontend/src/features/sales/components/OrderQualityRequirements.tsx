import { Card, Descriptions } from 'antd';
import type { SalesOrder } from '../../../types/domain';

interface OrderQualityRequirementsProps {
  order: SalesOrder;
}

const OrderQualityRequirements: React.FC<OrderQualityRequirementsProps> = ({ order }) => {
  const { requiredQuality } = order;
  return (
    <Card title="煤质要求" style={{ marginBottom: 16 }}>
      <Descriptions column={4}>
        {requiredQuality.calorificValue && <Descriptions.Item label="发热量">{requiredQuality.calorificValue} kcal/kg</Descriptions.Item>}
        {requiredQuality.ash !== undefined && <Descriptions.Item label="灰分">{requiredQuality.ash}%</Descriptions.Item>}
        {requiredQuality.sulfur !== undefined && <Descriptions.Item label="硫分">{requiredQuality.sulfur}%</Descriptions.Item>}
        {requiredQuality.totalMoisture !== undefined && <Descriptions.Item label="全水">{requiredQuality.totalMoisture}%</Descriptions.Item>}
        {requiredQuality.volatileMatter !== undefined && <Descriptions.Item label="挥发分">{requiredQuality.volatileMatter}%</Descriptions.Item>}
        {requiredQuality.cakingIndex !== undefined && <Descriptions.Item label="G值">{requiredQuality.cakingIndex}</Descriptions.Item>}
        {requiredQuality.particleSize && <Descriptions.Item label="粒度">{requiredQuality.particleSize}</Descriptions.Item>}
      </Descriptions>
    </Card>
  );
};

export default OrderQualityRequirements;