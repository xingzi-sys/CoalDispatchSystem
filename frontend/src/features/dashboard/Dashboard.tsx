import React, { useEffect } from 'react';
import { Card, Row, Col, Table, Progress, Spin } from 'antd';
import {
  ShoppingCartOutlined,
  InboxOutlined,
  CarOutlined,
  AlertOutlined,
  CheckCircleOutlined,
  FundOutlined,
} from '@ant-design/icons';
import ReactECharts from 'echarts-for-react';
import { useNavigate } from 'react-router-dom';
import StatsCard from '../../components/status/StatsCard';
import StatusTag from '../../components/status/StatusTag';
import { useDashboardStore } from '../../stores/dashboardStore';
import type { SalesOrder } from '../../types/domain';

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const {
    salesOrders,
    inventoryBatches,
    shipmentPlans,
    exceptions,
    productionPlans,
    loading,
    stats,
    fetchDashboardData,
  } = useDashboardStore();

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  // 订单状态分布图表配置
  const getOrderStatusChartOption = () => {
    const pendingMatch = salesOrders.filter((o) => o.status === 'pending_match').length;
    const shipping = salesOrders.filter((o) => o.status === 'shipping').length;
    const completed = salesOrders.filter((o) => o.status === 'completed').length;
    const other = salesOrders.length - pendingMatch - shipping - completed;

    return {
      tooltip: { trigger: 'item' },
      legend: { orient: 'vertical', left: 'left' },
      series: [
        {
          name: '订单状态',
          type: 'pie',
          radius: ['40%', '70%'],
          avoidLabelOverlap: false,
          itemStyle: { borderRadius: 10, borderColor: '#fff', borderWidth: 2 },
          label: { show: false, position: 'center' },
          emphasis: { label: { show: true, fontSize: 18, fontWeight: 'bold' } },
          labelLine: { show: false },
          data: [
            { value: pendingMatch, name: '待匹配', itemStyle: { color: '#faad14' } },
            { value: shipping, name: '发运中', itemStyle: { color: '#1890ff' } },
            { value: completed, name: '已完成', itemStyle: { color: '#52c41a' } },
            { value: other, name: '其他', itemStyle: { color: '#d9d9d9' } },
          ],
        },
      ],
    };
  };

  // 库存结构图表配置
  const getInventoryChartOption = () => {
    const available = inventoryBatches.filter((i) => i.status === 'available').length;
    const locked = inventoryBatches.filter((i) => i.status === 'locked').length;
    const frozen = inventoryBatches.filter((i) => i.status === 'frozen').length;

    return {
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
      xAxis: { type: 'category', data: ['可售', '锁定', '冻结'] },
      yAxis: { type: 'value', name: '批次数量' },
      series: [
        {
          name: '库存批次',
          type: 'bar',
          barWidth: '40%',
          data: [
            { value: available, itemStyle: { color: '#52c41a' } },
            { value: locked, itemStyle: { color: '#faad14' } },
            { value: frozen, itemStyle: { color: '#d9d9d9' } },
          ],
        },
      ],
    };
  };

  // 发运方式分布图表配置
  const getShipmentChartOption = () => {
    const planned = shipmentPlans.filter((s) => s.status === 'planned').length;
    const inTransit = shipmentPlans.filter((s) => s.status === 'in_transit').length;
    const arrived = shipmentPlans.filter((s) => s.status === 'arrived').length;
    const completed = shipmentPlans.filter((s) => s.status === 'completed').length;

    return {
      tooltip: { trigger: 'item' },
      legend: { orient: 'vertical', left: 'left' },
      series: [
        {
          name: '发运状态',
          type: 'pie',
          radius: '60%',
          data: [
            { value: planned, name: '待装车', itemStyle: { color: '#d9d9d9' } },
            { value: inTransit, name: '在途', itemStyle: { color: '#1890ff' } },
            { value: arrived, name: '已到货', itemStyle: { color: '#13c2c2' } },
            { value: completed, name: '已完成', itemStyle: { color: '#52c41a' } },
          ],
          emphasis: { itemStyle: { shadowBlur: 10, shadowOffsetX: 0, shadowColor: 'rgba(0, 0, 0, 0.5)' } },
        },
      ],
    };
  };

  // 生产完成率趋势图表配置
  const getProductionTrendOption = () => {
    const recentPlans = productionPlans
      .filter((p) => p.period === 'daily' && p.status === 'completed')
      .sort((a, b) => new Date(b.planDate).getTime() - new Date(a.planDate).getTime())
      .slice(0, 7)
      .reverse();

    return {
      tooltip: { trigger: 'axis' },
      grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
      xAxis: {
        type: 'category',
        data: recentPlans.map((p) => p.planDate.slice(5)),
        axisLabel: { rotate: 0 },
      },
      yAxis: [
        { type: 'value', name: '产量(吨)', position: 'left' },
        { type: 'value', name: '完成率(%)', position: 'right', min: 80, max: 110 },
      ],
      series: [
        {
          name: '计划产量',
          type: 'bar',
          data: recentPlans.map((p) => p.plannedQuantity),
          itemStyle: { color: '#1890ff' },
          barWidth: '30%',
        },
        {
          name: '实际产量',
          type: 'bar',
          data: recentPlans.map((p) => p.actualQuantity || 0),
          itemStyle: { color: '#52c41a' },
          barWidth: '30%',
        },
        {
          name: '完成率',
          type: 'line',
          yAxisIndex: 1,
          data: recentPlans.map((p) => p.completionRate || 0),
          itemStyle: { color: '#faad14' },
          lineStyle: { width: 2 },
          symbol: 'circle',
          symbolSize: 8,
        },
      ],
    };
  };

  // 最近订单表格列
  const orderColumns = [
    {
      title: '订单编号',
      dataIndex: 'orderNo',
      key: 'orderNo',
      render: (text: string, record: SalesOrder) => (
        <a onClick={() => navigate(`/sales/orders/${record.id}`)}>{text}</a>
      ),
    },
    { title: '客户', dataIndex: 'customerName', key: 'customerName' },
    { title: '产品', dataIndex: 'productName', key: 'productName' },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => <StatusTag type="order" status={status} />,
    },
  ];

  // 紧急异常表格列
  const exceptionColumns = [
    {
      title: '异常编号',
      dataIndex: 'eventNo',
      key: 'eventNo',
      render: (text: string) => <span style={{ fontWeight: 500 }}>{text}</span>,
    },
    { title: '描述', dataIndex: 'description', key: 'description', ellipsis: true },
    {
      title: '等级',
      dataIndex: 'level',
      key: 'level',
      render: (level: string) => <StatusTag type="exception" status={level} />,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => {
        const statusMap: Record<string, { label: string; color: string }> = {
          new: { label: '新建', color: 'error' },
          assigned: { label: '已分派', color: 'warning' },
          processing: { label: '处理中', color: 'processing' },
        };
        const config = statusMap[status];
        return config ? <StatusTag type="order" status={status} /> : status;
      },
    },
  ];

  // 获取最近订单
  const recentOrders = salesOrders
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5);

  // 获取紧急异常
  const urgentExceptions = exceptions
    .filter(
      (e) =>
        (e.level === 'level1' || e.level === 'level2') &&
        e.status !== 'closed' &&
        e.status !== 'resolved'
    )
    .slice(0, 5);

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 100 }}>
        <Spin size="large" />
      </div>
    );
  }

  return (
    <div>
      <h2 style={{ marginBottom: 16 }}>调度驾驶舱</h2>

      {/* 核心指标卡片 */}
      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={5}>
          <StatsCard
            title="今日生产完成率"
            value={stats.productionCompletionRate}
            precision={1}
            suffix="%"
            prefix={<FundOutlined />}
            valueStyle={{ color: stats.productionCompletionRate >= 100 ? '#52c41a' : '#faad14' }}
          />
        </Col>
        <Col span={5}>
          <StatsCard
            title="销售订单"
            value={stats.totalOrders}
            suffix="个"
            prefix={<ShoppingCartOutlined />}
            valueStyle={{ color: '#1890ff' }}
          />
        </Col>
        <Col span={5}>
          <StatsCard
            title="可售库存"
            value={stats.availableInventory}
            suffix="吨"
            prefix={<InboxOutlined />}
            valueStyle={{ color: '#52c41a' }}
          />
        </Col>
        <Col span={4}>
          <StatsCard
            title="在途发运"
            value={stats.inTransitShipments}
            suffix="批次"
            prefix={<CarOutlined />}
            valueStyle={{ color: '#722ed1' }}
          />
        </Col>
        <Col span={5}>
          <StatsCard
            title="未处理异常"
            value={stats.unprocessedExceptions}
            suffix="个"
            prefix={<AlertOutlined />}
            valueStyle={{ color: stats.unprocessedExceptions > 0 ? '#ff4d4f' : '#52c41a' }}
          />
        </Col>
      </Row>

      {/* 关键指标进度 */}
      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={8}>
          <Card title="订单履约率" size="small">
            <Progress
              percent={Math.round(stats.orderFulfillmentRate)}
              status={stats.orderFulfillmentRate >= 80 ? 'success' : 'active'}
              format={(percent) => `${percent}%`}
            />
            <div style={{ marginTop: 8, fontSize: 12, color: '#999' }}>
              已完成 {salesOrders.filter((o) => o.status === 'completed').length} / 总计{' '}
              {salesOrders.length}
            </div>
          </Card>
        </Col>
        <Col span={8}>
          <Card title="库存可用率" size="small">
            <Progress
              percent={Math.round(stats.inventoryAvailabilityRate)}
              status="active"
              format={(percent) => `${percent}%`}
            />
            <div style={{ marginTop: 8, fontSize: 12, color: '#999' }}>
              可售 {inventoryBatches.filter((i) => i.status === 'available').length} 批次 / 总计{' '}
              {inventoryBatches.length} 批次
            </div>
          </Card>
        </Col>
        <Col span={8}>
          <Card title="异常处理率" size="small">
            <Progress
              percent={Math.round(stats.exceptionProcessingRate)}
              status={stats.exceptionProcessingRate >= 80 ? 'success' : 'active'}
              format={(percent) => `${percent}%`}
            />
            <div style={{ marginTop: 8, fontSize: 12, color: '#999' }}>
              已处理{' '}
              {exceptions.filter((e) => e.status === 'resolved' || e.status === 'closed').length} /
              总计 {exceptions.length}
            </div>
          </Card>
        </Col>
      </Row>

      {/* 图表区域 */}
      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={12}>
          <Card title="生产完成率趋势（近7天）" size="small">
            <ReactECharts option={getProductionTrendOption()} style={{ height: 280 }} />
          </Card>
        </Col>
        <Col span={12}>
          <Row gutter={16}>
            <Col span={12}>
              <Card title="订单状态分布" size="small">
                <ReactECharts option={getOrderStatusChartOption()} style={{ height: 130 }} />
              </Card>
            </Col>
            <Col span={12}>
              <Card title="发运状态分布" size="small">
                <ReactECharts option={getShipmentChartOption()} style={{ height: 130 }} />
              </Card>
            </Col>
          </Row>
          <Row gutter={16} style={{ marginTop: 16 }}>
            <Col span={24}>
              <Card title="库存状态分布" size="small">
                <ReactECharts option={getInventoryChartOption()} style={{ height: 120 }} />
              </Card>
            </Col>
          </Row>
        </Col>
      </Row>

      {/* 列表区域 */}
      <Row gutter={16}>
        <Col span={12}>
          <Card
            title="最近订单"
            size="small"
            extra={<a onClick={() => navigate('/sales')}>查看全部</a>}
          >
            <Table
              columns={orderColumns}
              dataSource={recentOrders}
              rowKey="id"
              pagination={false}
              size="small"
            />
          </Card>
        </Col>
        <Col span={12}>
          <Card
            title="紧急异常"
            size="small"
            extra={<a onClick={() => navigate('/exceptions')}>查看全部</a>}
          >
            {urgentExceptions.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 40, color: '#999' }}>
                <CheckCircleOutlined style={{ fontSize: 24, color: '#52c41a' }} />
                <p>暂无紧急异常</p>
              </div>
            ) : (
              <Table
                columns={exceptionColumns}
                dataSource={urgentExceptions}
                rowKey="id"
                pagination={false}
                size="small"
              />
            )}
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default Dashboard;
