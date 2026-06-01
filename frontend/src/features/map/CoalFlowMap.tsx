import React, { useState, useEffect, useRef } from 'react';
import { Card, Row, Col, Space, Button, Tag, Descriptions, Statistic, Spin, message, Alert, Divider, Empty } from 'antd';
import {
  ReloadOutlined,
  EnvironmentOutlined,
  ShopOutlined,
  TeamOutlined,
  HomeOutlined,
  RocketOutlined,
  ExperimentOutlined,
  DatabaseOutlined,
  MergeOutlined,
  TruckOutlined,
  GlobalOutlined,
  FundOutlined,
  InboxOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  ExclamationCircleOutlined,
  SyncOutlined,
} from '@ant-design/icons';
import ReactECharts from 'echarts-for-react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import apiClient from '../../services/api';
import { formatQuantity, formatDateTime } from '../../utils/format';
import { CHAIN_NODE_TYPE_CONFIG, CHAIN_NODE_STATUS_CONFIG, CHAIN_LINK_STATUS_CONFIG, CHAIN_LINK_TRANSPORT_CONFIG } from '../../utils/constants';
import type { Mine, Stockyard, Customer, ShipmentPlan, DispatchOrchestrationPlan, DispatchChainNode, ChainNodeType } from '../../types/domain';

// ========== 9类节点图标 ==========
const NODE_ICONS: Record<ChainNodeType, React.ReactNode> = {
  mine: <FundOutlined />,
  raw_coal_silo: <InboxOutlined />,
  washing_plant: <ExperimentOutlined />,
  product_silo: <DatabaseOutlined />,
  blending_center: <MergeOutlined />,
  stockyard: <HomeOutlined />,
  rail_station: <TruckOutlined />,
  port: <GlobalOutlined />,
  customer: <ShopOutlined />,
};

const NODE_COLORS: Record<ChainNodeType, string> = {
  mine: '#52c41a',
  raw_coal_silo: '#8c8c8c',
  washing_plant: '#1890ff',
  product_silo: '#722ed1',
  blending_center: '#eb2f96',
  stockyard: '#fa8c16',
  rail_station: '#13c2c2',
  port: '#2f54eb',
  customer: '#f5222d',
};

