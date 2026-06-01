import React, { useState, useEffect, useCallback } from 'react';
import { Card, Table, Tag, Space, Button, Descriptions, Row, Col, message, Modal, Statistic, Alert, Input, Select, Checkbox, Divider, Spin, Empty } from 'antd';
import {
  ArrowLeftOutlined,
  CheckCircleOutlined,
  WarningOutlined,
  InfoCircleOutlined,
  BulbOutlined,
  RocketOutlined,
  SearchOutlined,
  ReloadOutlined,
  EyeOutlined,
  CarryOutOutlined,
} from '@ant-design/icons';
import { useParams, useNavigate } from 'react-router-dom';
import apiClient from '../../services/api';
import { INVENTORY_STATUS_CONFIG, PRODUCT_USAGE_CONFIG, PRIORITY_CONFIG, ORDER_STATUS_CONFIG } from '../../utils/constants';
import { formatQuantity, formatDate, formatDateTime, getDeadlineStatus, calcQualityDeviation, getDeviationColor } from '../../utils/format';
import { autoOrchestrate } from '../../services/orchestrationEngine';
import type { SalesOrder, InventoryBatch, QualityMetrics, ProductUsage, MatchPlan } from '../../types/domain';
import type { ColumnsType } from 'antd/es/table';

const { Option } = Select;

