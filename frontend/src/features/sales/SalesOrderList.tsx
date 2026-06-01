import React, { useState, useEffect, useCallback } from 'react';
import { Card, Tag, Space, Button, Input, Select, Row, Col, message, Modal, Form, DatePicker, InputNumber, Checkbox, Divider } from 'antd';
import { SearchOutlined, PlusOutlined, ReloadOutlined, EyeOutlined, RocketOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import apiClient from '../../services/api';
import StatsCard from '../../components/status/StatsCard';
import StatusTag from '../../components/status/StatusTag';
import DataTable from '../../components/tables/DataTable';
import { ORDER_STATUS_CONFIG, PRIORITY_CONFIG, PRODUCT_USAGE_CONFIG, PRODUCTS_BY_USAGE, QUALITY_TEMPLATES, DELIVERY_TERM_CONFIG, TRANSPORT_STRATEGY_CONFIG, TRANSPORT_MODE_CONFIG } from '../../utils/constants';
import { formatQuantity, getDeadlineStatus } from '../../utils/format';
import type { SalesOrder, Customer, ProductUsage, DeliveryTerm, TransportModeStrategy, TransportMode } from '../../types/domain';
import type { ColumnsType } from 'antd/es/table';

const { Option } = Select;
const { TextArea } = Input;

const SalesOrderList: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [orders, setOrders] = useState<SalesOrder[]>([]);
  const [total, setTotal] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [filters, setFilters] = useState({ status: undefined as string | undefined, keyword: undefined as string | undefined, priority: undefined as number | undefined });
  const [stats, setStats] = useState({ total: 0, pendingMatch: 0, pendingShipment: 0, shipping: 0, completed: 0 });

  // 创建订单
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [createForm] = Form.useForm();
  const [createLoading, setCreateLoading] = useState(false);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selectedUsage, setSelectedUsage] = useState<ProductUsage | undefined>();

  const loadOrders = async () => {
    setLoading(true);
    try {
      const params: any = { _page: currentPage, _limit: pageSize, _sort: 'createdAt', _order: 'desc' };
      if (filters.status) params.status = filters.status;
      if (filters.priority) params.priority = filters.priority;
      if (filters.keyword) params.q = filters.keyword;
      const data = await apiClient.get('/salesOrders', { params });
      setOrders(Array.isArray(data) ? data : []);
      const allData = await apiClient.get('/salesOrders', { params: { ...params, _page: undefined, _limit: undefined } });
      setTotal(Array.isArray(allData) ? allData.length : 0);
    } catch (error) { console.error('Failed to load orders:', error); message.error('加载订单数据失败'); } finally { setLoading(false); }
  };

  const loadStats = async () => {
    try {
      const allOrders = await apiClient.get<SalesOrder[]>('/salesOrders');
      setStats({ total: allOrders.length, pendingMatch: allOrders.filter((o) => o.status === 'pending_match').length, pendingShipment: allOrders.filter((o) => o.status === 'pending_shipment').length, shipping: allOrders.filter((o) => o.status === 'shipping').length, completed: allOrders.filter((o) => o.status === 'completed').length });
    } catch (error) { console.error('Failed to load stats:', error); }
  };

  const loadMasterData = async () => {
    try {
      const [customersData] = await Promise.all([apiClient.get<Customer[]>('/customers')]);
      setCustomers(customersData);
    } catch (error) { console.error('Failed to load master data:', error); }
  };

  useEffect(() => { loadOrders(); }, [currentPage, pageSize, filters]);
  useEffect(() => { loadStats(); loadMasterData(); }, []);

  // 用途变更时重置产品选择
  const handleUsageChange = useCallback((usage: ProductUsage) => {
    setSelectedUsage(usage);
    createForm.setFieldsValue({ productId: undefined, coalType: undefined });
    // 自动填充该用途下第一个产品的煤质模板
    const templates = QUALITY_TEMPLATES.filter(t => t.usage === usage);
    if (templates.length > 0) {
      const t = templates[0].metrics;
      createForm.setFieldsValue({ calorificValue: t.calorificValue, ash: t.ash, sulfur: t.sulfur, totalMoisture: t.totalMoisture, volatileMatter: t.volatileMatter, cakingIndex: t.cakingIndex });
    }
  }, [createForm]);

  // 产品变更时填充煤质模板
  const handleProductChange = useCallback((productId: string) => {
    const product = (PRODUCTS_BY_USAGE[selectedUsage || 'power'] || []).find(p => p.id === productId);
    if (product) {
      createForm.setFieldsValue({ coalType: product.coalType });
      // 查找对应煤质模板
      const template = QUALITY_TEMPLATES.find(t => t.usage === selectedUsage && t.productCategory === product.name);
      if (template) {
        const m = template.metrics;
        createForm.setFieldsValue({ calorificValue: m.calorificValue, ash: m.ash, sulfur: m.sulfur, totalMoisture: m.totalMoisture, volatileMatter: m.volatileMatter, cakingIndex: m.cakingIndex, particleSize: m.particleSize });
      }
    }
  }, [selectedUsage, createForm]);

  // 创建订单
  const handleCreateOrder = async (values: any) => {
    setCreateLoading(true);
    try {
      const customer = customers.find(c => c.id === values.customerId);
      const productList = PRODUCTS_BY_USAGE[values.productUsage as ProductUsage] || [];
      const product = productList.find(p => p.id === values.productId);
      const newOrder = {
        orderNo: `SO${new Date().toISOString().slice(0, 10).replace(/-/g, '')}${String(stats.total + 1).padStart(3, '0')}`,
        contractNo: values.contractNo || '',
        customerId: values.customerId, customerName: customer?.name || '',
        productUsage: values.productUsage,
        productId: values.productId, productName: product?.name || '', coalType: product?.coalType || '',
        requiredQuantity: values.requiredQuantity, shippedQuantity: 0,
        requiredQuality: { calorificValue: values.calorificValue, ash: values.ash, sulfur: values.sulfur, totalMoisture: values.totalMoisture, volatileMatter: values.volatileMatter, cakingIndex: values.cakingIndex, ashFusionTemperature: values.ashFusionTemperature, particleSize: values.particleSize },
        deliveryLocation: values.deliveryLocation, deliveryDeadline: values.deliveryDeadline.toISOString(),
        deliveryTerm: values.deliveryTerm || 'factory_delivery',
        preferredTransportModes: values.preferredTransportModes || [],
        transportModeStrategy: values.transportModeStrategy || 'system_recommend',
        allowSplitDelivery: values.allowSplitDelivery ?? true,
        allowAlternativeProduct: values.allowAlternativeProduct ?? false,
        allowQualityNegotiation: values.allowQualityNegotiation ?? false,
        allowBlending: values.allowBlending ?? true,
        priority: values.priority, status: 'pending_match',
        salespersonName: values.salespersonName || '', remark: values.remark || '',
        createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
      };
      await apiClient.post('/salesOrders', newOrder);
      message.success('订单创建成功');
      setCreateModalVisible(false);
      createForm.resetFields();
      setSelectedUsage(undefined);
      loadOrders();
      loadStats();
    } catch (error) { console.error('Failed to create order:', error); message.error('创建订单失败'); } finally { setCreateLoading(false); }
  };

  const columns: ColumnsType<SalesOrder> = [
    { title: '订单编号', dataIndex: 'orderNo', key: 'orderNo', width: 160, render: (text, record) => <Button type="link" onClick={() => navigate(`/sales/orders/${record.id}`)}>{text}</Button> },
    { title: '客户', dataIndex: 'customerName', key: 'customerName', width: 120 },
    { title: '用途', dataIndex: 'productUsage', key: 'productUsage', width: 80, render: (v) => <Tag color={PRODUCT_USAGE_CONFIG[v as ProductUsage]?.color}>{PRODUCT_USAGE_CONFIG[v as ProductUsage]?.label || v}</Tag> },
    { title: '产品', dataIndex: 'productName', key: 'productName', width: 100 },
    { title: '需求数量', dataIndex: 'requiredQuantity', key: 'requiredQuantity', width: 100, align: 'right', render: (num) => formatQuantity(num) },
    { title: '履约进度', key: 'progress', width: 120, render: (_, record) => { const p = record.requiredQuantity > 0 ? Math.round((record.shippedQuantity / record.requiredQuantity) * 100) : 0; return <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><div style={{ flex: 1, background: '#f0f0f0', height: 8, borderRadius: 4 }}><div style={{ width: `${p}%`, height: '100%', background: p === 100 ? '#52c41a' : '#1890ff', borderRadius: 4 }} /></div><span style={{ fontSize: 12 }}>{p}%</span></div>; } },
    { title: '交货条款', dataIndex: 'deliveryTerm', key: 'deliveryTerm', width: 90, render: (v) => DELIVERY_TERM_CONFIG[v as DeliveryTerm]?.label || v },
    { title: '优先级', dataIndex: 'priority', key: 'priority', width: 70, render: (p) => { const c = PRIORITY_CONFIG[p]; return c ? <Tag color={c.color}>{c.label}</Tag> : p; } },
    { title: '交货期限', dataIndex: 'deliveryDeadline', key: 'deliveryDeadline', width: 110, render: (date) => { const s = getDeadlineStatus(date); return <span style={{ color: s.color }}>{s.text}</span>; } },
    { title: '状态', dataIndex: 'status', key: 'status', width: 90, render: (status) => <StatusTag type="order" status={status} /> },
    { title: '操作', key: 'action', width: 120, fixed: 'right', render: (_, record) => <Space size="small"><Button type="link" size="small" icon={<EyeOutlined />} onClick={() => navigate(`/sales/orders/${record.id}`)}>详情</Button></Space> },
  ];

  const availableProducts = selectedUsage ? PRODUCTS_BY_USAGE[selectedUsage] || [] : [];

  return (
    <div>
      <h2 style={{ marginBottom: 16 }}>销售订单管理</h2>
      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={4}><StatsCard title="总订单数" value={stats.total} /></Col>
        <Col span={5}><StatsCard title="待匹配" value={stats.pendingMatch} valueStyle={{ color: '#faad14' }} /></Col>
        <Col span={5}><StatsCard title="待发运" value={stats.pendingShipment} valueStyle={{ color: '#1890ff' }} /></Col>
        <Col span={5}><StatsCard title="发运中" value={stats.shipping} valueStyle={{ color: '#722ed1' }} /></Col>
        <Col span={5}><StatsCard title="已完成" value={stats.completed} valueStyle={{ color: '#52c41a' }} /></Col>
      </Row>

      <Card style={{ marginBottom: 16 }}>
        <Row gutter={16} align="middle">
          <Col span={6}><Input placeholder="搜索订单编号、客户名称" prefix={<SearchOutlined />} allowClear onChange={(e) => setFilters({ ...filters, keyword: e.target.value || undefined })} /></Col>
          <Col span={4}><Select placeholder="订单状态" allowClear style={{ width: '100%' }} onChange={(value) => setFilters({ ...filters, status: value })}>{Object.entries(ORDER_STATUS_CONFIG).map(([key, config]) => <Option key={key} value={key}>{config.label}</Option>)}</Select></Col>
          <Col span={4}><Select placeholder="优先级" allowClear style={{ width: '100%' }} onChange={(value) => setFilters({ ...filters, priority: value })}>{Object.entries(PRIORITY_CONFIG).map(([key, config]) => <Option key={key} value={Number(key)}>{config.label}</Option>)}</Select></Col>
          <Col span={10} style={{ textAlign: 'right' }}><Space><Button icon={<ReloadOutlined />} onClick={loadOrders}>刷新</Button><Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateModalVisible(true)}>新建订单</Button></Space></Col>
        </Row>
      </Card>

      <Card>
        <DataTable columns={columns} dataSource={orders} rowKey="id" loading={loading} scroll={{ x: 1400 }} currentPage={currentPage} pageSize={pageSize} total={total} onPageChange={(page, size) => { setCurrentPage(page); setPageSize(size); }} />
      </Card>

      {/* ========== 新建订单对话框 ========== */}
      <Modal title="新建销售订单" open={createModalVisible} onCancel={() => { setCreateModalVisible(false); createForm.resetFields(); setSelectedUsage(undefined); }} footer={null} width={900}>
        <Form form={createForm} layout="vertical" onFinish={handleCreateOrder} initialValues={{ deliveryTerm: 'factory_delivery', transportModeStrategy: 'system_recommend', priority: 3, allowSplitDelivery: true, allowBlending: true }}>
          {/* 基本信息 */}
          <Divider orientationMargin={0}>基本信息</Divider>
          <Row gutter={16}>
            <Col span={8}>
              <Form.Item name="customerId" label="客户" rules={[{ required: true, message: '请选择客户' }]}>
                <Select placeholder="请选择客户" showSearch optionFilterProp="children">{customers.map(c => <Option key={c.id} value={c.id}>{c.name}</Option>)}</Select>
              </Form.Item>
            </Col>
            <Col span={8}><Form.Item name="contractNo" label="合同编号"><Input placeholder="请输入合同编号" /></Form.Item></Col>
            <Col span={8}>
              <Form.Item name="priority" label="优先级" rules={[{ required: true }]}>
                <Select placeholder="请选择优先级">{Object.entries(PRIORITY_CONFIG).map(([key, config]) => <Option key={key} value={Number(key)}>{config.label}</Option>)}</Select>
              </Form.Item>
            </Col>
          </Row>

          {/* 产品选择 */}
          <Divider orientationMargin={0}>产品信息</Divider>
          <Row gutter={16}>
            <Col span={8}>
              <Form.Item name="productUsage" label="产品用途分类" rules={[{ required: true, message: '请选择用途分类' }]}>
                <Select placeholder="先选用途分类" onChange={handleUsageChange}>{Object.entries(PRODUCT_USAGE_CONFIG).map(([key, config]) => <Option key={key} value={key}>{config.label}</Option>)}</Select>
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="productId" label="产品类别" rules={[{ required: true, message: '请选择产品' }]}>
                <Select placeholder={selectedUsage ? '请选择产品类别' : '请先选择用途'} disabled={!selectedUsage} showSearch optionFilterProp="children" onChange={handleProductChange}>{availableProducts.map(p => <Option key={p.id} value={p.id}>{p.name}</Option>)}</Select>
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="requiredQuantity" label="需求数量（吨）" rules={[{ required: true, message: '请输入需求数量' }]}>
                <InputNumber min={1} style={{ width: '100%' }} placeholder="请输入需求数量" />
              </Form.Item>
            </Col>
          </Row>

          {/* 煤质要求 */}
          <Divider orientationMargin={0}>煤质要求 <span style={{ fontWeight: 'normal', color: '#999', fontSize: 12 }}>（选择产品后自动填充推荐值，所有指标均可自由调整或留空）</span></Divider>
          <Card size="small" style={{ background: '#fafafa', marginBottom: 8 }}>
            <div style={{ fontSize: 12, color: '#666', marginBottom: 8 }}>
              💡 根据客户需求填写，不必全部填满。编排时只校验已填写的指标。
            </div>
            <Row gutter={16}>
              <Col span={6}><Form.Item name="calorificValue" label="≥ 发热量 (kcal/kg)"><InputNumber min={0} style={{ width: '100%' }} placeholder="如: 5000" /></Form.Item></Col>
              <Col span={6}><Form.Item name="ash" label="≤ 灰分 (%)"><InputNumber min={0} max={100} style={{ width: '100%' }} placeholder="如: 25" /></Form.Item></Col>
              <Col span={6}><Form.Item name="sulfur" label="≤ 硫分 (%)"><InputNumber min={0} max={100} step={0.01} style={{ width: '100%' }} placeholder="如: 1.0" /></Form.Item></Col>
              <Col span={6}><Form.Item name="totalMoisture" label="≤ 全水 (%)"><InputNumber min={0} max={100} style={{ width: '100%' }} placeholder="如: 15" /></Form.Item></Col>
            </Row>
            <Row gutter={16}>
              <Col span={6}><Form.Item name="volatileMatter" label="挥发分 (%)"><InputNumber min={0} max={100} style={{ width: '100%' }} placeholder="如: 28" /></Form.Item></Col>
              <Col span={6}><Form.Item name="cakingIndex" label="≥ G值（粘结指数）"><InputNumber min={0} max={100} style={{ width: '100%' }} placeholder="炼焦煤填写" /></Form.Item></Col>
              <Col span={6}><Form.Item name="ashFusionTemperature" label="≥ 灰熔点 (℃)"><InputNumber min={0} style={{ width: '100%' }} placeholder="化工煤填写" /></Form.Item></Col>
              <Col span={6}><Form.Item name="particleSize" label="粒度要求"><Input placeholder="如: 13-50mm" /></Form.Item></Col>
            </Row>
          </Card>

          {/* 交付信息 */}
          <Divider orientationMargin={0}>交付信息</Divider>
          <Row gutter={16}>
            <Col span={8}><Form.Item name="deliveryLocation" label="交货地点" rules={[{ required: true }]}><Input placeholder="请输入交货地点" /></Form.Item></Col>
            <Col span={8}><Form.Item name="deliveryDeadline" label="交付期限" rules={[{ required: true }]}><DatePicker style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={8}>
              <Form.Item name="deliveryTerm" label="交付条款">
                <Select placeholder="请选择交付条款">{Object.entries(DELIVERY_TERM_CONFIG).map(([key, config]) => <Option key={key} value={key}>{config.label}</Option>)}</Select>
              </Form.Item>
            </Col>
          </Row>

          {/* 运输偏好 */}
          <Divider orientationMargin={0}>运输偏好 <span style={{ fontWeight: 'normal', color: '#999', fontSize: 12 }}>（可多选，最终运输方案由调度编排自动生成）</span></Divider>
          <Row gutter={16}>
            <Col span={10}>
              <Form.Item name="preferredTransportModes" label="运输方式偏好">
                <Select mode="multiple" placeholder="可多选，不选则系统推荐" allowClear>{Object.entries(TRANSPORT_MODE_CONFIG).map(([key, config]) => <Option key={key} value={key}>{config.label}</Option>)}</Select>
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="transportModeStrategy" label="运输策略">
                <Select placeholder="请选择运输策略">{Object.entries(TRANSPORT_STRATEGY_CONFIG).map(([key, config]) => <Option key={key} value={key}>{config.label}</Option>)}</Select>
              </Form.Item>
            </Col>
          </Row>

          {/* 灵活选项 */}
          <Divider orientationMargin={0}>灵活选项</Divider>
          <Row gutter={16}>
            <Col span={6}><Form.Item name="allowSplitDelivery" valuePropName="checked"><Checkbox>允许分批交付</Checkbox></Form.Item></Col>
            <Col span={6}><Form.Item name="allowAlternativeProduct" valuePropName="checked"><Checkbox>允许替代产品</Checkbox></Form.Item></Col>
            <Col span={6}><Form.Item name="allowQualityNegotiation" valuePropName="checked"><Checkbox>允许质量协商</Checkbox></Form.Item></Col>
            <Col span={6}><Form.Item name="allowBlending" valuePropName="checked" initialValue={true}><Checkbox>允许配煤</Checkbox></Form.Item></Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}><Form.Item name="salespersonName" label="销售员"><Input placeholder="请输入销售员" /></Form.Item></Col>
            <Col span={12}><Form.Item name="remark" label="备注"><TextArea rows={1} placeholder="请输入备注" /></Form.Item></Col>
          </Row>

          <Form.Item style={{ textAlign: 'right' }}>
            <Space>
              <Button onClick={() => { setCreateModalVisible(false); createForm.resetFields(); setSelectedUsage(undefined); }}>取消</Button>
              <Button type="primary" htmlType="submit" loading={createLoading}>创建订单</Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default SalesOrderList;
