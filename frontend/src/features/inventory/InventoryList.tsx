import React, { useState, useEffect } from 'react';
import { Card, Space, Button, Input, Select, Row, Col, message, Tabs, Table, Tag, Descriptions, Drawer, Empty } from 'antd';
import { SearchOutlined, ReloadOutlined, HomeOutlined, ExperimentOutlined, DatabaseOutlined, MergeOutlined, TruckOutlined, GlobalOutlined, FundOutlined, InboxOutlined } from '@ant-design/icons';
import apiClient from '../../services/api';
import StatsCard from '../../components/status/StatsCard';
import StatusTag from '../../components/status/StatusTag';
import QualityMetrics from '../../components/status/QualityMetrics';
import DataTable from '../../components/tables/DataTable';
import { INVENTORY_STATUS_CONFIG, CHAIN_NODE_TYPE_CONFIG, PRODUCT_USAGE_CONFIG, PRODUCT_CATEGORY_CONFIG, NODE_STATUS_CONFIG } from '../../utils/constants';
import { formatQuantity, formatDateTime } from '../../utils/format';
import type { InventoryBatch, ChainNodeType, ProductUsage, InventoryTransaction } from '../../types/domain';
import type { ColumnsType } from 'antd/es/table';

const { Option } = Select;
const { TabPane } = Tabs;

const NODE_TYPE_OPTIONS: Array<{ value: ChainNodeType; label: string }> = [
  { value: 'mine', label: '矿井' },
  { value: 'raw_coal_silo', label: '原煤仓' },
  { value: 'washing_plant', label: '选煤厂' },
  { value: 'product_silo', label: '产品仓' },
  { value: 'blending_center', label: '配煤中心' },
  { value: 'stockyard', label: '煤场' },
  { value: 'rail_station', label: '站台' },
  { value: 'port', label: '港口' },
];

const MATERIAL_TYPE_OPTIONS = [
  { value: 'raw_coal', label: '原煤' },
  { value: 'concentrate', label: '精煤' },
  { value: 'middling', label: '中煤' },
  { value: 'washed_mixed', label: '洗混煤' },
  { value: 'slack', label: '末煤' },
  { value: 'lump', label: '块煤' },
  { value: 'slime', label: '煤泥' },
  { value: 'gangue', label: '矸石' },
  { value: 'blended_commercial', label: '配煤商品煤' },
  { value: 'purchased_coal', label: '外购煤' },
  { value: 'downgraded_coal', label: '降级煤' },
];