// ========== 待匹配订单池（无 orderId） ==========
const MatchOrderPool: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [orders, setOrders] = useState<SalesOrder[]>([]);
  const [filters, setFilters] = useState({ keyword: undefined as string | undefined, usage: undefined as string | undefined });
  const [orchestratingId, setOrchestratingId] = useState<string | null>(null);

  const loadOrders = async () => {
    setLoading(true);
    try {
      const allOrders = await apiClient.get('/salesOrders');
      const pending = (allOrders as SalesOrder[]).filter(o =>
        o.status === 'pending_match' ||
        o.status === 'exception' ||
        (o.status === 'matched' && !o.shippedQuantity)
      );
      let filtered = pending;
      if (filters.keyword) {
        const kw = filters.keyword.toLowerCase();
        filtered = filtered.filter(o => o.orderNo.toLowerCase().includes(kw) || o.customerName.toLowerCase().includes(kw));
      }
      if (filters.usage) {
        filtered = filtered.filter(o => o.productUsage === filters.usage);
      }
      setOrders(filtered);
    } catch (error) {
      console.error('Failed to load orders:', error);
      message.error('加载待匹配订单失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadOrders(); }, [filters]);

  // 自动调度编排
  const handleAutoOrchestrate = async (order: SalesOrder) => {
    setOrchestratingId(order.id);
    try {
      const plan = await autoOrchestrate(order);
      try { await apiClient.post('/orchestrationPlans', plan); } catch { localStorage.setItem(`orchestration_${plan.id}`, JSON.stringify(plan)); }
      if (plan.matchType === 'infeasible') {
        message.warning(`订单 ${order.orderNo} 无法满足需求，请查看编排方案`);
        navigate(`/orchestration/${plan.id}`);
      } else {
        message.success(`订单 ${order.orderNo} 调度方案已生成`);
        navigate(`/orchestration/${plan.id}`);
      }
    } catch (error) {
      console.error('Auto orchestrate failed:', error);
      message.error('自动编排失败');
    } finally {
      setOrchestratingId(null);
    }
  };

  const columns: ColumnsType<SalesOrder> = [
    {
      title: '订单编号', dataIndex: 'orderNo', key: 'orderNo', width: 150,
      render: (text, record) => <Button type="link" onClick={() => navigate(`/sales/orders/${record.id}`)}>{text}</Button>,
    },
    { title: '客户', dataIndex: 'customerName', key: 'customerName', width: 120 },
    {
      title: '用途', dataIndex: 'productUsage', key: 'productUsage', width: 80,
      render: (v) => <Tag color={PRODUCT_USAGE_CONFIG[v as ProductUsage]?.color}>{PRODUCT_USAGE_CONFIG[v as ProductUsage]?.label || v}</Tag>,
    },
    { title: '产品', dataIndex: 'productName', key: 'productName', width: 100 },
    { title: '需求数量', dataIndex: 'requiredQuantity', key: 'requiredQuantity', width: 100, align: 'right', render: formatQuantity },
    {
      title: '煤质要求', key: 'quality', width: 200,
      render: (_, record) => {
        const q = record.requiredQuality;
        const parts: string[] = [];
        if (q.calorificValue) parts.push(`热值≥${q.calorificValue}`);
        if (q.ash) parts.push(`灰分≤${q.ash}%`);
        if (q.sulfur) parts.push(`硫分≤${q.sulfur}%`);
        if (q.cakingIndex) parts.push(`G≥${q.cakingIndex}`);
        return <span style={{ fontSize: 12 }}>{parts.join(' | ')}</span>;
      },
    },
    { title: '交货地点', dataIndex: 'deliveryLocation', key: 'deliveryLocation', width: 120 },
    {
      title: '交付期限', dataIndex: 'deliveryDeadline', key: 'deliveryDeadline', width: 110,
      render: (date) => { const s = getDeadlineStatus(date); return <span style={{ color: s.color }}>{s.text}</span>; },
    },
    {
      title: '优先级', dataIndex: 'priority', key: 'priority', width: 70,
      render: (p) => { const c = PRIORITY_CONFIG[p]; return c ? <Tag color={c.color}>{c.label}</Tag> : p; },
    },
    {
      title: '状态', dataIndex: 'status', key: 'status', width: 80,
      render: (status) => { const c = ORDER_STATUS_CONFIG[status as keyof typeof ORDER_STATUS_CONFIG]; return c ? <Tag color={c.color}>{c.label}</Tag> : status; },
    },
    {
      title: '操作', key: 'action', width: 280, fixed: 'right',
      render: (_, record) => (
        <Space size="small">
          <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => navigate(`/sales/orders/${record.id}`)}>详情</Button>
          <Button type="link" size="small" icon={<CarryOutOutlined />} onClick={() => navigate(`/matching/orders/${record.id}`)}>智能匹配</Button>
          <Button type="link" size="small" icon={<RocketOutlined />} loading={orchestratingId === record.id} onClick={() => handleAutoOrchestrate(record)}>自动编排</Button>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <h2 style={{ marginBottom: 16 }}>资源匹配</h2>

      {/* 统计 */}
      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={6}>
          <Card size="small"><Statistic title="待匹配订单" value={orders.filter(o => o.status === 'pending_match').length} valueStyle={{ color: '#faad14' }} /></Card>
        </Col>
        <Col span={6}>
          <Card size="small"><Statistic title="异常订单" value={orders.filter(o => o.status === 'exception').length} valueStyle={{ color: '#ff4d4f' }} /></Card>
        </Col>
        <Col span={6}>
          <Card size="small"><Statistic title="已匹配待发运" value={orders.filter(o => o.status === 'matched').length} valueStyle={{ color: '#1890ff' }} /></Card>
        </Col>
        <Col span={6}>
          <Card size="small"><Statistic title="总待处理" value={orders.length} /></Card>
        </Col>
      </Row>

      {/* 筛选 */}
      <Card style={{ marginBottom: 16 }}>
        <Row gutter={16} align="middle">
          <Col span={8}>
            <Input placeholder="搜索订单编号、客户名称" prefix={<SearchOutlined />} allowClear onChange={(e) => setFilters({ ...filters, keyword: e.target.value || undefined })} />
          </Col>
          <Col span={6}>
            <Select placeholder="产品用途" allowClear style={{ width: '100%' }} onChange={(v) => setFilters({ ...filters, usage: v })}>
              {Object.entries(PRODUCT_USAGE_CONFIG).map(([key, config]) => <Option key={key} value={key}>{config.label}</Option>)}
            </Select>
          </Col>
          <Col span={10} style={{ textAlign: 'right' }}>
            <Button icon={<ReloadOutlined />} onClick={loadOrders}>刷新</Button>
          </Col>
        </Row>
      </Card>

      {/* 订单列表 */}
      <Card>
        {orders.length === 0 ? (
          <Empty description="暂无待匹配订单" />
        ) : (
          <Table columns={columns} dataSource={orders} rowKey="id" loading={loading} scroll={{ x: 1500 }} pagination={{ pageSize: 10, showSizeChanger: true, showTotal: (t) => `共 ${t} 条` }} />
        )}
      </Card>
    </div>
  );
};

// ========== 单订单匹配详情（有 orderId） ==========
const MatchOrderDetail: React.FC<{ orderId: string }> = ({ orderId }) => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [order, setOrder] = useState<SalesOrder | null>(null);
  const [allBatches, setAllBatches] = useState<InventoryBatch[]>([]);
  const [selectedBatches, setSelectedBatches] = useState<string[]>([]);
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [autoMatchLoading, setAutoMatchLoading] = useState(false);
  const [orchestrating, setOrchestrating] = useState(false);
  const [matchMode, setMatchMode] = useState<'auto' | 'manual'>('auto');

  const loadData = async () => {
    setLoading(true);
    try {
      const orderData = await apiClient.get<SalesOrder>(`/salesOrders/${orderId}`);
      setOrder(orderData);
      const inventoryData = await apiClient.get<InventoryBatch[]>('/inventoryBatches');
      // 筛选可用库存：同产品或同用途，状态可售，可用量>0
      const matched = (inventoryData).filter(b =>
        b.status === 'available' && b.availableQuantity > 0 && (
          b.productId === orderData.productId ||
          b.productName.includes(orderData.productName) ||
          (b.coalType === orderData.coalType)
        )
      );
      // 按质量偏差排序
      matched.sort((a, b) => {
        const dA = calcDeviationScore(a.quality, orderData.requiredQuality);
        const dB = calcDeviationScore(b.quality, orderData.requiredQuality);
        return dA - dB;
      });
      setAllBatches(matched);
    } catch (error) {
      console.error('Failed to load data:', error);
      message.error('加载数据失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, [orderId]);

  // 计算煤质偏差综合评分
  const calcDeviationScore = (actual: QualityMetrics, required: QualityMetrics): number => {
    let score = 0;
    if (required.calorificValue && actual.calorificValue) score += Math.abs((actual.calorificValue - required.calorificValue) / required.calorificValue) * 100;
    if (required.ash && actual.ash) score += Math.abs((actual.ash - required.ash) / required.ash) * 50;
    if (required.sulfur && actual.sulfur) score += Math.abs((actual.sulfur - required.sulfur) / required.sulfur) * 50;
    return score;
  };

  // 计算煤质偏差
  const calcDeviation = (actual: QualityMetrics, required: QualityMetrics) => ({
    calorificValue: calcQualityDeviation(actual.calorificValue, required.calorificValue),
    ash: calcQualityDeviation(actual.ash, required.ash),
    sulfur: calcQualityDeviation(actual.sulfur, required.sulfur),
    totalMoisture: calcQualityDeviation(actual.totalMoisture, required.totalMoisture),
  });

  // 判断煤质是否达标
  const isQualityMatch = (actual: QualityMetrics, required: QualityMetrics): boolean => {
    const d = calcDeviation(actual, required);
    return (
      (d.calorificValue === undefined || Math.abs(d.calorificValue) <= 10) &&
      (d.ash === undefined || Math.abs(d.ash) <= 20) &&
      (d.sulfur === undefined || Math.abs(d.sulfur) <= 20) &&
      (d.totalMoisture === undefined || Math.abs(d.totalMoisture) <= 20)
    );
  };

  // 选中批次
  const selectedBatchList = allBatches.filter(b => selectedBatches.includes(b.id));
  const totalSelectedQty = selectedBatchList.reduce((s, b) => s + b.availableQuantity, 0);

  // 加权质量计算
  const weightedQuality = (() => {
    if (selectedBatchList.length === 0 || totalSelectedQty === 0) return null;
    let cv = 0, ash = 0, s = 0, m = 0, g = 0, gCount = 0;
    for (const b of selectedBatchList) {
      cv += (b.quality.calorificValue || 0) * b.availableQuantity;
      ash += (b.quality.ash || 0) * b.availableQuantity;
      s += (b.quality.sulfur || 0) * b.availableQuantity;
      m += (b.quality.totalMoisture || 0) * b.availableQuantity;
      if (b.quality.cakingIndex) { g += b.quality.cakingIndex * b.availableQuantity; gCount += b.availableQuantity; }
    }
    return {
      calorificValue: Math.round(cv / totalSelectedQty),
      ash: Math.round((ash / totalSelectedQty) * 10) / 10,
      sulfur: Math.round((s / totalSelectedQty) * 100) / 100,
      totalMoisture: Math.round((m / totalSelectedQty) * 10) / 10,
      cakingIndex: gCount > 0 ? Math.round(g / gCount) : undefined,
    };
  })();

  const matchRate = order ? Math.round((totalSelectedQty / order.requiredQuantity) * 100) : 0;
  const qualityOk = weightedQuality && order ? isQualityMatch(weightedQuality, order.requiredQuality) : false;

  // 智能推荐
  const handleAutoMatch = () => {
    if (!order) return;
    setAutoMatchLoading(true);
    let remaining = order.requiredQuantity;
    const ids: string[] = [];
    for (const b of allBatches) {
      if (remaining <= 0) break;
      if (isQualityMatch(b.quality, order.requiredQuality)) {
        ids.push(b.id);
        remaining -= b.availableQuantity;
      }
    }
    setSelectedBatches(ids);
    if (ids.length === 0) message.warning('没有煤质达标的库存批次');
    else if (remaining > 0) message.warning(`库存不足，还差 ${formatQuantity(remaining)} 吨`);
    else message.success('已自动选择推荐批次');
    setAutoMatchLoading(false);
  };

  // 确认匹配
  const handleConfirmMatch = async () => {
    if (!order || selectedBatches.length === 0) { message.warning('请选择库存批次'); return; }
    Modal.confirm({
      title: '确认匹配方案',
      content: `将 ${selectedBatchList.length} 个批次（${formatQuantity(totalSelectedQty)} 吨）匹配给订单 ${order.orderNo}？`,
      onOk: async () => {
        setConfirmLoading(true);
        try {
          const matchPlan = {
            orderId: order.id, orderNo: order.orderNo, customerId: order.customerId, customerName: order.customerName,
            productId: order.productId, productName: order.productName,
            inventoryBatchIds: selectedBatches, matchedQuantity: totalSelectedQty,
            qualityDeviation: weightedQuality || {}, recommended: true,
            status: 'confirmed', createdAt: new Date().toISOString(), confirmedAt: new Date().toISOString(),
          };
          await apiClient.post('/matchPlans', matchPlan);
          const newStatus = matchRate >= 100 ? 'matched' : 'partial_matched' as any;
          await apiClient.patch(`/salesOrders/${order.id}`, { status: newStatus, updatedAt: new Date().toISOString() });
          for (const batch of selectedBatchList) {
            await apiClient.patch(`/inventoryBatches/${batch.id}`, {
              status: 'locked', lockedQuantity: batch.availableQuantity, availableQuantity: 0,
            });
          }
          message.success('匹配成功，库存已锁定');
          navigate(`/sales/orders/${order.id}`);
        } catch (error) {
          console.error('Failed to confirm match:', error);
          message.error('匹配失败');
        } finally { setConfirmLoading(false); }
      },
    });
  };

  // 自动调度编排
  const handleAutoOrchestrate = async () => {
    if (!order) return;
    setOrchestrating(true);
    try {
      const plan = await autoOrchestrate(order);
      try { await apiClient.post('/orchestrationPlans', plan); } catch { localStorage.setItem(`orchestration_${plan.id}`, JSON.stringify(plan)); }
      message.success('调度方案已生成');
      navigate(`/orchestration/${plan.id}`);
    } catch (error) {
      console.error('Auto orchestrate failed:', error);
      message.error('自动编排失败');
    } finally { setOrchestrating(false); }
  };

  // 库存表格列
  const columns: ColumnsType<InventoryBatch> = [
    { title: '批次号', dataIndex: 'batchNo', key: 'batchNo', width: 140 },
    { title: '矿井', dataIndex: 'mineName', key: 'mineName', width: 100 },
    { title: '存放位置', dataIndex: 'locationName', key: 'locationName', width: 120 },
    {
      title: '可用数量', dataIndex: 'availableQuantity', key: 'availableQuantity', width: 100, align: 'right',
      render: (num) => formatQuantity(num),
    },
    {
      title: '煤质偏差', key: 'qualityDeviation', width: 280,
      render: (_, record) => {
        if (!order) return '-';
        const d = calcDeviation(record.quality, order.requiredQuality);
        const match = isQualityMatch(record.quality, order.requiredQuality);
        return (
          <Space size="small" wrap>
            {d.calorificValue !== undefined && <Tag color={getDeviationColor(d.calorificValue)}>热值{d.calorificValue > 0 ? '+' : ''}{d.calorificValue.toFixed(1)}%</Tag>}
            {d.ash !== undefined && <Tag color={getDeviationColor(d.ash)}>灰分{d.ash > 0 ? '+' : ''}{d.ash.toFixed(1)}%</Tag>}
            {d.sulfur !== undefined && <Tag color={getDeviationColor(d.sulfur)}>硫分{d.sulfur > 0 ? '+' : ''}{d.sulfur.toFixed(1)}%</Tag>}
            {!match && <Tag color="error" icon={<WarningOutlined />}>不达标</Tag>}
          </Space>
        );
      },
    },
    {
      title: '煤质详情', key: 'qualityDetail', width: 200,
      render: (_, record) => (
        <Space size="small" direction="vertical" style={{ fontSize: 12 }}>
          <span>热值: {record.quality.calorificValue || '-'} kcal/kg</span>
          <span>灰分: {record.quality.ash || '-'}% | 硫分: {record.quality.sulfur || '-'}%</span>
          <span>水分: {record.quality.totalMoisture || '-'}% {record.quality.cakingIndex ? `| G值: ${record.quality.cakingIndex}` : ''}</span>
        </Space>
      ),
    },
    {
      title: '状态', dataIndex: 'status', key: 'status', width: 80,
      render: (status) => { const c = INVENTORY_STATUS_CONFIG[status]; return c ? <Tag color={c.color}>{c.label}</Tag> : status; },
    },
  ];

  if (loading) return <div style={{ textAlign: 'center', padding: 100 }}><Spin size="large" /></div>;
  if (!order) return <div style={{ textAlign: 'center', padding: 100 }}><Empty description="订单不存在" /><Button style={{ marginTop: 16 }} onClick={() => navigate('/matching')}>返回匹配池</Button></div>;

  return (
    <div>
      {/* 顶部 */}
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Space>
          <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/matching')}>返回匹配池</Button>
          <h2 style={{ margin: 0 }}>资源匹配 - {order.orderNo}</h2>
        </Space>
        <Space>
          <Button icon={<BulbOutlined />} loading={autoMatchLoading} onClick={handleAutoMatch}>智能推荐</Button>
          <Button icon={<RocketOutlined />} loading={orchestrating} onClick={handleAutoOrchestrate}>自动调度编排</Button>
          <Button type="primary" icon={<CheckCircleOutlined />} disabled={selectedBatches.length === 0} loading={confirmLoading} onClick={handleConfirmMatch}>确认匹配</Button>
        </Space>
      </div>

      {allBatches.length === 0 && (
        <Alert type="warning" showIcon message="没有找到匹配的库存" description="当前没有与订单产品匹配的可用库存批次，建议尝试自动调度编排或联系仓储部门。" style={{ marginBottom: 16 }}
          action={<Button size="small" icon={<RocketOutlined />} onClick={handleAutoOrchestrate}>自动编排</Button>}
        />
      )}

      <Row gutter={16}>
        {/* 左侧：订单需求 */}
        <Col span={8}>
          <Card title="订单需求" style={{ marginBottom: 16 }}>
            <Descriptions column={1} size="small">
              <Descriptions.Item label="订单编号">{order.orderNo}</Descriptions.Item>
              <Descriptions.Item label="客户">{order.customerName}</Descriptions.Item>
              <Descriptions.Item label="用途"><Tag color={PRODUCT_USAGE_CONFIG[order.productUsage]?.color}>{PRODUCT_USAGE_CONFIG[order.productUsage]?.label}</Tag></Descriptions.Item>
              <Descriptions.Item label="产品">{order.productName}</Descriptions.Item>
              <Descriptions.Item label="需求数量">{formatQuantity(order.requiredQuantity)} 吨</Descriptions.Item>
              <Descriptions.Item label="交货地点">{order.deliveryLocation}</Descriptions.Item>
              <Descriptions.Item label="交付期限">{formatDate(order.deliveryDeadline)}</Descriptions.Item>
              <Descriptions.Item label="允许配煤">{order.allowBlending !== false ? '是' : '否'}</Descriptions.Item>
              <Descriptions.Item label="允许替代">{order.allowAlternativeProduct ? '是' : '否'}</Descriptions.Item>
            </Descriptions>
          </Card>

          <Card title="煤质要求" style={{ marginBottom: 16 }}>
            <Descriptions column={1} size="small">
              {order.requiredQuality.calorificValue && <Descriptions.Item label="发热量">≥{order.requiredQuality.calorificValue} kcal/kg</Descriptions.Item>}
              {order.requiredQuality.ash !== undefined && <Descriptions.Item label="灰分">≤{order.requiredQuality.ash}%</Descriptions.Item>}
              {order.requiredQuality.sulfur !== undefined && <Descriptions.Item label="硫分">≤{order.requiredQuality.sulfur}%</Descriptions.Item>}
              {order.requiredQuality.totalMoisture !== undefined && <Descriptions.Item label="全水">≤{order.requiredQuality.totalMoisture}%</Descriptions.Item>}
              {order.requiredQuality.cakingIndex !== undefined && <Descriptions.Item label="G值">≥{order.requiredQuality.cakingIndex}</Descriptions.Item>}
            </Descriptions>
          </Card>

          <Card title="匹配统计">
            <Row gutter={16}>
              <Col span={12}><Statistic title="可选批次" value={allBatches.length} suffix="个" /></Col>
              <Col span={12}><Statistic title="已选批次" value={selectedBatches.length} suffix="个" /></Col>
            </Row>
            <Divider style={{ margin: '12px 0' }} />
            <Row gutter={16}>
              <Col span={12}><Statistic title="已选数量" value={totalSelectedQty} suffix="吨" valueStyle={{ color: matchRate >= 100 ? '#52c41a' : '#1890ff' }} /></Col>
              <Col span={12}><Statistic title="满足率" value={matchRate} suffix="%" valueStyle={{ color: matchRate >= 100 ? '#52c41a' : '#faad14' }} /></Col>
            </Row>
            {matchRate < 100 && matchRate > 0 && <div style={{ marginTop: 8, color: '#faad14', fontSize: 12 }}><InfoCircleOutlined /> 数量不足，还差 {formatQuantity(order.requiredQuantity - totalSelectedQty)} 吨</div>}
            {matchRate >= 100 && <div style={{ marginTop: 8, color: '#52c41a', fontSize: 12 }}><CheckCircleOutlined /> 数量已满足</div>}

            {/* 加权质量 */}
            {weightedQuality && (
              <>
                <Divider style={{ margin: '12px 0' }}>加权质量</Divider>
                <Descriptions column={1} size="small">
                  <Descriptions.Item label="热值"><span style={{ color: qualityOk ? '#52c41a' : '#ff4d4f' }}>{weightedQuality.calorificValue} kcal/kg</span></Descriptions.Item>
                  <Descriptions.Item label="灰分">{weightedQuality.ash}%</Descriptions.Item>
                  <Descriptions.Item label="硫分">{weightedQuality.sulfur}%</Descriptions.Item>
                  <Descriptions.Item label="水分">{weightedQuality.totalMoisture}%</Descriptions.Item>
                  {weightedQuality.cakingIndex && <Descriptions.Item label="G值">{weightedQuality.cakingIndex}</Descriptions.Item>}
                </Descriptions>
                {!qualityOk && <Alert type="warning" message="加权质量不满足订单要求" style={{ marginTop: 8 }} showIcon />}
              </>
            )}
          </Card>
        </Col>

        {/* 右侧：库存列表 */}
        <Col span={16}>
          <Card title="可用库存批次" extra={<span style={{ fontSize: 12, color: '#999' }}>按煤质偏差排序</span>}>
            {allBatches.length === 0 ? (
              <Empty description="暂无匹配的可用库存" />
            ) : (
              <Table
                columns={columns}
                dataSource={allBatches}
                rowKey="id"
                scroll={{ x: 1300 }}
                pagination={false}
                size="small"
                rowSelection={{
                  selectedRowKeys: selectedBatches,
                  onChange: (keys) => setSelectedBatches(keys as string[]),
                }}
              />
            )}
          </Card>
        </Col>
      </Row>
    </div>
  );
};

// ========== 主组件 ==========
const ResourceMatching: React.FC = () => {
  const { orderId } = useParams<{ orderId: string }>();
  if (orderId) return <MatchOrderDetail orderId={orderId} />;
  return <MatchOrderPool />;
};

export default ResourceMatching;
