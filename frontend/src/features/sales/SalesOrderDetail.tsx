import React, { useState, useEffect } from 'react';
import { Card, Button, Space, Tabs, message, Spin, Modal, Form, DatePicker, InputNumber, Row, Col, Alert, Select, Checkbox, Divider, Input } from 'antd';
import { ArrowLeftOutlined, RocketOutlined, EditOutlined, ReloadOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { useParams, useNavigate } from 'react-router-dom';
import apiClient from '../../services/api';
import { PRODUCT_USAGE_CONFIG, PRODUCTS_BY_USAGE, QUALITY_TEMPLATES, DELIVERY_TERM_CONFIG } from '../../utils/constants';
import { autoOrchestrate } from '../../services/orchestrationEngine';
import OrchestrationFlowCanvas from '../../components/orchestration/OrchestrationFlowCanvas';
import type { SalesOrder, MatchPlan, ShipmentPlan, DispatchOrchestrationPlan, ProductUsage, DemandVersion } from '../../types/domain';
import { OrderStatusSteps, OrderBasicInfo, OrderQualityRequirements, OrderOperationTimeline, ShipmentPlanTable } from './components';

const { Option } = Select;

const SalesOrderDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [order, setOrder] = useState<SalesOrder | null>(null);
  const [matchPlans, setMatchPlans] = useState<MatchPlan[]>([]);
  const [shipmentPlans, setShipmentPlans] = useState<ShipmentPlan[]>([]);
  const [orchestrationPlan, setOrchestrationPlan] = useState<DispatchOrchestrationPlan | null>(null);
  const [orchestrating, setOrchestrating] = useState(false);

  const [editDemandVisible, setEditDemandVisible] = useState(false);
  const [editForm] = Form.useForm();
  const [editLoading, setEditLoading] = useState(false);
  const [selectedUsage, setSelectedUsage] = useState<ProductUsage | undefined>();

  const [shipmentModalVisible, setShipmentModalVisible] = useState(false);
  const [shipmentForm] = Form.useForm();
  const [shipmentLoading, setShipmentLoading] = useState(false);

  const loadOrderDetail = async () => {
    setLoading(true);
    try {
      const orderData = await apiClient.get<SalesOrder>(`/salesOrders/${id}`);
      setOrder(orderData);
      setSelectedUsage(orderData.productUsage);
      const matchData = await apiClient.get<MatchPlan[]>(`/matchPlans`, { params: { orderId: id } });
      setMatchPlans(matchData);
      const shipmentData = await apiClient.get<ShipmentPlan[]>(`/shipmentPlans`, { params: { orderId: id } });
      setShipmentPlans(shipmentData);
      try {
        const orchData = await apiClient.get(`/orchestrationPlans`, { params: { orderId: id } });
        if (Array.isArray(orchData) && orchData.length > 0) setOrchestrationPlan(orchData[0]);
      } catch {
        const keys = Object.keys(localStorage).filter(k => k.startsWith('orchestration_'));
        for (const key of keys) {
          try { const stored = JSON.parse(localStorage.getItem(key) || ''); if (stored.orderId === id) { setOrchestrationPlan(stored); break; } } catch { /* ignore */ }
        }
      }
    } catch (error) { console.error('Failed to load order detail:', error); message.error('加载订单详情失败'); } finally { setLoading(false); }
  };

  useEffect(() => { loadOrderDetail(); }, [id]);

  const handleAutoOrchestrate = async () => {
    if (!order) return;
    setOrchestrating(true);
    try {
      const plan = await autoOrchestrate(order);
      try { await apiClient.post('/orchestrationPlans', plan); } catch { localStorage.setItem(`orchestration_${plan.id}`, JSON.stringify(plan)); }
      setOrchestrationPlan(plan);
      if (plan.matchType === 'infeasible') {
        message.warning('无法自动生成调度方案，请检查需求或库存');
      } else {
        message.success('调度方案已生成');
      }
      loadOrderDetail();
    } catch (error) { console.error('Auto orchestrate failed:', error); message.error('自动编排失败'); } finally { setOrchestrating(false); }
  };

  const handleEditDemand = () => {
    if (!order) return;
    editForm.setFieldsValue({
      productUsage: order.productUsage,
      productId: order.productId,
      requiredQuantity: order.requiredQuantity,
      calorificValue: order.requiredQuality.calorificValue,
      ash: order.requiredQuality.ash,
      sulfur: order.requiredQuality.sulfur,
      totalMoisture: order.requiredQuality.totalMoisture,
      volatileMatter: order.requiredQuality.volatileMatter,
      cakingIndex: order.requiredQuality.cakingIndex,
      deliveryLocation: order.deliveryLocation,
      deliveryDeadline: order.deliveryDeadline ? dayjs(order.deliveryDeadline) : undefined,
      deliveryTerm: order.deliveryTerm,
      preferredTransportModes: order.preferredTransportModes || [],
      transportModeStrategy: order.transportModeStrategy || 'system_recommend',
      allowSplitDelivery: order.allowSplitDelivery ?? true,
      allowAlternativeProduct: order.allowAlternativeProduct ?? false,
      allowQualityNegotiation: order.allowQualityNegotiation ?? false,
      allowBlending: order.allowBlending ?? true,
    });
    setSelectedUsage(order.productUsage);
    setEditDemandVisible(true);
  };

  const handleSaveDemand = async (values: unknown) => {
    if (!order) return;
    const v = values as Record<string, unknown>;
    setEditLoading(true);
    try {
      const productList = PRODUCTS_BY_USAGE[v.productUsage as ProductUsage] || [];
      const product = productList.find(p => p.id === v.productId);
      const demandVersion: DemandVersion = {
        id: `dv-${Date.now()}`, orderId: order.id, versionNo: Date.now(),
        changedFields: [], oldValue: {}, newValue: {},
        changedBy: '调度员', changedAt: new Date().toISOString(), negotiationStatus: 'draft',
      };
      const changed: string[] = [];
      if (v.productUsage !== order.productUsage) { changed.push('产品用途'); demandVersion.oldValue.productUsage = order.productUsage; demandVersion.newValue.productUsage = v.productUsage as string; }
      if (v.productId !== order.productId) { changed.push('产品类别'); demandVersion.oldValue.productId = order.productId; demandVersion.newValue.productId = v.productId as string; }
      if (v.requiredQuantity !== order.requiredQuantity) { changed.push('需求数量'); demandVersion.oldValue.requiredQuantity = order.requiredQuantity; demandVersion.newValue.requiredQuantity = v.requiredQuantity as number; }
      if (v.calorificValue !== order.requiredQuality.calorificValue) { changed.push('发热量'); demandVersion.oldValue.calorificValue = order.requiredQuality.calorificValue; demandVersion.newValue.calorificValue = v.calorificValue as number; }
      if (v.sulfur !== order.requiredQuality.sulfur) { changed.push('硫分'); demandVersion.oldValue.sulfur = order.requiredQuality.sulfur; demandVersion.newValue.sulfur = v.sulfur as number; }
      if (v.ash !== order.requiredQuality.ash) { changed.push('灰分'); demandVersion.oldValue.ash = order.requiredQuality.ash; demandVersion.newValue.ash = v.ash as number; }
      demandVersion.changedFields = changed;

      const deliveryDeadline = v.deliveryDeadline as dayjs.Dayjs | undefined;
      const updatedOrder = {
        ...order,
        productUsage: v.productUsage as string,
        productId: v.productId as string,
        productName: product?.name || order.productName,
        coalType: product?.coalType || order.coalType,
        requiredQuantity: v.requiredQuantity as number,
        requiredQuality: { calorificValue: v.calorificValue as number, ash: v.ash as number, sulfur: v.sulfur as number, totalMoisture: v.totalMoisture as number, volatileMatter: v.volatileMatter as number, cakingIndex: v.cakingIndex as number },
        deliveryLocation: v.deliveryLocation as string,
        deliveryDeadline: deliveryDeadline?.toISOString() || order.deliveryDeadline,
        deliveryTerm: v.deliveryTerm as string || order.deliveryTerm,
        preferredTransportModes: (v.preferredTransportModes as string[]) || [],
        transportModeStrategy: v.transportModeStrategy as string || 'system_recommend',
        allowSplitDelivery: v.allowSplitDelivery as boolean ?? true,
        allowAlternativeProduct: v.allowAlternativeProduct as boolean ?? false,
        allowQualityNegotiation: v.allowQualityNegotiation as boolean ?? false,
        allowBlending: v.allowBlending as boolean ?? true,
        updatedAt: new Date().toISOString(),
      };
      await apiClient.patch(`/salesOrders/${order.id}`, updatedOrder);
      try { await apiClient.post('/demandVersions', demandVersion); } catch { /* mock模式忽略 */ }
      message.success(`需求已更新，变更字段: ${changed.join('、') || '无变更'}`);
      setEditDemandVisible(false);
      editForm.resetFields();
      setOrchestrationPlan(null);
      loadOrderDetail();
    } catch (error) { console.error('Failed to save demand:', error); message.error('保存需求失败'); } finally { setEditLoading(false); }
  };

  const handleCreateShipment = async (values: unknown) => {
    if (!order) return;
    const v = values as Record<string, unknown>;
    setShipmentLoading(true);
    try {
      const confirmedMatch = matchPlans.find(m => m.status === 'confirmed');
      if (!confirmedMatch) { message.error('没有已确认的匹配方案'); return; }
      const recommendedMode = orchestrationPlan?.transportPlan?.segments?.[0]?.transportMode || (order.preferredTransportModes?.[0] as string) || 'truck';
      const plannedDepartureTime = v.plannedDepartureTime as dayjs.Dayjs;
      const plannedArrivalTime = v.plannedArrivalTime as dayjs.Dayjs;
      const newShipment = {
        shipmentNo: `SP${new Date().toISOString().slice(0, 10).replace(/-/g, '')}${String(shipmentPlans.length + 1).padStart(3, '0')}`,
        orderId: order.id, orderNo: order.orderNo, customerId: order.customerId, customerName: order.customerName,
        matchPlanId: confirmedMatch.id, productId: order.productId, productName: order.productName,
        quantity: v.quantity as number, fromLocationId: 'sy-001', fromLocationName: '一号煤场',
        toLocation: order.deliveryLocation, transportMode: (v.transportMode as string) || recommendedMode,
        plannedDepartureTime: plannedDepartureTime.toISOString(),
        plannedArrivalTime: plannedArrivalTime.toISOString(),
        vehicleNo: (v.vehicleNo as string) || '', carrierName: (v.carrierName as string) || '',
        status: 'planned', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
      };
      await apiClient.post('/shipmentPlans', newShipment);
      await apiClient.patch(`/salesOrders/${order.id}`, { status: 'pending_shipment', updatedAt: new Date().toISOString() });
      message.success('发运计划创建成功');
      setShipmentModalVisible(false);
      shipmentForm.resetFields();
      loadOrderDetail();
    } catch (error) { console.error('Failed to create shipment:', error); message.error('创建发运计划失败'); } finally { setShipmentLoading(false); }
  };

  const handleConfirmArrival = async (shipmentId: string) => {
    try {
      await apiClient.patch(`/shipmentPlans/${shipmentId}`, { status: 'arrived', actualArrivalTime: new Date().toISOString(), updatedAt: new Date().toISOString() });
      const shipment = shipmentPlans.find(s => s.id === shipmentId);
      if (shipment) {
        const all = await apiClient.get<ShipmentPlan[]>('/shipmentPlans', { params: { orderId: order!.id } });
        const arrived = all.filter(s => s.status === 'arrived' || s.status === 'completed');
        const total = arrived.reduce((sum, s) => sum + s.quantity, 0);
        if (total >= order!.requiredQuantity) {
          await apiClient.patch(`/salesOrders/${order!.id}`, { status: 'completed', shippedQuantity: total, updatedAt: new Date().toISOString() });
          message.success('订单已完成');
        }
      }
      message.success('已确认到达');
      loadOrderDetail();
    } catch (error) { console.error('Failed to confirm arrival:', error); message.error('确认到达失败'); }
  };

  if (loading) return <div style={{ textAlign: 'center', padding: 100 }}><Spin size="large" /></div>;
  if (!order) return <div style={{ textAlign: 'center', padding: 100 }}>订单不存在</div>;

  const isFailed = orchestrationPlan?.matchType === 'infeasible';
  const remainingQuantity = order.requiredQuantity - order.shippedQuantity;
  const availableProducts = selectedUsage ? PRODUCTS_BY_USAGE[selectedUsage] || [] : [];

  return (
    <div style={{ padding: 16 }}>
      <Space style={{ marginBottom: 16 }}>
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/sales')}>返回</Button>
        <Button type="primary" icon={<RocketOutlined />} onClick={handleAutoOrchestrate} loading={orchestrating}>自动编排</Button>
        {orchestrationPlan && <Button icon={<EditOutlined />} onClick={handleEditDemand}>编辑需求</Button>}
        <Button icon={<ReloadOutlined />} onClick={loadOrderDetail}>刷新</Button>
      </Space>

      <OrderStatusSteps currentStatus={order.status} />

      <OrderBasicInfo order={order} />
      <OrderQualityRequirements order={order} />

      <Card>
        <Tabs defaultActiveKey={orchestrationPlan ? 'orchestration' : 'shipmentPlans'}>
          {orchestrationPlan && (
            <Tabs.TabPane tab={<span><RocketOutlined /> 调度编排</span>} key="orchestration">
              <div style={{ marginBottom: 16 }}><OrchestrationFlowCanvas plan={orchestrationPlan} /></div>
              <div style={{ textAlign: 'center' }}>
                <Space>
                  <Button type="primary" onClick={() => navigate(`/orchestration/${orchestrationPlan.id}`)}>查看编排方案详情</Button>
                  <Button onClick={() => navigate(`/map?chainId=${orchestrationPlan.id}`)}>查看地图链路</Button>
                  {isFailed && <Button icon={<EditOutlined />} onClick={handleEditDemand}>编辑需求</Button>}
                </Space>
              </div>
            </Tabs.TabPane>
          )}
          <Tabs.TabPane tab={`发运计划 (${shipmentPlans.length})`} key="shipmentPlans">
            <ShipmentPlanTable shipments={shipmentPlans} />
          </Tabs.TabPane>
          <Tabs.TabPane tab="操作日志" key="logs">
            <OrderOperationTimeline order={order} orchestrationPlan={orchestrationPlan} />
          </Tabs.TabPane>
        </Tabs>
      </Card>

      <Modal title="生成发运计划" open={shipmentModalVisible} onCancel={() => { setShipmentModalVisible(false); shipmentForm.resetFields(); }} footer={null} width={600}>
        <Form form={shipmentForm} layout="vertical" onFinish={handleCreateShipment} initialValues={{ quantity: remainingQuantity > 0 ? remainingQuantity : order.requiredQuantity, transportMode: orchestrationPlan?.transportPlan?.segments?.[0]?.transportMode || order.preferredTransportModes?.[0] || 'truck' }}>
          <Form.Item name="quantity" label="发运数量（吨）" rules={[{ required: true }]}><InputNumber min={1} max={remainingQuantity > 0 ? remainingQuantity : order.requiredQuantity} style={{ width: '100%' }} /></Form.Item>
          <Form.Item name="transportMode" label="运输方式" rules={[{ required: true }]}>
            <Select placeholder="请选择运输方式">
              <Option value="truck">汽运</Option>
              <Option value="rail">铁运</Option>
              <Option value="ship">水运</Option>
            </Select>
          </Form.Item>
          <Row gutter={16}>
            <Col span={12}><Form.Item name="plannedDepartureTime" label="计划发运时间" rules={[{ required: true }]}><DatePicker showTime style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={12}><Form.Item name="plannedArrivalTime" label="计划到货时间" rules={[{ required: true }]}><DatePicker showTime style={{ width: '100%' }} /></Form.Item></Col>
          </Row>
          <Form.Item style={{ textAlign: 'right' }}><Space><Button onClick={() => { setShipmentModalVisible(false); shipmentForm.resetFields(); }}>取消</Button><Button type="primary" htmlType="submit" loading={shipmentLoading}>创建发运计划</Button></Space></Form.Item>
        </Form>
      </Modal>

      <Modal title="编辑客户需求" open={editDemandVisible} onCancel={() => { setEditDemandVisible(false); editForm.resetFields(); }} footer={null} width={900}>
        <Alert type="warning" showIcon message="修改需求后需要重新执行自动编排" description="修改煤质、数量、交期等要求后，旧的编排方案将失效，需要重新生成。" style={{ marginBottom: 16 }} />
        <Form form={editForm} layout="vertical" onFinish={handleSaveDemand}>
          <Divider orientationMargin={0}>产品信息</Divider>
          <Row gutter={16}>
            <Col span={8}>
              <Form.Item name="productUsage" label="产品用途分类" rules={[{ required: true }]}>
                <Select placeholder="先选用途" onChange={(v: ProductUsage) => { setSelectedUsage(v); editForm.setFieldsValue({ productId: undefined }); }}>{Object.entries(PRODUCT_USAGE_CONFIG).map(([key, config]) => <Option key={key} value={key}>{config.label}</Option>)}</Select>
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="productId" label="产品类别" rules={[{ required: true }]}>
                <Select placeholder={selectedUsage ? '请选择' : '请先选择用途'} disabled={!selectedUsage} showSearch>{availableProducts.map(p => <Option key={p.id} value={p.id}>{p.name}</Option>)}</Select>
              </Form.Item>
            </Col>
            <Col span={8}><Form.Item name="requiredQuantity" label="需求数量（吨）" rules={[{ required: true }]}><InputNumber min={1} style={{ width: '100%' }} /></Form.Item></Col>
          </Row>

          <Divider orientationMargin={0}>煤质要求</Divider>
          <Row gutter={16}>
            <Col span={8}><Form.Item name="calorificValue" label="发热量(kcal/kg)"><InputNumber min={0} style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={8}><Form.Item name="ash" label="灰分(%)"><InputNumber min={0} max={100} step={0.1} style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={8}><Form.Item name="sulfur" label="硫分(%)"><InputNumber min={0} max={100} step={0.01} style={{ width: '100%' }} /></Form.Item></Col>
          </Row>
          <Row gutter={16}>
            <Col span={8}><Form.Item name="totalMoisture" label="全水(%)"><InputNumber min={0} max={100} step={0.1} style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={8}><Form.Item name="volatileMatter" label="挥发分(%)"><InputNumber min={0} max={100} step={0.1} style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={8}><Form.Item name="cakingIndex" label="G值"><InputNumber min={0} max={100} style={{ width: '100%' }} /></Form.Item></Col>
          </Row>

          <Divider orientationMargin={0}>交货信息</Divider>
          <Row gutter={16}>
            <Col span={12}><Form.Item name="deliveryLocation" label="交货地点" rules={[{ required: true }]}><Input /></Form.Item></Col>
            <Col span={12}><Form.Item name="deliveryDeadline" label="交货期限" rules={[{ required: true }]}><DatePicker style={{ width: '100%' }} /></Form.Item></Col>
          </Row>
          <Row gutter={16}>
            <Col span={8}><Form.Item name="deliveryTerm" label="交货条件"><Select>{Object.entries(DELIVERY_TERM_CONFIG).map(([key, c]) => <Option key={key} value={key}>{c.label}</Option>)}</Select></Form.Item></Col>
            <Col span={8}><Form.Item name="transportModeStrategy" label="运输策略"><Select>{Object.entries({ system_recommend: { label: '系统推荐' }, cost_first: { label: '成本优先' }, speed_first: { label: '速度优先' } }).map(([key, c]) => <Option key={key} value={key}>{(c as { label: string }).label}</Option>)}</Select></Form.Item></Col>
            <Col span={8}><Form.Item name="preferredTransportModes" label="运输偏好"><Select mode="multiple" placeholder="选择运输方式">{Object.entries({ truck: { label: '汽运' }, rail: { label: '铁运' }, ship: { label: '水运' } }).map(([key, c]) => <Option key={key} value={key}>{(c as { label: string }).label}</Option>)}</Select></Form.Item></Col>
          </Row>

          <Divider orientationMargin={0}>灵活选项</Divider>
          <Row gutter={16}>
            <Col span={6}><Form.Item name="allowSplitDelivery" valuePropName="checked"><Checkbox>允许分批交付</Checkbox></Form.Item></Col>
            <Col span={6}><Form.Item name="allowAlternativeProduct" valuePropName="checked"><Checkbox>允许替代产品</Checkbox></Form.Item></Col>
            <Col span={6}><Form.Item name="allowQualityNegotiation" valuePropName="checked"><Checkbox>允许质量协商</Checkbox></Form.Item></Col>
            <Col span={6}><Form.Item name="allowBlending" valuePropName="checked"><Checkbox>允许配煤</Checkbox></Form.Item></Col>
          </Row>

          <Form.Item style={{ textAlign: 'right', marginTop: 16 }}>
            <Space><Button onClick={() => { setEditDemandVisible(false); editForm.resetFields(); }}>取消</Button><Button type="primary" htmlType="submit" loading={editLoading}>保存需求</Button></Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default SalesOrderDetail;