// ========== 组件 ==========
const CoalFlowMap: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const chainId = searchParams.get('chainId');

  const [loading, setLoading] = useState(true);
  const [mines, setMines] = useState<Mine[]>([]);
  const [stockyards, setStockyards] = useState<Stockyard[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [shipments, setShipments] = useState<ShipmentPlan[]>([]);
  const [selectedChainNode, setSelectedChainNode] = useState<DispatchChainNode | null>(null);
  const [chainPlan, setChainPlan] = useState<DispatchOrchestrationPlan | null>(null);
  const chartRef = useRef<any>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [minesData, stockyardsData, customersData, shipmentsData] = await Promise.all([
        apiClient.get('/mines'),
        apiClient.get('/stockyards'),
        apiClient.get('/customers'),
        apiClient.get('/shipmentPlans'),
      ]);
      setMines(minesData as Mine[]);
      setStockyards(stockyardsData as Stockyard[]);
      setCustomers(customersData as Customer[]);
      setShipments(shipmentsData as ShipmentPlan[]);
    } catch (error) {
      console.error('Failed to load map data:', error);
      message.error('加载地图数据失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  useEffect(() => {
    if (chainId) {
      const loadChain = async () => {
        try {
          const data = await apiClient.get<DispatchOrchestrationPlan>(`/orchestrationPlans/${chainId}`);
          setChainPlan(data);
        } catch {
          try {
            const stored = localStorage.getItem(`orchestration_${chainId}`);
            if (stored) setChainPlan(JSON.parse(stored));
          } catch { /* ignore */ }
        }
      };
      loadChain();
    } else {
      setChainPlan(null);
      setSelectedChainNode(null);
    }
  }, [chainId]);

  // ========== 构建图表配置 ==========
  const getChartOption = () => {
    const hasChain = chainPlan && chainPlan.nodes.length > 0;
    const chainNodeIds = new Set(hasChain ? chainPlan!.nodes.map(n => n.entityId) : []);

    // 背景节点（非编排节点，可能被淡化）
    const bgNodeOpacity = hasChain ? 0.15 : 0.9;

    // 编排链路节点
    const chainNodes = hasChain ? chainPlan!.nodes.filter(n => n.coordinate) : [];
    // 编排链路线路
    const chainLinks = hasChain ? chainPlan!.links : [];

    return {
      backgroundColor: '#0a1929',
      tooltip: {
        trigger: 'item',
        formatter: (params: any) => {
          if (params.seriesName === '编排节点' && params.data?.nodeData) {
            const nd: DispatchChainNode = params.data.nodeData;
            const config = CHAIN_NODE_TYPE_CONFIG[nd.nodeType];
            return `<div style="padding:8px;">
              <b>${config?.label || nd.nodeType}: ${nd.entityName}</b><br/>
              输入: ${nd.plannedInputQuantity} 吨<br/>
              输出: ${nd.plannedOutputQuantity} 吨<br/>
              ${nd.yieldRate != null ? `产率: ${nd.yieldRate}%<br/>` : ''}
              状态: ${CHAIN_NODE_STATUS_CONFIG[nd.status]?.label || nd.status}
            </div>`;
          }
          if (params.seriesType === 'effectScatter') {
            return `<div style="padding:8px;"><b>${params.name}</b></div>`;
          }
          return '';
        },
      },
      geo: {
        map: 'china',
        roam: true,
        zoom: 1.5,
        center: hasChain ? undefined : [113, 37.5],
        label: { show: false },
        itemStyle: { areaColor: '#1a3a5c', borderColor: '#2a6c8a', borderWidth: 1 },
        emphasis: { label: { show: true, color: '#fff', fontSize: 12 }, itemStyle: { areaColor: '#2a6c8a' } },
      },
      series: [
        // ========== 背景矿井 ==========
        {
          name: '矿井',
          type: 'effectScatter',
          coordinateSystem: 'geo',
          data: mines.filter(m => m.coordinate && !chainNodeIds.has(m.id)).map(m => ({
            name: m.name,
            value: [m.coordinate!.longitude, m.coordinate!.latitude, 80],
          })),
          symbolSize: 16,
          itemStyle: { color: '#52c41a', opacity: bgNodeOpacity },
          label: { show: !hasChain, position: 'right', formatter: '{b}', color: '#fff', fontSize: 10 },
          rippleEffect: { brushType: 'stroke', scale: 2 },
          zlevel: 1,
        },
        // ========== 背景煤场 ==========
        {
          name: '煤场',
          type: 'effectScatter',
          coordinateSystem: 'geo',
          data: stockyards.filter(s => s.coordinate && !chainNodeIds.has(s.id)).map(s => ({
            name: s.name,
            value: [s.coordinate!.longitude, s.coordinate!.latitude, 60],
          })),
          symbolSize: 14,
          itemStyle: { color: '#fa8c16', opacity: bgNodeOpacity },
          label: { show: !hasChain, position: 'right', formatter: '{b}', color: '#fff', fontSize: 10 },
          rippleEffect: { brushType: 'stroke', scale: 2 },
          zlevel: 1,
        },
        // ========== 背景客户 ==========
        {
          name: '客户',
          type: 'effectScatter',
          coordinateSystem: 'geo',
          data: customers.filter(c => c.coordinate && !chainNodeIds.has(c.id)).map(c => ({
            name: c.name,
            value: [c.coordinate!.longitude, c.coordinate!.latitude, 50],
          })),
          symbolSize: 12,
          itemStyle: { color: '#722ed1', opacity: bgNodeOpacity },
          label: { show: !hasChain, position: 'right', formatter: '{b}', color: '#fff', fontSize: 10 },
          rippleEffect: { brushType: 'stroke', scale: 2 },
          zlevel: 1,
        },
        // ========== 编排链路节点（高亮） ==========
        ...(hasChain ? [{
          name: '编排节点',
          type: 'effectScatter',
          coordinateSystem: 'geo',
          data: chainNodes.map((node, i) => ({
            name: `${i + 1}. ${CHAIN_NODE_TYPE_CONFIG[node.nodeType]?.label || node.nodeType}: ${node.entityName}`,
            value: [node.coordinate!.longitude, node.coordinate!.latitude, 200],
            nodeData: node,
            symbolSize: 32,
            itemStyle: {
              color: node.status === 'completed' ? '#52c41a' : node.status === 'executing' ? '#1890ff' : node.status === 'exception' ? '#ff4d4f' : NODE_COLORS[node.nodeType],
              borderColor: '#fff',
              borderWidth: 3,
              shadowBlur: 10,
              shadowColor: NODE_COLORS[node.nodeType],
            },
          })),
          showEffectOn: 'render',
          rippleEffect: { brushType: 'stroke', scale: 6 },
          label: {
            show: true,
            position: 'right',
            formatter: (p: any) => p.name,
            color: '#fff',
            fontSize: 11,
            backgroundColor: 'rgba(0,0,0,0.7)',
            padding: [3, 6],
            borderRadius: 3,
          },
          zlevel: 5,
        }] : []),
        // ========== 编排链路线路（高亮） ==========
        ...(hasChain ? [{
          name: '编排链路',
          type: 'lines',
          coordinateSystem: 'geo',
          data: chainLinks.map(link => {
            const from = chainPlan!.nodes.find(n => n.id === link.fromNodeId);
            const to = chainPlan!.nodes.find(n => n.id === link.toNodeId);
            if (!from?.coordinate || !to?.coordinate) return null;
            return {
              fromName: from.entityName,
              toName: to.entityName,
              coords: [[from.coordinate.longitude, from.coordinate.latitude], [to.coordinate.longitude, to.coordinate.latitude]],
              lineStyle: {
                color: link.status === 'arrived' ? '#52c41a' : link.status === 'in_transit' ? '#1890ff' : link.status === 'exception' ? '#ff4d4f' : '#faad14',
                width: 5,
                curveness: 0.2,
                type: link.status === 'pending' ? 'dashed' : 'solid',
                shadowBlur: 8,
                shadowColor: '#faad14',
              },
            };
          }).filter(Boolean),
          effect: { show: true, period: 6, trailLength: 0.4, symbol: 'arrow', symbolSize: 12, color: '#fff' },
          zlevel: 4,
        }] : []),
        // ========== 背景运输线路 ==========
        ...(!hasChain ? [{
          name: '运输路线',
          type: 'lines',
          coordinateSystem: 'geo',
          data: shipments.filter(s => s.status === 'in_transit').slice(0, 10).map(s => {
            const from = stockyards.find(y => y.name === s.fromLocationName);
            const to = customers.find(c => c.name === s.customerName);
            if (!from?.coordinate || !to?.coordinate) return null;
            return {
              fromName: from.name, toName: to.name,
              coords: [[from.coordinate.longitude, from.coordinate.latitude], [to.coordinate.longitude, to.coordinate.latitude]],
              lineStyle: { color: s.transportMode === 'truck' ? '#1890ff' : s.transportMode === 'rail' ? '#52c41a' : '#13c2c2', width: 2, curveness: 0.2, opacity: 0.6 },
            };
          }).filter(Boolean),
          effect: { show: true, period: 4, trailLength: 0.3, symbol: 'arrow', symbolSize: 8, color: '#fff' },
          zlevel: 2,
        }] : []),
      ],
    };
  };

  // ========== 节点点击 ==========
  const handleNodeClick = (params: any) => {
    if (params.seriesName === '编排节点' && params.data?.nodeData) {
      setSelectedChainNode(params.data.nodeData as DispatchChainNode);
    }
  };

  // ========== 渲染 ==========
  if (loading) return <div style={{ textAlign: 'center', padding: 100 }}><Spin size="large" /></div>;

  return (
    <div>
      <h2 style={{ marginBottom: 16 }}>煤炭全流程地图</h2>

      {/* 编排链路提示 */}
      {chainPlan && (
        <Alert
          message={<Space>
            <RocketOutlined />
            <span>编排链路: {chainPlan.planNo} — 订单: {chainPlan.orderNo}</span>
            <Tag color={chainPlan.status === 'executing' ? 'processing' : chainPlan.status === 'completed' ? 'success' : 'default'}>{CHAIN_NODE_STATUS_CONFIG[chainPlan.status as keyof typeof CHAIN_NODE_STATUS_CONFIG]?.label || chainPlan.status}</Tag>
            <Button size="small" type="link" onClick={() => navigate(`/orchestration/${chainPlan.id}`)}>查看详情</Button>
            <Button size="small" type="link" onClick={() => navigate('/map')}>清除链路</Button>
          </Space>}
          type="info" showIcon={false} style={{ marginBottom: 16 }}
        />
      )}

      {/* 统计卡片 */}
      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={3}><Card size="small"><Statistic title="矿井" value={mines.length} suffix="个" valueStyle={{ color: '#52c41a', fontSize: 20 }} /></Card></Col>
        <Col span={3}><Card size="small"><Statistic title="煤场" value={stockyards.length} suffix="个" valueStyle={{ color: '#fa8c16', fontSize: 20 }} /></Card></Col>
        <Col span={4}><Card size="small"><Statistic title="总库存" value={stockyards.reduce((s, y) => s + y.currentStock, 0)} suffix="吨" valueStyle={{ fontSize: 20 }} /></Card></Col>
        <Col span={3}><Card size="small"><Statistic title="客户" value={customers.length} suffix="个" valueStyle={{ color: '#722ed1', fontSize: 20 }} /></Card></Col>
        <Col span={3}><Card size="small"><Statistic title="在途" value={shipments.filter(s => s.status === 'in_transit').length} suffix="批" valueStyle={{ color: '#1890ff', fontSize: 20 }} /></Card></Col>
        {chainPlan && <>
          <Col span={4}><Card size="small"><Statistic title="编排节点" value={chainPlan.nodes.length} suffix="个" valueStyle={{ color: '#faad14', fontSize: 20 }} /></Card></Col>
          <Col span={4}><Card size="small"><Statistic title="编排链路" value={chainPlan.links.length} suffix="条" valueStyle={{ color: '#faad14', fontSize: 20 }} /></Card></Col>
        </>}
        <Col span={chainPlan ? 0 : 8} style={{ textAlign: 'right' }}><Button icon={<ReloadOutlined />} onClick={loadData}>刷新</Button></Col>
      </Row>

      <Row gutter={16}>
        {/* 地图 */}
        <Col span={chainPlan ? 16 : 18}>
          <Card bodyStyle={{ padding: 0 }}>
            <ReactECharts ref={chartRef} option={getChartOption()} style={{ height: 600 }} onEvents={{ click: handleNodeClick }} />
          </Card>
        </Col>

        {/* 右侧面板 */}
        <Col span={chainPlan ? 8 : 6}>
          {/* 图例 */}
          <Card title="图例" size="small" style={{ marginBottom: 16 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4, fontSize: 12 }}>
              <div><FundOutlined style={{ color: '#52c41a' }} /> 矿井</div>
              <div><InboxOutlined style={{ color: '#8c8c8c' }} /> 原煤仓</div>
              <div><ExperimentOutlined style={{ color: '#1890ff' }} /> 选煤厂</div>
              <div><DatabaseOutlined style={{ color: '#722ed1' }} /> 产品仓</div>
              <div><MergeOutlined style={{ color: '#eb2f96' }} /> 配煤中心</div>
              <div><HomeOutlined style={{ color: '#fa8c16' }} /> 煤场</div>
              <div><TruckOutlined style={{ color: '#13c2c2' }} /> 站台</div>
              <div><GlobalOutlined style={{ color: '#2f54eb' }} /> 港口</div>
              <div><ShopOutlined style={{ color: '#f5222d' }} /> 客户</div>
            </div>
          </Card>

          {/* 编排链路节点详情 */}
          {selectedChainNode ? (
            <Card
              title={<Space>
                {NODE_ICONS[selectedChainNode.nodeType]}
                <span>{CHAIN_NODE_TYPE_CONFIG[selectedChainNode.nodeType]?.label} — {selectedChainNode.entityName}</span>
              </Space>}
              size="small"
              extra={<Tag color={CHAIN_NODE_STATUS_CONFIG[selectedChainNode.status]?.color}>{CHAIN_NODE_STATUS_CONFIG[selectedChainNode.status]?.label}</Tag>}
              style={{ marginBottom: 16 }}
            >
              {/* 基本信息 */}
              <Descriptions column={1} size="small" bordered style={{ marginBottom: 12 }}>
                <Descriptions.Item label="计划输入量">{formatQuantity(selectedChainNode.plannedInputQuantity)} 吨</Descriptions.Item>
                <Descriptions.Item label="计划输出量">{formatQuantity(selectedChainNode.plannedOutputQuantity)} 吨</Descriptions.Item>
                {selectedChainNode.yieldRate != null && <Descriptions.Item label="产率">{selectedChainNode.yieldRate}%</Descriptions.Item>}
                {selectedChainNode.lossQuantity != null && selectedChainNode.lossQuantity > 0 && <Descriptions.Item label="损耗">{formatQuantity(selectedChainNode.lossQuantity)} 吨</Descriptions.Item>}
                <Descriptions.Item label="计划时间">{formatDateTime(selectedChainNode.plannedStartTime)}</Descriptions.Item>
                <Descriptions.Item label="计划完成">{formatDateTime(selectedChainNode.plannedEndTime)}</Descriptions.Item>
                {selectedChainNode.remark && <Descriptions.Item label="备注">{selectedChainNode.remark}</Descriptions.Item>}
              </Descriptions>

              {/* 输入物 */}
              {selectedChainNode.inputMaterials?.length > 0 && (
                <>
                  <Divider orientationMargin={0} style={{ margin: '8px 0', fontSize: 12 }}>输入物</Divider>
                  {selectedChainNode.inputMaterials.map((m, i) => (
                    <Card key={i} size="small" style={{ marginBottom: 6, background: '#f6ffed' }}>
                      <Space direction="vertical" size={2} style={{ width: '100%' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span style={{ fontWeight: 500 }}>{m.name}</span>
                          <Tag>{formatQuantity(m.quantity)} 吨</Tag>
                        </div>
                        {m.batchNo && <div style={{ fontSize: 11, color: '#999' }}>批次: {m.batchNo}</div>}
                        {m.quality && (
                          <div style={{ fontSize: 11, color: '#666' }}>
                            {m.quality.calorificValue && <span>热值:{m.quality.calorificValue} </span>}
                            {m.quality.ash != null && <span>灰分:{m.quality.ash}% </span>}
                            {m.quality.sulfur != null && <span>硫分:{m.quality.sulfur}% </span>}
                            {m.quality.totalMoisture != null && <span>水分:{m.quality.totalMoisture}%</span>}
                          </div>
                        )}
                      </Space>
                    </Card>
                  ))}
                </>
              )}

              {/* 输出物 */}
              {selectedChainNode.outputMaterials?.length > 0 && (
                <>
                  <Divider orientationMargin={0} style={{ margin: '8px 0', fontSize: 12 }}>输出物</Divider>
                  {selectedChainNode.outputMaterials.map((m, i) => (
                    <Card key={i} size="small" style={{ marginBottom: 6, background: '#e6f7ff' }}>
                      <Space direction="vertical" size={2} style={{ width: '100%' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span style={{ fontWeight: 500 }}>{m.name}</span>
                          <Tag color="blue">{formatQuantity(m.quantity)} 吨</Tag>
                        </div>
                        {m.batchNo && <div style={{ fontSize: 11, color: '#999' }}>批次: {m.batchNo}</div>}
                        {m.quality && (
                          <div style={{ fontSize: 11, color: '#666' }}>
                            {m.quality.calorificValue && <span>热值:{m.quality.calorificValue} </span>}
                            {m.quality.ash != null && <span>灰分:{m.quality.ash}% </span>}
                            {m.quality.sulfur != null && <span>硫分:{m.quality.sulfur}% </span>}
                            {m.quality.totalMoisture != null && <span>水分:{m.quality.totalMoisture}%</span>}
                          </div>
                        )}
                      </Space>
                    </Card>
                  ))}
                </>
              )}

              {/* 质量变化 */}
              {selectedChainNode.inputQuality && selectedChainNode.outputQuality && (
                <>
                  <Divider orientationMargin={0} style={{ margin: '8px 0', fontSize: 12 }}>质量变化</Divider>
                  <table style={{ width: '100%', fontSize: 11, borderCollapse: 'collapse' }}>
                    <thead><tr style={{ background: '#fafafa' }}>
                      <th style={{ padding: 3, textAlign: 'left' }}>指标</th>
                      <th style={{ padding: 3, textAlign: 'right' }}>输入</th>
                      <th style={{ padding: 3, textAlign: 'right' }}>输出</th>
                      <th style={{ padding: 3, textAlign: 'right' }}>变化</th>
                    </tr></thead>
                    <tbody>
                      {selectedChainNode.inputQuality.calorificValue && (
                        <tr>
                          <td style={{ padding: 3 }}>热值</td>
                          <td style={{ padding: 3, textAlign: 'right' }}>{selectedChainNode.inputQuality.calorificValue}</td>
                          <td style={{ padding: 3, textAlign: 'right' }}>{selectedChainNode.outputQuality.calorificValue}</td>
                          <td style={{ padding: 3, textAlign: 'right', color: (selectedChainNode.outputQuality.calorificValue || 0) >= (selectedChainNode.inputQuality.calorificValue || 0) ? '#52c41a' : '#ff4d4f' }}>
                            {(selectedChainNode.outputQuality.calorificValue || 0) - (selectedChainNode.inputQuality.calorificValue || 0) > 0 ? '+' : ''}{(selectedChainNode.outputQuality.calorificValue || 0) - (selectedChainNode.inputQuality.calorificValue || 0)}
                          </td>
                        </tr>
                      )}
                      {selectedChainNode.inputQuality.ash != null && (
                        <tr>
                          <td style={{ padding: 3 }}>灰分(%)</td>
                          <td style={{ padding: 3, textAlign: 'right' }}>{selectedChainNode.inputQuality.ash}</td>
                          <td style={{ padding: 3, textAlign: 'right' }}>{selectedChainNode.outputQuality.ash}</td>
                          <td style={{ padding: 3, textAlign: 'right', color: (selectedChainNode.outputQuality.ash || 0) <= (selectedChainNode.inputQuality.ash || 0) ? '#52c41a' : '#ff4d4f' }}>
                            {((selectedChainNode.outputQuality.ash || 0) - (selectedChainNode.inputQuality.ash || 0)) > 0 ? '+' : ''}{((selectedChainNode.outputQuality.ash || 0) - (selectedChainNode.inputQuality.ash || 0)).toFixed(1)}
                          </td>
                        </tr>
                      )}
                      {selectedChainNode.inputQuality.sulfur != null && (
                        <tr>
                          <td style={{ padding: 3 }}>硫分(%)</td>
                          <td style={{ padding: 3, textAlign: 'right' }}>{selectedChainNode.inputQuality.sulfur}</td>
                          <td style={{ padding: 3, textAlign: 'right' }}>{selectedChainNode.outputQuality.sulfur}</td>
                          <td style={{ padding: 3, textAlign: 'right', color: (selectedChainNode.outputQuality.sulfur || 0) <= (selectedChainNode.inputQuality.sulfur || 0) ? '#52c41a' : '#ff4d4f' }}>
                            {((selectedChainNode.outputQuality.sulfur || 0) - (selectedChainNode.inputQuality.sulfur || 0)) > 0 ? '+' : ''}{((selectedChainNode.outputQuality.sulfur || 0) - (selectedChainNode.inputQuality.sulfur || 0)).toFixed(2)}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </>
              )}

              {/* 关联出站链路 */}
              {chainPlan && chainPlan.links.filter(l => l.fromNodeId === selectedChainNode.id).length > 0 && (
                <>
                  <Divider orientationMargin={0} style={{ margin: '8px 0', fontSize: 12 }}>出站链路</Divider>
                  {chainPlan.links.filter(l => l.fromNodeId === selectedChainNode.id).map(link => {
                    const toNode = chainPlan.nodes.find(n => n.id === link.toNodeId);
                    return (
                      <Card key={link.id} size="small" style={{ marginBottom: 6 }}>
                        <div style={{ fontSize: 12 }}>
                          <div>→ {toNode?.entityName}</div>
                          <Space size={8} style={{ marginTop: 4 }}>
                            <Tag>{CHAIN_LINK_TRANSPORT_CONFIG[link.transportMode]?.label || link.transportMode}</Tag>
                            <span>{formatQuantity(link.plannedQuantity)} 吨</span>
                            <Tag color={CHAIN_LINK_STATUS_CONFIG[link.status]?.color}>{CHAIN_LINK_STATUS_CONFIG[link.status]?.label}</Tag>
                          </Space>
                        </div>
                      </Card>
                    );
                  })}
                </>
              )}
            </Card>
          ) : chainPlan ? (
            <Card title="编排链路节点" size="small" style={{ marginBottom: 16 }}>
              <Space direction="vertical" style={{ width: '100%' }} size={4}>
                {chainPlan.nodes.map((node, i) => (
                  <div
                    key={node.id}
                    onClick={() => setSelectedChainNode(node)}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 8, padding: '6px 8px',
                      borderRadius: 6, cursor: 'pointer', border: '1px solid #f0f0f0',
                      background: node.status === 'executing' ? '#e6f7ff' : node.status === 'completed' ? '#f6ffed' : node.status === 'exception' ? '#fff2f0' : '#fafafa',
                    }}
                  >
                    <div style={{
                      width: 22, height: 22, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                      background: NODE_COLORS[node.nodeType], color: '#fff', fontSize: 10, fontWeight: 'bold', flexShrink: 0,
                    }}>
                      {i + 1}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 12, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {CHAIN_NODE_TYPE_CONFIG[node.nodeType]?.label}: {node.entityName}
                      </div>
                      <div style={{ fontSize: 11, color: '#999' }}>
                        {node.plannedOutputQuantity} 吨
                        {node.yieldRate != null && ` | 产率${node.yieldRate}%`}
                      </div>
                    </div>
                    <Tag color={CHAIN_NODE_STATUS_CONFIG[node.status]?.color} style={{ fontSize: 10 }}>
                      {CHAIN_NODE_STATUS_CONFIG[node.status]?.label}
                    </Tag>
                  </div>
                ))}
              </Space>
            </Card>
          ) : (
            <Card title="节点详情" size="small">
              <Empty description="点击地图节点查看详情" />
            </Card>
          )}

          {/* 运输统计 */}
          <Card title="运输统计" size="small">
            <Space direction="vertical" style={{ width: '100%' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>汽运:</span><Tag color="blue">{shipments.filter(s => s.transportMode === 'truck').length} 批</Tag></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>铁运:</span><Tag color="green">{shipments.filter(s => s.transportMode === 'rail').length} 批</Tag></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>水运:</span><Tag color="cyan">{shipments.filter(s => s.transportMode === 'ship').length} 批</Tag></div>
            </Space>
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default CoalFlowMap;
