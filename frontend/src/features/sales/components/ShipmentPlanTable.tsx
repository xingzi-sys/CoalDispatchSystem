import { Table } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import type { ShipmentPlan } from '../../../types/domain';
import StatusTag from '../../../components/status/StatusTag';
import { formatDateTime } from '../../../utils/format';

interface ShipmentPlanTableProps {
  shipments: ShipmentPlan[];
}

const shipmentPlanColumns: ColumnsType<ShipmentPlan> = [
  { title: '发运单号', dataIndex: 'shipmentNo', key: 'shipmentNo', width: 150 },
  { title: '产品', dataIndex: 'productName', key: 'productName', width: 100 },
  { title: '数量(吨)', dataIndex: 'quantity', key: 'quantity', width: 100, render: v => v?.toLocaleString() },
  { title: '运输方式', dataIndex: 'transportMode', key: 'transportMode', width: 80 },
  { title: '计划发运', dataIndex: 'plannedDepartureTime', key: 'plannedDepartureTime', width: 160, render: v => v ? formatDateTime(v) : '-' },
  { title: '计划到货', dataIndex: 'plannedArrivalTime', key: 'plannedArrivalTime', width: 160, render: v => v ? formatDateTime(v) : '-' },
  { title: '状态', dataIndex: 'status', key: 'status', width: 100, render: (status: string) => <StatusTag type="shipment" status={status} /> },
];

const ShipmentPlanTable: React.FC<ShipmentPlanTableProps> = ({ shipments }) => {
  return <Table columns={shipmentPlanColumns} dataSource={shipments} rowKey="id" pagination={false} size="small" />;
};

export default ShipmentPlanTable;