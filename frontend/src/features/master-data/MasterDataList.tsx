import React, { useState, useEffect } from 'react';
import { Card, Table, Tag, Space, Button, Tabs, message, Row, Col, Statistic, Input, Select } from 'antd';
import {
  ReloadOutlined, PlusOutlined, FundOutlined, InboxOutlined, ExperimentOutlined,
  DatabaseOutlined, MergeOutlined, HomeOutlined, TruckOutlined, GlobalOutlined,
  ShopOutlined, TeamOutlined, AppstoreOutlined, SearchOutlined, SettingOutlined, NodeIndexOutlined,
} from '@ant-design/icons';
import apiClient from '../../services/api';
import {
  NODE_STATUS_CONFIG, STOCKYARD_TYPE_CONFIG, PRODUCT_SILO_TYPE_CONFIG,
  PORT_TYPE_CONFIG, PRODUCT_USAGE_CONFIG, CHAIN_LINK_TRANSPORT_CONFIG,
} from '../../utils/constants';
import { formatQuantity } from '../../utils/format';
import type {
  Mine, RawCoalSilo, WashingPlant, ProductSilo, BlendingCenter,
  Stockyard, RailStation, Port, Customer, CoalProduct, TransportRoute2,
} from '../../types/domain';
import type { ColumnsType } from 'antd/es/table';

const { TabPane } = Tabs;
const { Option } = Select;

