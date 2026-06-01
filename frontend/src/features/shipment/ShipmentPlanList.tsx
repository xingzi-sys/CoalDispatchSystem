import React, { useState, useEffect } from 'react';
import { Card, Space, Button, Input, Select, Row, Col, message, Modal } from 'antd';
import {
  SearchOutlined,
  ReloadOutlined,
  PlayCircleOutlined,
  CarOutlined,
  CheckCircleOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import apiClient from '../../services/api';
import StatsCard from '../../components/status/StatsCard';
import StatusTag from '../../components/status/StatusTag';
import DataTable from '../../components/tables/DataTable';
import { SHIPMENT_STATUS_CONFIG, TRANSPORT_MODE_CONFIG } from '../../utils/constants';
import { formatQuantity, formatDateTime } from '../../utils/format';
import type { ShipmentPlan, SalesOrder } from '../../types/domain';
import type { ColumnsType } from 'antd/es/table';

const { Option } = Select;

const ShipmentPlanList: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [shipments, setShipments] = useState<ShipmentPlan[]>([]);
  const [total, setTotal] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // 筛选条件
  const [filters, setFilters] = useState({
    status: undefined as string | undefined,
    transportMode: undefined as string | undefined,
    keyword: undefined as string | undefined,
  });

  // 统计数据
  const [stats, setStats] = useState({
    total: 0,
    planned: 0,
    loading: 0,
    inTransit: 0,
    arrived: 0,
    completed: 0,
    exception: 0,
  });

  // 加载发运计划数据
  const loadShipments = async () => {
    setLoading(true);
    try {
      const params: any = {
        _page: currentPage,
        _limit: pageSize,
        _sort: 'createdAt',
        _order: 'desc',
      };
      if (filters.status) params.status = filters.status;
      if (filters.transportMode) params.transportMode = filters.transportMode;
      if (filters.keyword) params.q = filters.keyword;

      const response = await apiClient.get('/shipmentPlans', { params });
      const data = response;
      setShipments(Array.isArray(data) ? data : []);

      // 获取总数
      const countResponse = await apiClient.get('/shipmentPlans', { params: { ...params, _page: undefined, _limit: undefined } });
      setTotal(Array.isArray(countResponse) ? countResponse.length : 0);
    } catch (error) {
      console.error('Failed to load shipments:', error);
      message.error('加载发运计划失败');
    } finally {
      setLoading(false);
    }
  };

  // 加载统计数据
  const loadStats = async () => {
    try {
      const response = await apiClient.get<ShipmentPlan[]>('/shipmentPlans');
      const allShipments = response;
      setStats({
        total: allShipments.length,
        planned: allShipments.filter(s => s.status === 'planned').length,
        loading: allShipments.filter(s => s.status === 'loading').length,
        inTransit: allShipments.filter(s => s.status === 'in_transit').length,
        arrived: allShipments.filter(s => s.status === 'arrived').length,
        completed: allShipments.filter(s => s.status === 'completed').length,
        exception: allShipments.filter(s => s.status === 'exception').length,
      });
    } catch (error) {
      console.error('Failed to load stats:', error);
    }
  };

  useEffect(() => {
    loadShipments();
  }, [currentPage, pageSize, filters]);

  useEffect(() => {
    loadStats();
  }, []);

  // 处理状态流转
  const handleStatusChange = async (shipment: ShipmentPlan, action: string) => {
    const actionMap: Record<string, { url: string; label: string; nextStatus: string }> = {
      start_loading: { url: 'start-loading', label: '开始装车', nextStatus: 'loading' },
      depart: { url: 'depart', label: '发车', nextStatus: 'in_transit' },
      arrive: { url: 'arrive', label: '到货确认', nextStatus: 'arrived' },
      complete: { url: 'complete', label: '完成', nextStatus: 'completed' },
    };

    const config = actionMap[action];
    if (!config) return;

    Modal.confirm({
      title: `确认${config.label}`,
      content: `确定要将发运计划 ${shipment.shipmentNo} 的状态变更为"${config.label}"吗？`,
      onOk: async () => {
        try {
          // 直接更新状态（模拟API调用）
          await apiClient.patch(`/shipmentPlans/${shipment.id}`, {
            status: config.nextStatus,
            updatedAt: new Date().toISOString(),
            ...(action === 'depart' ? { actualDepartureTime: new Date().toISOString() } : {}),
            ...(action === 'arrive' ? { actualArrivalTime: new Date().toISOString() } : {}),
          });

          // 如果是完成状态，更新订单状态
          if (action === 'complete') {
            const orderResponse = await apiClient.get<SalesOrder>(`/salesOrders/${shipment.orderId}`);
            const order = orderResponse;
            if (order) {
              // 检查是否所有发运都完成
              const allShipments = await apiClient.get<ShipmentPlan[]>('/shipmentPlans', { params: { orderId: shipment.orderId } });
              const completedShipments = (allShipments).filter(s =>
                s.status === 'completed' || s.id === shipment.id
              );
              const totalShipped = completedShipments.reduce((sum, s) => sum + s.quantity, 0);

              if (totalShipped >= order.requiredQuantity) {
                await apiClient.patch(`/salesOrders/${shipment.orderId}`, {
                  status: 'completed',
                  shippedQuantity: totalShipped,
                  updatedAt: new Date().toISOString(),
                });
              } else {
                await apiClient.patch(`/salesOrders/${shipment.orderId}`, {
                  shippedQuantity: totalShipped,
                  updatedAt: new Date().toISOString(),
                });
              }
            }
          }

          // 如果是到货状态，更新订单状态
          if (action === 'arrive') {
            await apiClient.patch(`/salesOrders/${shipment.orderId}`, {
              status: 'arrived',
              updatedAt: new Date().toISOString(),
            });
          }

          message.success(`${config.label}操作成功`);
          loadShipments();
          loadStats();
        } catch (error) {
          console.error(`Failed to ${action}:`, error);
          message.error(`${config.label}操作失败`);
        }
      },
    });
  };

  // 表格列定义
  const columns: ColumnsType<ShipmentPlan> = [
    {
      title: '发运编号',
      dataIndex: 'shipmentNo',
      key: 'shipmentNo',
      width: 160,
      render: (text) => <span style={{ fontWeight: 500 }}>{text}</span>,
    },
    {
      title: '订单编号',
      dataIndex: 'orderNo',
      key: 'orderNo',
      width: 160,
      render: (text, record) => (
        <Button type="link" onClick={() => navigate(`/sales/orders/${record.orderId}`)}>
          {text}
        </Button>
      ),
    },
    { title: '客户', dataIndex: 'customerName', key: 'customerName', width: 100 },
    { title: '产品', dataIndex: 'productName', key: 'productName', width: 100 },
    {
      title: '数量',
      dataIndex: 'quantity',
      key: 'quantity',
      width: 100,
      align: 'right',
      render: (num) => formatQuantity(num),
    },
    { title: '发运地', dataIndex: 'fromLocationName', key: 'fromLocationName', width: 120 },
    { title: '目的地', dataIndex: 'toLocation', key: 'toLocation', width: 100 },
    {
      title: '运输方式',
      dataIndex: 'transportMode',
      key: 'transportMode',
      width: 80,
      render: (mode) => {
        const config = TRANSPORT_MODE_CONFIG[mode];
        return config ? config.label : mode;
      },
    },
    { title: '车/船号', dataIndex: 'vehicleNo', key: 'vehicleNo', width: 100 },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status) => <StatusTag type="shipment" status={status} />,
    },
    {
      title: '计划发运时间',
      dataIndex: 'plannedDepartureTime',
      key: 'plannedDepartureTime',
      width: 160,
      render: formatDateTime,
    },
    {
      title: '操作',
      key: 'action',
      width: 200,
      fixed: 'right',
      render: (_, record) => (
        <Space size="small">
          {record.status === 'planned' && (
            <Button
              type="link"
              size="small"
              icon={<PlayCircleOutlined />}
              onClick={() => handleStatusChange(record, 'start_loading')}
            >
              装车
            </Button>
          )}
          {record.status === 'loading' && (
            <Button
              type="link"
              size="small"
              icon={<CarOutlined />}
              onClick={() => handleStatusChange(record, 'depart')}
            >
              发车
            </Button>
          )}
          {record.status === 'in_transit' && (
            <Button
              type="link"
              size="small"
              icon={<CheckCircleOutlined />}
              onClick={() => handleStatusChange(record, 'arrive')}
            >
              到货
            </Button>
          )}
          {record.status === 'arrived' && (
            <Button
              type="link"
              size="small"
              icon={<CheckCircleOutlined />}
              onClick={() => handleStatusChange(record, 'complete')}
            >
              完成
            </Button>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div>
      <h2 style={{ marginBottom: 16 }}>发运调度管理</h2>

      {/* 统计卡片 */}
      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={3}>
          <StatsCard title="总计划" value={stats.total} />
        </Col>
        <Col span={3}>
          <StatsCard
            title="待装车"
            value={stats.planned}
            valueStyle={{ color: '#d9d9d9' }}
          />
        </Col>
        <Col span={3}>
          <StatsCard
            title="装车中"
            value={stats.loading}
            valueStyle={{ color: '#1890ff' }}
          />
        </Col>
        <Col span={3}>
          <StatsCard
            title="在途"
            value={stats.inTransit}
            valueStyle={{ color: '#722ed1' }}
          />
        </Col>
        <Col span={3}>
          <StatsCard
            title="已到货"
            value={stats.arrived}
            valueStyle={{ color: '#13c2c2' }}
          />
        </Col>
        <Col span={3}>
          <StatsCard
            title="已完成"
            value={stats.completed}
            valueStyle={{ color: '#52c41a' }}
          />
        </Col>
        <Col span={3}>
          <StatsCard
            title="异常"
            value={stats.exception}
            valueStyle={{ color: '#ff4d4f' }}
          />
        </Col>
      </Row>

      {/* 筛选栏 */}
      <Card style={{ marginBottom: 16 }}>
        <Row gutter={16} align="middle">
          <Col span={6}>
            <Input
              placeholder="搜索发运编号、订单编号"
              prefix={<SearchOutlined />}
              allowClear
              onChange={(e) => setFilters({ ...filters, keyword: e.target.value || undefined })}
            />
          </Col>
          <Col span={4}>
            <Select
              placeholder="发运状态"
              allowClear
              style={{ width: '100%' }}
              onChange={(value) => setFilters({ ...filters, status: value })}
            >
              {Object.entries(SHIPMENT_STATUS_CONFIG).map(([key, config]) => (
                <Option key={key} value={key}>{config.label}</Option>
              ))}
            </Select>
          </Col>
          <Col span={4}>
            <Select
              placeholder="运输方式"
              allowClear
              style={{ width: '100%' }}
              onChange={(value) => setFilters({ ...filters, transportMode: value })}
            >
              {Object.entries(TRANSPORT_MODE_CONFIG).map(([key, config]) => (
                <Option key={key} value={key}>{config.label}</Option>
              ))}
            </Select>
          </Col>
          <Col span={10} style={{ textAlign: 'right' }}>
            <Button icon={<ReloadOutlined />} onClick={loadShipments}>
              刷新
            </Button>
          </Col>
        </Row>
      </Card>

      {/* 发运计划表格 */}
      <Card>
        <DataTable
          columns={columns}
          dataSource={shipments}
          rowKey="id"
          loading={loading}
          scroll={{ x: 1800 }}
          currentPage={currentPage}
          pageSize={pageSize}
          total={total}
          onPageChange={(page, size) => {
            setCurrentPage(page);
            setPageSize(size);
          }}
        />
      </Card>
    </div>
  );
};

export default ShipmentPlanList;