const InventoryList: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [inventory, setInventory] = useState<InventoryBatch[]>([]);
  const [transactions, setTransactions] = useState<InventoryTransaction[]>([]);
  const [total, setTotal] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [activeTab, setActiveTab] = useState('batches');

  // 筛选条件
  const [filters, setFilters] = useState({
    status: undefined as string | undefined,
    keyword: undefined as string | undefined,
    nodeType: undefined as string | undefined,
    nodeId: undefined as string | undefined,
    productUsage: undefined as string | undefined,
    materialType: undefined as string | undefined,
  });

  // 节点详情抽屉
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [selectedNode, setSelectedNode] = useState<{ nodeType: string; nodeId: string; nodeName: string } | null>(null);
  const [nodeBatches, setNodeBatches] = useState<InventoryBatch[]>([]);

  // 统计数据
  const [stats, setStats] = useState({
    total: 0, available: 0, locked: 0, frozen: 0, inTransit: 0,
    totalQuantity: 0, availableQuantity: 0,
    byNodeType: {} as Record<string, number>,
  });

  const loadInventory = async () => {
    setLoading(true);
    try {
      const allData = await apiClient.get('/inventoryBatches');
      let filtered = Array.isArray(allData) ? allData : [];
      if (filters.status) filtered = filtered.filter((b: InventoryBatch) => b.status === filters.status);
      if (filters.nodeType) filtered = filtered.filter((b: InventoryBatch) => b.nodeType === filters.nodeType);
      if (filters.nodeId) filtered = filtered.filter((b: InventoryBatch) => b.nodeId === filters.nodeId);
      if (filters.productUsage) filtered = filtered.filter((b: InventoryBatch) => b.productUsage === filters.productUsage);
      if (filters.materialType) filtered = filtered.filter((b: InventoryBatch) => b.materialType === filters.materialType);
      if (filters.keyword) {
        const kw = filters.keyword.toLowerCase();
        filtered = filtered.filter((b: InventoryBatch) =>
          b.batchNo.toLowerCase().includes(kw) ||
          b.productName.toLowerCase().includes(kw) ||
          b.nodeName?.toLowerCase().includes(kw) ||
          b.mineName?.toLowerCase().includes(kw)
        );
      }
      setTotal(filtered.length);
      setInventory(filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize));
    } catch (error) {
      console.error('Failed to load inventory:', error);
      message.error('加载库存数据失败');
    } finally {
      setLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      const allData = await apiClient.get('/inventoryBatches');
      const all = Array.isArray(allData) ? allData : [];
      const byNodeType: Record<string, number> = {};
      all.forEach((b: InventoryBatch) => {
        if (b.nodeType) byNodeType[b.nodeType] = (byNodeType[b.nodeType] || 0) + b.quantity;
      });
      setStats({
        total: all.length,
        available: all.filter((i: InventoryBatch) => i.status === 'available').length,
        locked: all.filter((i: InventoryBatch) => i.status === 'locked').length,
        frozen: all.filter((i: InventoryBatch) => i.status === 'frozen').length,
        inTransit: all.filter((i: InventoryBatch) => i.status === 'in_transit').length,
        totalQuantity: all.reduce((sum: number, i: InventoryBatch) => sum + i.quantity, 0),
        availableQuantity: all.filter((i: InventoryBatch) => i.status === 'available').reduce((sum: number, i: InventoryBatch) => sum + i.availableQuantity, 0),
        byNodeType,
      });
    } catch (error) {
      console.error('Failed to load stats:', error);
    }
  };

  const loadTransactions = async () => {
    try {
      const data = await apiClient.get('/inventoryTransactions');
      setTransactions(Array.isArray(data) ? data : []);
    } catch { /* ignore */ }
  };

  useEffect(() => { loadInventory(); }, [currentPage, pageSize, filters]);
  useEffect(() => { loadStats(); loadTransactions(); }, []);

  // 打开节点库存详情
  const handleOpenNodeDetail = (nodeType: string, nodeId: string, nodeName: string) => {
    setSelectedNode({ nodeType, nodeId, nodeName });
    const batches = inventory.filter(b => b.nodeId === nodeId);
    setNodeBatches(batches);
    setDrawerVisible(true);
  };

  // 节点库存汇总
  const nodeSummary = (() => {
    const map = new Map<string, { nodeType: string; nodeId: string; nodeName: string; totalQty: number; availableQty: number; lockedQty: number; frozenQty: number; batchCount: number }>();
    inventory.forEach(b => {
      const key = b.nodeId || b.locationId;
      if (!key) return;
      if (!map.has(key)) {
        map.set(key, { nodeType: b.nodeType || 'stockyard', nodeId: key, nodeName: b.nodeName || b.locationName, totalQty: 0, availableQty: 0, lockedQty: 0, frozenQty: 0, batchCount: 0 });
      }
      const entry = map.get(key)!;
      entry.totalQty += b.quantity;
      entry.availableQty += b.availableQuantity;
      entry.lockedQty += b.lockedQuantity;
      entry.frozenQty += b.frozenQuantity;
      entry.batchCount++;
    });
    return Array.from(map.values()).sort((a, b) => b.totalQty - a.totalQty);
  })();

  // 批次表格列
  const batchColumns: ColumnsType<InventoryBatch> = [
    { title: '批次号', dataIndex: 'batchNo', key: 'batchNo', width: 140 },
    {
      title: '节点类型', dataIndex: 'nodeType', key: 'nodeType', width: 100,
      render: (type) => {
        const c = CHAIN_NODE_TYPE_CONFIG[type as ChainNodeType];
        return c ? <Tag color={c.color}>{c.label}</Tag> : type;
      },
    },
    {
      title: '所在节点', dataIndex: 'nodeName', key: 'nodeName', width: 140,
      render: (name, record) => (
        <Button type="link" size="small" onClick={() => handleOpenNodeDetail(record.nodeType, record.nodeId, name)}>
          {name}
        </Button>
      ),
    },
    { title: '产品', dataIndex: 'productName', key: 'productName', width: 100 },
    {
      title: '物料类型', dataIndex: 'materialType', key: 'materialType', width: 100,
      render: (type) => {
        const c = PRODUCT_CATEGORY_CONFIG[type];
        return c ? <Tag color={c.color}>{c.label}</Tag> : type;
      },
    },
    {
      title: '用途', dataIndex: 'productUsage', key: 'productUsage', width: 80,
      render: (usage) => {
        const c = PRODUCT_USAGE_CONFIG[usage as ProductUsage];
        return c ? <Tag color={c.color}>{c.label}</Tag> : usage;
      },
    },
    { title: '库存数量', dataIndex: 'quantity', key: 'quantity', width: 100, align: 'right', render: formatQuantity },
    { title: '可用', dataIndex: 'availableQuantity', key: 'availableQuantity', width: 100, align: 'right', render: (n: number) => <span style={{ color: n > 0 ? '#52c41a' : '#999' }}>{formatQuantity(n)}</span> },
    { title: '锁定', dataIndex: 'lockedQuantity', key: 'lockedQuantity', width: 100, align: 'right', render: (n: number) => <span style={{ color: n > 0 ? '#faad14' : '#999' }}>{formatQuantity(n)}</span> },
    { title: '冻结', dataIndex: 'frozenQuantity', key: 'frozenQuantity', width: 100, align: 'right', render: (n: number) => <span style={{ color: n > 0 ? '#d9d9d9' : '#999' }}>{formatQuantity(n)}</span> },
    { title: '状态', dataIndex: 'status', key: 'status', width: 80, render: (s) => <StatusTag type="inventory" status={s} /> },
    { title: '煤质', key: 'quality', width: 200, render: (_, r) => <QualityMetrics metrics={r.quality} size="small" /> },
    { title: '入库时间', dataIndex: 'inboundTime', key: 'inboundTime', width: 140, render: formatDateTime },
  ];

  // 节点库存汇总表格列
  const nodeSummaryColumns: ColumnsType<any> = [
    {
      title: '节点类型', dataIndex: 'nodeType', key: 'nodeType', width: 100,
      render: (type: string) => {
        const c = CHAIN_NODE_TYPE_CONFIG[type as ChainNodeType];
        return c ? <Tag color={c.color}>{c.label}</Tag> : type;
      },
    },
    {
      title: '节点名称', dataIndex: 'nodeName', key: 'nodeName', width: 160,
      render: (name: string, record: any) => (
        <Button type="link" onClick={() => handleOpenNodeDetail(record.nodeType, record.nodeId, name)}>
          {name}
        </Button>
      ),
    },
    { title: '批次数', dataIndex: 'batchCount', key: 'batchCount', width: 80 },
    { title: '总库存(吨)', dataIndex: 'totalQty', key: 'totalQty', width: 120, align: 'right', render: (num: number) => formatQuantity(num) },
    { title: '可用(吨)', dataIndex: 'availableQty', key: 'availableQty', width: 120, align: 'right', render: (n: number) => <span style={{ color: '#52c41a' }}>{formatQuantity(n)}</span> },
    { title: '锁定(吨)', dataIndex: 'lockedQty', key: 'lockedQty', width: 120, align: 'right', render: (n: number) => <span style={{ color: '#faad14' }}>{formatQuantity(n)}</span> },
    { title: '冻结(吨)', dataIndex: 'frozenQty', key: 'frozenQty', width: 120, align: 'right', render: (n: number) => <span style={{ color: '#d9d9d9' }}>{formatQuantity(n)}</span> },
    { title: '使用率', key: 'usage', width: 100, render: (_: any, record: any) => {
      const rate = record.totalQty > 0 ? Math.round((record.totalQty / 100000) * 100) : 0;
      return <span style={{ color: rate >= 90 ? '#ff4d4f' : rate >= 70 ? '#faad14' : '#52c41a' }}>{Math.min(rate, 100)}%</span>;
    }},
  ];

  // 流转记录表格列
  const transactionColumns: ColumnsType<InventoryTransaction> = [
    { title: '流水号', dataIndex: 'transactionNo', key: 'transactionNo', width: 140 },
    {
      title: '类型', dataIndex: 'transactionType', key: 'transactionType', width: 100,
      render: (type) => {
        const m: Record<string, { label: string; color: string }> = {
          produce: { label: '生产', color: '#52c41a' }, store: { label: '入库', color: '#1890ff' },
          wash_input: { label: '入洗', color: '#722ed1' }, wash_output: { label: '洗出', color: '#722ed1' },
          blend_input: { label: '配入', color: '#eb2f96' }, blend_output: { label: '配出', color: '#eb2f96' },
          lock: { label: '锁定', color: '#faad14' }, release: { label: '释放', color: '#52c41a' },
          ship: { label: '发运', color: '#13c2c2' }, arrive: { label: '到达', color: '#2f54eb' },
          quality_hold: { label: '质控', color: '#ff4d4f' }, adjust: { label: '调整', color: '#8c8c8c' },
        };
        const c = m[type];
        return c ? <Tag color={c.color}>{c.label}</Tag> : type;
      },
    },
    { title: '来源节点', dataIndex: 'fromNodeName', key: 'fromNodeName', width: 140 },
    { title: '目标节点', dataIndex: 'toNodeName', key: 'toNodeName', width: 140 },
    { title: '产品', dataIndex: 'productName', key: 'productName', width: 100 },
    { title: '数量(吨)', dataIndex: 'quantity', key: 'quantity', width: 100, align: 'right', render: formatQuantity },
    { title: '关联订单', dataIndex: 'relatedOrderId', key: 'relatedOrderId', width: 100 },
    { title: '时间', dataIndex: 'createdAt', key: 'createdAt', width: 160, render: formatDateTime },
    { title: '备注', dataIndex: 'remark', key: 'remark', width: 150, ellipsis: true },
  ];

  return (
    <div>
      <h2 style={{ marginBottom: 16 }}>库存煤质管理</h2>

      {/* 统计卡片 */}
      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={3}><StatsCard title="总批次" value={stats.total} suffix="个" /></Col>
        <Col span={3}><StatsCard title="可售" value={stats.available} suffix="个" valueStyle={{ color: '#52c41a' }} /></Col>
        <Col span={3}><StatsCard title="锁定" value={stats.locked} suffix="个" valueStyle={{ color: '#faad14' }} /></Col>
        <Col span={3}><StatsCard title="冻结" value={stats.frozen} suffix="个" valueStyle={{ color: '#d9d9d9' }} /></Col>
        <Col span={3}><StatsCard title="在途" value={stats.inTransit} suffix="个" valueStyle={{ color: '#1890ff' }} /></Col>
        <Col span={4}><StatsCard title="总库存" value={stats.totalQuantity} suffix="吨" /></Col>
        <Col span={5}><StatsCard title="可售库存" value={stats.availableQuantity} suffix="吨" valueStyle={{ color: '#52c41a' }} /></Col>
      </Row>

      {/* 筛选栏 */}
      <Card style={{ marginBottom: 16 }}>
        <Row gutter={16} align="middle">
          <Col span={5}>
            <Input placeholder="搜索批次号、产品、节点" prefix={<SearchOutlined />} allowClear onChange={(e) => setFilters({ ...filters, keyword: e.target.value || undefined })} />
          </Col>
          <Col span={3}>
            <Select placeholder="节点类型" allowClear style={{ width: '100%' }} onChange={(v) => setFilters({ ...filters, nodeType: v })}>
              {NODE_TYPE_OPTIONS.map(o => <Option key={o.value} value={o.value}>{o.label}</Option>)}
            </Select>
          </Col>
          <Col span={3}>
            <Select placeholder="物料类型" allowClear style={{ width: '100%' }} onChange={(v) => setFilters({ ...filters, materialType: v })}>
              {MATERIAL_TYPE_OPTIONS.map(o => <Option key={o.value} value={o.value}>{o.label}</Option>)}
            </Select>
          </Col>
          <Col span={3}>
            <Select placeholder="产品用途" allowClear style={{ width: '100%' }} onChange={(v) => setFilters({ ...filters, productUsage: v })}>
              {Object.entries(PRODUCT_USAGE_CONFIG).map(([key, config]) => <Option key={key} value={key}>{config.label}</Option>)}
            </Select>
          </Col>
          <Col span={3}>
            <Select placeholder="库存状态" allowClear style={{ width: '100%' }} onChange={(v) => setFilters({ ...filters, status: v })}>
              {Object.entries(INVENTORY_STATUS_CONFIG).map(([key, config]) => <Option key={key} value={key}>{config.label}</Option>)}
            </Select>
          </Col>
          <Col span={6} style={{ textAlign: 'right' }}>
            <Button icon={<ReloadOutlined />} onClick={() => { loadInventory(); loadStats(); loadTransactions(); }}>刷新</Button>
          </Col>
        </Row>
      </Card>

      {/* 主内容 */}
      <Card>
        <Tabs activeKey={activeTab} onChange={setActiveTab}>
          <TabPane tab="库存批次" key="batches">
            <DataTable columns={batchColumns} dataSource={inventory} rowKey="id" loading={loading} scroll={{ x: 1800 }} currentPage={currentPage} pageSize={pageSize} total={total} onPageChange={(page, size) => { setCurrentPage(page); setPageSize(size); }} />
          </TabPane>
          <TabPane tab="节点库存汇总" key="nodeSummary">
            <Table columns={nodeSummaryColumns} dataSource={nodeSummary} rowKey="nodeId" pagination={false} size="small" scroll={{ x: 1100 }} />
          </TabPane>
          <TabPane tab="物料流转记录" key="transactions">
            <Table columns={transactionColumns} dataSource={transactions} rowKey="id" pagination={{ pageSize: 20 }} size="small" scroll={{ x: 1400 }} />
          </TabPane>
        </Tabs>
      </Card>

      {/* 节点库存详情抽屉 */}
      <Drawer
        title={selectedNode ? `${CHAIN_NODE_TYPE_CONFIG[selectedNode.nodeType as ChainNodeType]?.label || ''} - ${selectedNode.nodeName}` : '节点库存'}
        open={drawerVisible}
        onClose={() => { setDrawerVisible(false); setSelectedNode(null); }}
        width={700}
      >
        {selectedNode && (
          <div>
            <Descriptions column={2} size="small" bordered style={{ marginBottom: 16 }}>
              <Descriptions.Item label="节点类型">
                <Tag color={CHAIN_NODE_TYPE_CONFIG[selectedNode.nodeType as ChainNodeType]?.color}>
                  {CHAIN_NODE_TYPE_CONFIG[selectedNode.nodeType as ChainNodeType]?.label}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="节点名称">{selectedNode.nodeName}</Descriptions.Item>
              <Descriptions.Item label="批次数">{nodeBatches.length}</Descriptions.Item>
              <Descriptions.Item label="总库存">{formatQuantity(nodeBatches.reduce((s, b) => s + b.quantity, 0))} 吨</Descriptions.Item>
              <Descriptions.Item label="可用库存">{formatQuantity(nodeBatches.reduce((s, b) => s + b.availableQuantity, 0))} 吨</Descriptions.Item>
              <Descriptions.Item label="锁定库存">{formatQuantity(nodeBatches.reduce((s, b) => s + b.lockedQuantity, 0))} 吨</Descriptions.Item>
            </Descriptions>

            <h4>批次明细</h4>
            {nodeBatches.length === 0 ? (
              <Empty description="该节点暂无库存批次" />
            ) : (
              <Table
                columns={[
                  { title: '批次号', dataIndex: 'batchNo', width: 120 },
                  { title: '产品', dataIndex: 'productName', width: 100 },
                  { title: '物料类型', dataIndex: 'materialType', width: 80, render: (t: string) => <Tag>{PRODUCT_CATEGORY_CONFIG[t]?.label || t}</Tag> },
                  { title: '数量', dataIndex: 'quantity', width: 80, align: 'right', render: formatQuantity },
                  { title: '可用', dataIndex: 'availableQuantity', width: 80, align: 'right', render: (n: number) => <span style={{ color: '#52c41a' }}>{formatQuantity(n)}</span> },
                  { title: '状态', dataIndex: 'status', width: 70, render: (s: string) => <StatusTag type="inventory" status={s} /> },
                  { title: '热值', width: 80, render: (_: any, r: InventoryBatch) => r.quality?.calorificValue ? `${r.quality.calorificValue}` : '-' },
                  { title: '硫分', width: 60, render: (_: any, r: InventoryBatch) => r.quality?.sulfur ? `${r.quality.sulfur}%` : '-' },
                ]}
                dataSource={nodeBatches}
                rowKey="id"
                pagination={false}
                size="small"
              />
            )}
          </div>
        )}
      </Drawer>
    </div>
  );
};

export default InventoryList;