const MasterDataList: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('mines');

  // 数据状态
  const [mines, setMines] = useState<Mine[]>([]);
  const [rawCoalSilos, setRawCoalSilos] = useState<RawCoalSilo[]>([]);
  const [washingPlants, setWashingPlants] = useState<WashingPlant[]>([]);
  const [productSilos, setProductSilos] = useState<ProductSilo[]>([]);
  const [blendingCenters, setBlendingCenters] = useState<BlendingCenter[]>([]);
  const [stockyards, setStockyards] = useState<Stockyard[]>([]);
  const [railStations, setRailStations] = useState<RailStation[]>([]);
  const [ports, setPorts] = useState<Port[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<CoalProduct[]>([]);
  const [transportRoutes, setTransportRoutes] = useState<TransportRoute2[]>([]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [minesD, silosD, washD, prodSiloD, blendD, yardsD, stationsD, portsD, custD, prodD, routesD] = await Promise.all([
        apiClient.get('/mines').catch(() => []),
        apiClient.get('/rawCoalSilos').catch(() => []),
        apiClient.get('/washingPlants').catch(() => []),
        apiClient.get('/productSilos').catch(() => []),
        apiClient.get('/blendingCenters').catch(() => []),
        apiClient.get('/stockyards').catch(() => []),
        apiClient.get('/railStations').catch(() => []),
        apiClient.get('/ports').catch(() => []),
        apiClient.get('/customers').catch(() => []),
        apiClient.get('/coalProducts').catch(() => []),
        apiClient.get('/transportRoutes').catch(() => []),
      ]);
      setMines(minesD as Mine[]);
      setRawCoalSilos(silosD as RawCoalSilo[]);
      setWashingPlants(washD as WashingPlant[]);
      setProductSilos(prodSiloD as ProductSilo[]);
      setBlendingCenters(blendD as BlendingCenter[]);
      setStockyards(yardsD as Stockyard[]);
      setRailStations(stationsD as RailStation[]);
      setPorts(portsD as Port[]);
      setCustomers(custD as Customer[]);
      setProducts(prodD as CoalProduct[]);
      setTransportRoutes(routesD as TransportRoute2[]);
    } catch (error) {
      console.error('Failed to load master data:', error);
      message.error('加载基础数据失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  // ========== 表格列定义 ==========

  const mineColumns: ColumnsType<Mine> = [
    { title: '编码', dataIndex: 'code', key: 'code', width: 80 },
    { title: '矿井名称', dataIndex: 'name', key: 'name', width: 120 },
    { title: '所属公司', dataIndex: 'companyName', key: 'companyName', width: 120 },
    { title: '区域', dataIndex: 'region', key: 'region', width: 80 },
    { title: '位置', dataIndex: 'location', key: 'location', width: 120 },
    { title: '可产煤种', dataIndex: 'coalTypes', key: 'coalTypes', width: 150, render: (v: string[]) => v?.join('、') },
    { title: '日产能力', dataIndex: 'dailyCapacity', key: 'dailyCapacity', width: 100, align: 'right', render: (n: number) => `${formatQuantity(n)} 吨` },
    { title: '今日产量', dataIndex: 'currentOutput', key: 'currentOutput', width: 100, align: 'right', render: (n: number) => `${formatQuantity(n)} 吨` },
    { title: '状态', dataIndex: 'status', key: 'status', width: 80, render: (s: string) => { const c = NODE_STATUS_CONFIG[s]; return c ? <Tag color={c.color}>{c.label}</Tag> : s; } },
  ];

  const rawCoalSiloColumns: ColumnsType<RawCoalSilo> = [
    { title: '编码', dataIndex: 'code', key: 'code', width: 80 },
    { title: '原煤仓名称', dataIndex: 'name', key: 'name', width: 160 },
    { title: '所属公司', dataIndex: 'companyName', key: 'companyName', width: 120 },
    { title: '关联矿井', dataIndex: 'mineName', key: 'mineName', width: 100 },
    { title: '煤种', dataIndex: 'coalType', key: 'coalType', width: 80 },
    { title: '仓容', dataIndex: 'capacity', key: 'capacity', width: 100, align: 'right', render: (n: number) => `${formatQuantity(n)} 吨` },
    { title: '当前库存', dataIndex: 'currentStock', key: 'currentStock', width: 100, align: 'right', render: (n: number) => `${formatQuantity(n)} 吨` },
    { title: '可用量', dataIndex: 'availableQuantity', key: 'availableQuantity', width: 100, align: 'right', render: (n: number) => <span style={{ color: '#52c41a' }}>{formatQuantity(n)} 吨</span> },
    { title: '状态', dataIndex: 'status', key: 'status', width: 80, render: (s: string) => { const c = NODE_STATUS_CONFIG[s]; return c ? <Tag color={c.color}>{c.label}</Tag> : s; } },
  ];

  const washingPlantColumns: ColumnsType<WashingPlant> = [
    { title: '编码', dataIndex: 'code', key: 'code', width: 80 },
    { title: '选煤厂名称', dataIndex: 'name', key: 'name', width: 120 },
    { title: '所属公司', dataIndex: 'companyName', key: 'companyName', width: 120 },
    { title: '位置', dataIndex: 'location', key: 'location', width: 120 },
    { title: '工艺类型', dataIndex: 'processType', key: 'processType', width: 80 },
    { title: '日入洗能力', dataIndex: 'dailyInputCapacity', key: 'dailyInputCapacity', width: 100, align: 'right', render: (n: number) => `${formatQuantity(n)} 吨` },
    { title: '今日入洗', dataIndex: 'currentInputQuantity', key: 'currentInputQuantity', width: 100, align: 'right', render: (n: number) => `${formatQuantity(n || 0)} 吨` },
    { title: '精煤产率', dataIndex: 'concentrateYieldRate', key: 'concentrateYieldRate', width: 80, render: (n: number) => `${n}%` },
    { title: '支持煤种', dataIndex: 'supportedCoalTypes', key: 'supportedCoalTypes', width: 120, render: (v: string[]) => v?.join('、') },
    { title: '状态', dataIndex: 'status', key: 'status', width: 80, render: (s: string) => { const c = NODE_STATUS_CONFIG[s]; return c ? <Tag color={c.color}>{c.label}</Tag> : s; } },
  ];

  const productSiloColumns: ColumnsType<ProductSilo> = [
    { title: '编码', dataIndex: 'code', key: 'code', width: 80 },
    { title: '产品仓名称', dataIndex: 'name', key: 'name', width: 160 },
    { title: '所属选煤厂', dataIndex: 'washingPlantName', key: 'washingPlantName', width: 120 },
    { title: '产品类型', dataIndex: 'productType', key: 'productType', width: 80, render: (s: string) => { const c = PRODUCT_SILO_TYPE_CONFIG[s]; return c ? <Tag color={c.color}>{c.label}</Tag> : s; } },
    { title: '仓容', dataIndex: 'capacity', key: 'capacity', width: 100, align: 'right', render: (n: number) => `${formatQuantity(n)} 吨` },
    { title: '当前库存', dataIndex: 'currentStock', key: 'currentStock', width: 100, align: 'right', render: (n: number) => `${formatQuantity(n)} 吨` },
    { title: '可用量', dataIndex: 'availableQuantity', key: 'availableQuantity', width: 100, align: 'right', render: (n: number) => <span style={{ color: '#52c41a' }}>{formatQuantity(n)} 吨</span> },
    { title: '热值', key: 'cv', width: 100, render: (_: any, r: ProductSilo) => r.quality?.calorificValue ? `${r.quality.calorificValue} kcal/kg` : '-' },
    { title: '状态', dataIndex: 'status', key: 'status', width: 80, render: (s: string) => { const c = NODE_STATUS_CONFIG[s]; return c ? <Tag color={c.color}>{c.label}</Tag> : s; } },
  ];

  const blendingCenterColumns: ColumnsType<BlendingCenter> = [
    { title: '编码', dataIndex: 'code', key: 'code', width: 80 },
    { title: '配煤中心名称', dataIndex: 'name', key: 'name', width: 140 },
    { title: '所属公司', dataIndex: 'companyName', key: 'companyName', width: 120 },
    { title: '位置', dataIndex: 'location', key: 'location', width: 120 },
    { title: '日配煤能力', dataIndex: 'dailyBlendingCapacity', key: 'dailyBlendingCapacity', width: 100, align: 'right', render: (n: number) => `${formatQuantity(n)} 吨` },
    { title: '今日配煤', dataIndex: 'currentBlendingQuantity', key: 'currentBlendingQuantity', width: 100, align: 'right', render: (n: number) => `${formatQuantity(n || 0)} 吨` },
    { title: '支持用途', dataIndex: 'supportedUsages', key: 'supportedUsages', width: 150, render: (v: string[]) => v?.map(u => <Tag key={u}>{PRODUCT_USAGE_CONFIG[u as keyof typeof PRODUCT_USAGE_CONFIG]?.label || u}</Tag>) },
    { title: '配比精度', dataIndex: 'blendingAccuracy', key: 'blendingAccuracy', width: 80, render: (n: number) => n ? `${n}%` : '-' },
    { title: '状态', dataIndex: 'status', key: 'status', width: 80, render: (s: string) => { const c = NODE_STATUS_CONFIG[s]; return c ? <Tag color={c.color}>{c.label}</Tag> : s; } },
  ];

  const stockyardColumns: ColumnsType<Stockyard> = [
    { title: '编码', dataIndex: 'code', key: 'code', width: 80 },
    { title: '煤场名称', dataIndex: 'name', key: 'name', width: 140 },
    { title: '所属公司', dataIndex: 'companyName', key: 'companyName', width: 120 },
    { title: '煤场类型', dataIndex: 'stockyardType', key: 'stockyardType', width: 100, render: (s: string) => { const c = STOCKYARD_TYPE_CONFIG[s]; return c ? <Tag color={c.color}>{c.label}</Tag> : s; } },
    { title: '库容', dataIndex: 'capacity', key: 'capacity', width: 100, align: 'right', render: (n: number) => `${formatQuantity(n)} 吨` },
    { title: '当前库存', dataIndex: 'currentStock', key: 'currentStock', width: 100, align: 'right', render: (n: number) => `${formatQuantity(n)} 吨` },
    { title: '可用量', dataIndex: 'availableQuantity', key: 'availableQuantity', width: 100, align: 'right', render: (n: number) => <span style={{ color: '#52c41a' }}>{formatQuantity(n)} 吨</span> },
    { title: '锁定量', dataIndex: 'lockedQuantity', key: 'lockedQuantity', width: 100, align: 'right', render: (n: number) => <span style={{ color: '#faad14' }}>{formatQuantity(n)} 吨</span> },
    { title: '状态', dataIndex: 'status', key: 'status', width: 80, render: (s: string) => { const c = NODE_STATUS_CONFIG[s]; return c ? <Tag color={c.color}>{c.label}</Tag> : s; } },
  ];

  const railStationColumns: ColumnsType<RailStation> = [
    { title: '编码', dataIndex: 'code', key: 'code', width: 80 },
    { title: '站台名称', dataIndex: 'name', key: 'name', width: 120 },
    { title: '所属公司', dataIndex: 'companyName', key: 'companyName', width: 120 },
    { title: '位置', dataIndex: 'location', key: 'location', width: 120 },
    { title: '日装车能力', dataIndex: 'dailyLoadingCapacity', key: 'dailyLoadingCapacity', width: 100, align: 'right', render: (n: number) => `${formatQuantity(n)} 吨` },
    { title: '股道数', dataIndex: 'trackCount', key: 'trackCount', width: 80 },
    { title: '装车系统', dataIndex: 'loadingSystem', key: 'loadingSystem', width: 100 },
    { title: '今日车皮计划', dataIndex: 'currentCarPlan', key: 'currentCarPlan', width: 100 },
    { title: '今日已装量', dataIndex: 'currentLoadedQuantity', key: 'currentLoadedQuantity', width: 100, align: 'right', render: (n: number) => `${formatQuantity(n || 0)} 吨` },
    { title: '状态', dataIndex: 'status', key: 'status', width: 80, render: (s: string) => { const c = NODE_STATUS_CONFIG[s]; return c ? <Tag color={c.color}>{c.label}</Tag> : s; } },
  ];

  const portColumns: ColumnsType<Port> = [
    { title: '编码', dataIndex: 'code', key: 'code', width: 80 },
    { title: '港口名称', dataIndex: 'name', key: 'name', width: 120 },
    { title: '所属公司', dataIndex: 'companyName', key: 'companyName', width: 120 },
    { title: '位置', dataIndex: 'location', key: 'location', width: 120 },
    { title: '港口类型', dataIndex: 'portType', key: 'portType', width: 80, render: (s: string) => { const c = PORT_TYPE_CONFIG[s]; return c ? c.label : s; } },
    { title: '日装船能力', dataIndex: 'dailyLoadingCapacity', key: 'dailyLoadingCapacity', width: 100, align: 'right', render: (n: number) => `${formatQuantity(n)} 吨` },
    { title: '堆场容量', dataIndex: 'yardCapacity', key: 'yardCapacity', width: 100, align: 'right', render: (n: number) => `${formatQuantity(n)} 吨` },
    { title: '当前库存', dataIndex: 'currentStock', key: 'currentStock', width: 100, align: 'right', render: (n: number) => `${formatQuantity(n)} 吨` },
    { title: '泊位数', dataIndex: 'berthCount', key: 'berthCount', width: 80 },
    { title: '状态', dataIndex: 'status', key: 'status', width: 80, render: (s: string) => { const c = NODE_STATUS_CONFIG[s]; return c ? <Tag color={c.color}>{c.label}</Tag> : s; } },
  ];

  const customerColumns: ColumnsType<Customer> = [
    { title: '编码', dataIndex: 'code', key: 'code', width: 80 },
    { title: '客户名称', dataIndex: 'name', key: 'name', width: 140 },
    { title: '联系人', dataIndex: 'contactPerson', key: 'contactPerson', width: 80 },
    { title: '电话', dataIndex: 'contactPhone', key: 'contactPhone', width: 120 },
    { title: '地址', dataIndex: 'address', key: 'address', width: 150 },
    { title: '信用等级', dataIndex: 'creditLevel', key: 'creditLevel', width: 80, render: (l: string) => <Tag color={l === 'A' ? '#52c41a' : l === 'B' ? '#1890ff' : l === 'C' ? '#faad14' : '#ff4d4f'}>{l}级</Tag> },
    { title: '客户类型', dataIndex: 'customerType', key: 'customerType', width: 80, render: (t: string) => { const m: Record<string, { label: string; color: string }> = { long_term: { label: '长协', color: 'blue' }, spot: { label: '现货', color: 'default' }, guaranteed: { label: '保供', color: 'red' } }; const c = m[t]; return c ? <Tag color={c.color}>{c.label}</Tag> : t; } },
    { title: '日接收能力', dataIndex: 'receivingCapacity', key: 'receivingCapacity', width: 100, align: 'right', render: (n: number) => n ? `${formatQuantity(n)} 吨` : '-' },
    { title: '铁路专用线', dataIndex: 'hasRailwaySiding', key: 'hasRailwaySiding', width: 100, render: (v: boolean) => v ? <Tag color="success">有</Tag> : <Tag>无</Tag> },
  ];

  const productColumns: ColumnsType<CoalProduct> = [
    { title: '编码', dataIndex: 'code', key: 'code', width: 80 },
    { title: '产品名称', dataIndex: 'name', key: 'name', width: 120 },
    { title: '煤种', dataIndex: 'coalType', key: 'coalType', width: 100 },
    { title: '用途', dataIndex: 'usage', key: 'usage', width: 100, render: (u: string) => { const c = PRODUCT_USAGE_CONFIG[u as keyof typeof PRODUCT_USAGE_CONFIG]; return c ? <Tag color={c.color}>{c.label}</Tag> : u; } },
    { title: '粒度', dataIndex: 'particleSize', key: 'particleSize', width: 100 },
  ];

  const transportRouteColumns: ColumnsType<TransportRoute2> = [
    { title: '编码', dataIndex: 'code', key: 'code', width: 80 },
    { title: '线路名称', dataIndex: 'name', key: 'name', width: 200 },
    { title: '起点', dataIndex: 'fromNodeName', key: 'fromNodeName', width: 120 },
    { title: '终点', dataIndex: 'toNodeName', key: 'toNodeName', width: 120 },
    { title: '运输方式', dataIndex: 'transportMode', key: 'transportMode', width: 80, render: (m: string) => { const c = CHAIN_LINK_TRANSPORT_CONFIG[m as keyof typeof CHAIN_LINK_TRANSPORT_CONFIG]; return c ? <Tag color={c.color}>{c.label}</Tag> : m; } },
    { title: '距离(km)', dataIndex: 'distanceKm', key: 'distanceKm', width: 80, align: 'right' },
    { title: '日运力', dataIndex: 'dailyCapacity', key: 'dailyCapacity', width: 100, align: 'right', render: (n: number) => n ? `${formatQuantity(n)} 吨` : '-' },
    { title: '吨成本', dataIndex: 'estimatedCostPerTon', key: 'estimatedCostPerTon', width: 80, align: 'right', render: (n: number) => n ? `¥${n}` : '-' },
    { title: '状态', dataIndex: 'status', key: 'status', width: 80, render: (s: string) => { const c = NODE_STATUS_CONFIG[s]; return c ? <Tag color={c.color}>{c.label}</Tag> : s; } },
  ];

  // ========== 统计 ==========
  const stats = {
    mines: mines.length,
    rawCoalSilos: rawCoalSilos.length,
    washingPlants: washingPlants.length,
    productSilos: productSilos.length,
    blendingCenters: blendingCenters.length,
    stockyards: stockyards.length,
    railStations: railStations.length,
    ports: ports.length,
    customers: customers.length,
    products: products.length,
    routes: transportRoutes.length,
  };

  return (
    <div>
      <h2 style={{ marginBottom: 16 }}>基础数据管理</h2>

      {/* 统计卡片 */}
      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={2}><Card size="small"><Statistic title="矿井" value={stats.mines} valueStyle={{ fontSize: 18 }} /></Card></Col>
        <Col span={2}><Card size="small"><Statistic title="原煤仓" value={stats.rawCoalSilos} valueStyle={{ fontSize: 18 }} /></Card></Col>
        <Col span={2}><Card size="small"><Statistic title="选煤厂" value={stats.washingPlants} valueStyle={{ fontSize: 18 }} /></Card></Col>
        <Col span={2}><Card size="small"><Statistic title="产品仓" value={stats.productSilos} valueStyle={{ fontSize: 18 }} /></Card></Col>
        <Col span={2}><Card size="small"><Statistic title="配煤中心" value={stats.blendingCenters} valueStyle={{ fontSize: 18 }} /></Card></Col>
        <Col span={2}><Card size="small"><Statistic title="煤场" value={stats.stockyards} valueStyle={{ fontSize: 18 }} /></Card></Col>
        <Col span={2}><Card size="small"><Statistic title="站台" value={stats.railStations} valueStyle={{ fontSize: 18 }} /></Card></Col>
        <Col span={2}><Card size="small"><Statistic title="港口" value={stats.ports} valueStyle={{ fontSize: 18 }} /></Card></Col>
        <Col span={2}><Card size="small"><Statistic title="客户" value={stats.customers} valueStyle={{ fontSize: 18 }} /></Card></Col>
        <Col span={2}><Card size="small"><Statistic title="产品" value={stats.products} valueStyle={{ fontSize: 18 }} /></Card></Col>
        <Col span={2}><Card size="small"><Statistic title="线路" value={stats.routes} valueStyle={{ fontSize: 18 }} /></Card></Col>
      </Row>

      {/* Tab页 */}
      <Card>
        <Tabs activeKey={activeTab} onChange={setActiveTab} size="small">
          <TabPane tab={<span><FundOutlined /> 矿井</span>} key="mines">
            <Table columns={mineColumns} dataSource={mines} rowKey="id" loading={loading} pagination={false} scroll={{ x: 1000 }} size="small" />
          </TabPane>
          <TabPane tab={<span><InboxOutlined /> 原煤仓</span>} key="rawCoalSilos">
            <Table columns={rawCoalSiloColumns} dataSource={rawCoalSilos} rowKey="id" loading={loading} pagination={false} scroll={{ x: 1100 }} size="small" />
          </TabPane>
          <TabPane tab={<span><ExperimentOutlined /> 选煤厂</span>} key="washingPlants">
            <Table columns={washingPlantColumns} dataSource={washingPlants} rowKey="id" loading={loading} pagination={false} scroll={{ x: 1200 }} size="small" />
          </TabPane>
          <TabPane tab={<span><DatabaseOutlined /> 产品仓</span>} key="productSilos">
            <Table columns={productSiloColumns} dataSource={productSilos} rowKey="id" loading={loading} pagination={false} scroll={{ x: 1100 }} size="small" />
          </TabPane>
          <TabPane tab={<span><MergeOutlined /> 配煤中心</span>} key="blendingCenters">
            <Table columns={blendingCenterColumns} dataSource={blendingCenters} rowKey="id" loading={loading} pagination={false} scroll={{ x: 1200 }} size="small" />
          </TabPane>
          <TabPane tab={<span><HomeOutlined /> 煤场</span>} key="stockyards">
            <Table columns={stockyardColumns} dataSource={stockyards} rowKey="id" loading={loading} pagination={false} scroll={{ x: 1100 }} size="small" />
          </TabPane>
          <TabPane tab={<span><TruckOutlined /> 站台</span>} key="railStations">
            <Table columns={railStationColumns} dataSource={railStations} rowKey="id" loading={loading} pagination={false} scroll={{ x: 1200 }} size="small" />
          </TabPane>
          <TabPane tab={<span><GlobalOutlined /> 港口</span>} key="ports">
            <Table columns={portColumns} dataSource={ports} rowKey="id" loading={loading} pagination={false} scroll={{ x: 1200 }} size="small" />
          </TabPane>
          <TabPane tab={<span><TeamOutlined /> 客户</span>} key="customers">
            <Table columns={customerColumns} dataSource={customers} rowKey="id" loading={loading} pagination={false} scroll={{ x: 1100 }} size="small" />
          </TabPane>
          <TabPane tab={<span><AppstoreOutlined /> 产品</span>} key="products">
            <Table columns={productColumns} dataSource={products} rowKey="id" loading={loading} pagination={false} size="small" />
          </TabPane>
          <TabPane tab={<span><NodeIndexOutlined /> 运输线路</span>} key="routes">
            <Table columns={transportRouteColumns} dataSource={transportRoutes} rowKey="id" loading={loading} pagination={false} scroll={{ x: 1200 }} size="small" />
          </TabPane>
        </Tabs>
      </Card>
    </div>
  );
};

export default MasterDataList;
