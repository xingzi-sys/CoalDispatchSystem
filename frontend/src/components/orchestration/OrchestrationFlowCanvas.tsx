import React, { useState, useMemo } from 'react';
import { Card, Tag, Tooltip, Drawer, Descriptions, Divider } from 'antd';
import {
  FundOutlined,
  InboxOutlined,
  ExperimentOutlined,
  DatabaseOutlined,
  MergeOutlined,
  HomeOutlined,
  TruckOutlined,
  GlobalOutlined,
  ShopOutlined,
  ArrowRightOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  ExclamationCircleOutlined,
  SyncOutlined,
} from '@ant-design/icons';
import type {
  DispatchOrchestrationPlan,
  DispatchChainNode,
  DispatchChainLink,
  ChainNodeType,
  ChainNodeStatus,
} from '../../types/domain';
import { CHAIN_NODE_TYPE_CONFIG, CHAIN_NODE_STATUS_CONFIG, CHAIN_LINK_STATUS_CONFIG } from '../../utils/constants';
import { formatDateTime } from '../../utils/format';

interface OrchestrationFlowCanvasProps {
  plan: DispatchOrchestrationPlan;
  onNodeClick?: (node: DispatchChainNode) => void;
}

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

const STATUS_COLORS: Record<ChainNodeStatus, string> = {
  pending: '#d9d9d9',
  executing: '#1890ff',
  completed: '#52c41a',
  exception: '#ff4d4f',
  skipped: '#bfbfbf',
};

interface LayoutGroup {
  type: 'single' | 'multi-source';
  nodes: DispatchChainNode[];
  targetNode?: DispatchChainNode;
  links: DispatchChainLink[];
}

function buildLayoutGroups(plan: DispatchOrchestrationPlan): LayoutGroup[] {
  const groups: LayoutGroup[] = [];
  const processed = new Set<string>();

  // 找出哪些节点有多个入站链路（汇聚节点）
  const incomingCount = new Map<string, number>();
  plan.links.forEach(l => {
    incomingCount.set(l.toNodeId, (incomingCount.get(l.toNodeId) || 0) + 1);
  });

  // 找出汇聚节点
  const convergenceNodes = new Set(
    Array.from(incomingCount.entries())
      .filter(([, count]) => count > 1)
      .map(([nodeId]) => nodeId)
  );

  for (const node of plan.nodes) {
    if (processed.has(node.id)) continue;

    if (convergenceNodes.has(node.id)) {
      // 这是一个汇聚节点，找出所有来源节点
      const sourceLinks = plan.links.filter(l => l.toNodeId === node.id);
      const sourceNodes = sourceLinks
        .map(l => plan.nodes.find(n => n.id === l.fromNodeId))
        .filter(Boolean) as DispatchChainNode[];

      if (sourceNodes.length > 1) {
        groups.push({
          type: 'multi-source',
          nodes: sourceNodes,
          targetNode: node,
          links: sourceLinks,
        });
        sourceNodes.forEach(n => processed.add(n.id));
        processed.add(node.id);
        continue;
      }
    }

    // 普通单节点
    if (!processed.has(node.id)) {
      groups.push({
        type: 'single',
        nodes: [node],
        links: plan.links.filter(l => l.fromNodeId === node.id),
      });
      processed.add(node.id);
    }
  }

  return groups;
}

// ========== 节点卡片组件 ==========
const NodeCard: React.FC<{
  node: DispatchChainNode;
  onClick: (node: DispatchChainNode) => void;
  compact?: boolean;
}> = ({ node, onClick, compact = false }) => {
  const config = CHAIN_NODE_TYPE_CONFIG[node.nodeType];
  const statusColor = STATUS_COLORS[node.status];

  return (
    <Tooltip
      title={
        <div>
          <div><strong>{config?.label}</strong>: {node.entityName}</div>
          <div>输入: {node.plannedInputQuantity} 吨 | 输出: {node.plannedOutputQuantity} 吨</div>
          {node.inputMaterials?.length > 0 && (
            <div>输入物: {node.inputMaterials.map(m => m.name).join(', ')}</div>
          )}
          {node.outputMaterials?.length > 0 && (
            <div>输出物: {node.outputMaterials.map(m => m.name).join(', ')}</div>
          )}
          <div>状态: {CHAIN_NODE_STATUS_CONFIG[node.status]?.label}</div>
          {node.remark && <div>备注: {node.remark}</div>}
        </div>
      }
    >
      <div
        onClick={() => onClick(node)}
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          cursor: 'pointer',
          minWidth: compact ? 80 : 100,
          padding: compact ? '8px 6px' : '12px 8px',
          borderRadius: 8,
          border: `2px solid ${statusColor}`,
          background: node.status === 'executing' ? '#e6f7ff' : node.status === 'completed' ? '#f6ffed' : node.status === 'exception' ? '#fff2f0' : '#fafafa',
          transition: 'all 0.3s',
          position: 'relative',
        }}
      >
        {/* 序号 */}
        <div style={{
          position: 'absolute', top: -8, left: -8,
          width: 20, height: 20, borderRadius: '50%',
          background: statusColor, color: '#fff',
          fontSize: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold',
        }}>
          {node.sequence}
        </div>

        {/* 图标 */}
        <div style={{ fontSize: compact ? 20 : 28, color: config?.color, marginBottom: 4 }}>
          {NODE_ICONS[node.nodeType]}
        </div>

        {/* 类型标签 */}
        <Tag color={config?.color} style={{ margin: '4px 0', fontSize: compact ? 10 : 11 }}>
          {config?.label}
        </Tag>

        {/* 名称 */}
        <div style={{
          fontSize: compact ? 10 : 12, fontWeight: 500, textAlign: 'center',
          maxWidth: compact ? 70 : 90, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
        }}>
          {node.entityName}
        </div>

        {/* 数量 */}
        <div style={{ fontSize: compact ? 10 : 11, color: '#666', marginTop: 2 }}>
          {node.plannedOutputQuantity} 吨
        </div>

        {/* 输入物摘要 */}
        {node.inputMaterials && node.inputMaterials.length > 1 && (
          <div style={{ fontSize: 9, color: '#999', marginTop: 2, textAlign: 'center' }}>
            {node.inputMaterials.length} 种输入
          </div>
        )}

        {/* 状态 */}
        <div style={{ marginTop: 4 }}>
          {node.status === 'completed' ? <CheckCircleOutlined style={{ color: '#52c41a' }} /> :
           node.status === 'executing' ? <SyncOutlined spin style={{ color: '#1890ff' }} /> :
           node.status === 'exception' ? <ExclamationCircleOutlined style={{ color: '#ff4d4f' }} /> :
           <ClockCircleOutlined style={{ color: '#d9d9d9' }} />}
        </div>
      </div>
    </Tooltip>
  );
};

// ========== 链路箭头组件 ==========
const LinkArrow: React.FC<{
  link: DispatchChainLink;
  compact?: boolean;
}> = ({ link, compact = false }) => {
  const statusColor = link.status === 'arrived' ? '#52c41a' : link.status === 'in_transit' ? '#1890ff' : link.status === 'exception' ? '#ff4d4f' : '#d9d9d9';

  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      minWidth: compact ? 40 : 60, padding: '0 4px',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        <div style={{ width: compact ? 12 : 20, height: 2, background: statusColor }} />
        <ArrowRightOutlined style={{ color: statusColor, fontSize: compact ? 10 : 14 }} />
        <div style={{ width: compact ? 12 : 20, height: 2, background: statusColor }} />
      </div>
      <Tag style={{ fontSize: compact ? 9 : 10, marginTop: 4 }}>
        {CHAIN_LINK_STATUS_CONFIG[link.status]?.label || link.transportMode}
      </Tag>
      <div style={{ fontSize: compact ? 9 : 10, color: '#999' }}>
        {link.plannedQuantity} 吨
      </div>
    </div>
  );
};

// ========== 主组件 ==========
const OrchestrationFlowCanvas: React.FC<OrchestrationFlowCanvasProps> = ({ plan, onNodeClick }) => {
  const [selectedNode, setSelectedNode] = useState<DispatchChainNode | null>(null);
  const [drawerVisible, setDrawerVisible] = useState(false);

  const handleNodeClick = (node: DispatchChainNode) => {
    setSelectedNode(node);
    setDrawerVisible(true);
    onNodeClick?.(node);
  };

  const layoutGroups = useMemo(() => buildLayoutGroups(plan), [plan]);

  if (plan.nodes.length === 0) {
    return (
      <Card>
        <div style={{ textAlign: 'center', padding: 40, color: '#999' }}>
          <ExclamationCircleOutlined style={{ fontSize: 48, marginBottom: 16 }} />
          <p>无可用资源，无法生成编排链路</p>
          <p style={{ fontSize: 12 }}>建议联系矿井安排生产补充或调整交期</p>
        </div>
      </Card>
    );
  }

  return (
    <div>
      {/* 编排链路画布 */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        overflowX: 'auto',
        padding: '24px 16px',
        gap: 0,
        minHeight: 200,
      }}>
        {layoutGroups.map((group, groupIndex) => {
          const isLastGroup = groupIndex === layoutGroups.length - 1;

          if (group.type === 'multi-source' && group.targetNode) {
            // 多源汇聚：多个来源节点 → 目标节点
            return (
              <React.Fragment key={`group-${groupIndex}`}>
                <div style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 8,
                }}>
                  {/* 来源节点（垂直排列） */}
                  <div style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'flex-end',
                    gap: 8,
                  }}>
                    {group.nodes.map((node) => (
                      <div key={node.id} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <NodeCard node={node} onClick={handleNodeClick} compact />
                        <LinkArrow link={group.links.find(l => l.fromNodeId === node.id)!} compact />
                      </div>
                    ))}
                  </div>

                  {/* 汇聚标记 */}
                  <div style={{
                    fontSize: 10,
                    color: '#999',
                    textAlign: 'center',
                    padding: '4px 8px',
                    background: '#f0f0f0',
                    borderRadius: 4,
                  }}>
                    多源汇聚
                  </div>
                </div>

                {/* 目标节点 */}
                <NodeCard node={group.targetNode} onClick={handleNodeClick} />

                {/* 后续链路 */}
                {!isLastGroup && (() => {
                  const outLink = plan.links.find(l => l.fromNodeId === group.targetNode!.id);
                  return outLink ? <LinkArrow link={outLink} /> : null;
                })()}
              </React.Fragment>
            );
          }

          // 单节点
          const node = group.nodes[0];
          const outLink = plan.links.find(l => l.fromNodeId === node.id);
          const isLast = isLastGroup;

          return (
            <React.Fragment key={node.id}>
              <NodeCard node={node} onClick={handleNodeClick} />
              {!isLast && outLink && <LinkArrow link={outLink} />}
            </React.Fragment>
          );
        })}
      </div>

      {/* 节点详情抽屉 */}
      <Drawer
        title={selectedNode ? `${CHAIN_NODE_TYPE_CONFIG[selectedNode.nodeType]?.label || ''} - ${selectedNode.entityName}` : '节点详情'}
        open={drawerVisible}
        onClose={() => { setDrawerVisible(false); setSelectedNode(null); }}
        width={520}
      >
        {selectedNode && (
          <div>
            <Descriptions column={1} size="small" bordered>
              <Descriptions.Item label="节点类型">
                <Tag color={CHAIN_NODE_TYPE_CONFIG[selectedNode.nodeType]?.color}>
                  {CHAIN_NODE_TYPE_CONFIG[selectedNode.nodeType]?.label}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="关联实体">{selectedNode.entityName}</Descriptions.Item>
              <Descriptions.Item label="状态">
                <Tag color={CHAIN_NODE_STATUS_CONFIG[selectedNode.status]?.color}>
                  {CHAIN_NODE_STATUS_CONFIG[selectedNode.status]?.label}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="计划输入量">{selectedNode.plannedInputQuantity} 吨</Descriptions.Item>
              <Descriptions.Item label="计划输出量">{selectedNode.plannedOutputQuantity} 吨</Descriptions.Item>
              {selectedNode.yieldRate != null && <Descriptions.Item label="产率">{selectedNode.yieldRate}%</Descriptions.Item>}
              {selectedNode.lossQuantity != null && selectedNode.lossQuantity > 0 && <Descriptions.Item label="损耗量">{selectedNode.lossQuantity} 吨</Descriptions.Item>}
              <Descriptions.Item label="计划开始">{formatDateTime(selectedNode.plannedStartTime)}</Descriptions.Item>
              <Descriptions.Item label="计划完成">{formatDateTime(selectedNode.plannedEndTime)}</Descriptions.Item>
              {selectedNode.remark && <Descriptions.Item label="备注">{selectedNode.remark}</Descriptions.Item>}
            </Descriptions>

            {/* 输入物 */}
            {selectedNode.inputMaterials && selectedNode.inputMaterials.length > 0 && (
              <>
                <Divider>输入物</Divider>
                {selectedNode.inputMaterials.map((m, i) => (
                  <Card key={i} size="small" style={{ marginBottom: 8, background: '#f6ffed' }}>
                    <Descriptions column={2} size="small">
                      <Descriptions.Item label="物料名称">{m.name}</Descriptions.Item>
                      <Descriptions.Item label="数量">{m.quantity} 吨</Descriptions.Item>
                      {m.batchNo && <Descriptions.Item label="批次号">{m.batchNo}</Descriptions.Item>}
                      {m.quality?.calorificValue && <Descriptions.Item label="热值">{m.quality.calorificValue} kcal/kg</Descriptions.Item>}
                      {m.quality?.ash != null && <Descriptions.Item label="灰分">{m.quality.ash}%</Descriptions.Item>}
                      {m.quality?.sulfur != null && <Descriptions.Item label="硫分">{m.quality.sulfur}%</Descriptions.Item>}
                      {m.quality?.totalMoisture != null && <Descriptions.Item label="水分">{m.quality.totalMoisture}%</Descriptions.Item>}
                      {m.quality?.cakingIndex != null && <Descriptions.Item label="G值">{m.quality.cakingIndex}</Descriptions.Item>}
                    </Descriptions>
                  </Card>
                ))}
              </>
            )}

            {/* 输出物 */}
            {selectedNode.outputMaterials && selectedNode.outputMaterials.length > 0 && (
              <>
                <Divider>输出物</Divider>
                {selectedNode.outputMaterials.map((m, i) => (
                  <Card key={i} size="small" style={{ marginBottom: 8, background: '#e6f7ff' }}>
                    <Descriptions column={2} size="small">
                      <Descriptions.Item label="物料名称">{m.name}</Descriptions.Item>
                      <Descriptions.Item label="数量">{m.quantity} 吨</Descriptions.Item>
                      {m.batchNo && <Descriptions.Item label="批次号">{m.batchNo}</Descriptions.Item>}
                      {m.quality?.calorificValue && <Descriptions.Item label="热值">{m.quality.calorificValue} kcal/kg</Descriptions.Item>}
                      {m.quality?.ash != null && <Descriptions.Item label="灰分">{m.quality.ash}%</Descriptions.Item>}
                      {m.quality?.sulfur != null && <Descriptions.Item label="硫分">{m.quality.sulfur}%</Descriptions.Item>}
                      {m.quality?.totalMoisture != null && <Descriptions.Item label="水分">{m.quality.totalMoisture}%</Descriptions.Item>}
                      {m.quality?.cakingIndex != null && <Descriptions.Item label="G值">{m.quality.cakingIndex}</Descriptions.Item>}
                    </Descriptions>
                  </Card>
                ))}
              </>
            )}

            {/* 质量对比 */}
            {selectedNode.inputQuality && selectedNode.outputQuality && (
              <>
                <Divider>质量变化</Divider>
                <table style={{ width: '100%', fontSize: 12, borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ background: '#fafafa' }}>
                      <th style={{ padding: 4, textAlign: 'left' }}>指标</th>
                      <th style={{ padding: 4, textAlign: 'right' }}>输入</th>
                      <th style={{ padding: 4, textAlign: 'right' }}>输出</th>
                      <th style={{ padding: 4, textAlign: 'right' }}>变化</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedNode.inputQuality.calorificValue != null && (
                      <tr>
                        <td style={{ padding: 4 }}>热值(kcal/kg)</td>
                        <td style={{ padding: 4, textAlign: 'right' }}>{selectedNode.inputQuality.calorificValue}</td>
                        <td style={{ padding: 4, textAlign: 'right' }}>{selectedNode.outputQuality.calorificValue}</td>
                        <td style={{ padding: 4, textAlign: 'right', color: (selectedNode.outputQuality.calorificValue || 0) >= (selectedNode.inputQuality.calorificValue || 0) ? '#52c41a' : '#ff4d4f' }}>
                          {(selectedNode.outputQuality.calorificValue || 0) - (selectedNode.inputQuality.calorificValue || 0) > 0 ? '+' : ''}{(selectedNode.outputQuality.calorificValue || 0) - (selectedNode.inputQuality.calorificValue || 0)}
                        </td>
                      </tr>
                    )}
                    {selectedNode.inputQuality.ash != null && (
                      <tr>
                        <td style={{ padding: 4 }}>灰分(%)</td>
                        <td style={{ padding: 4, textAlign: 'right' }}>{selectedNode.inputQuality.ash}</td>
                        <td style={{ padding: 4, textAlign: 'right' }}>{selectedNode.outputQuality.ash}</td>
                        <td style={{ padding: 4, textAlign: 'right', color: (selectedNode.outputQuality.ash || 0) <= (selectedNode.inputQuality.ash || 0) ? '#52c41a' : '#ff4d4f' }}>
                          {((selectedNode.outputQuality.ash || 0) - (selectedNode.inputQuality.ash || 0)) > 0 ? '+' : ''}{((selectedNode.outputQuality.ash || 0) - (selectedNode.inputQuality.ash || 0)).toFixed(1)}
                        </td>
                      </tr>
                    )}
                    {selectedNode.inputQuality.sulfur != null && (
                      <tr>
                        <td style={{ padding: 4 }}>硫分(%)</td>
                        <td style={{ padding: 4, textAlign: 'right' }}>{selectedNode.inputQuality.sulfur}</td>
                        <td style={{ padding: 4, textAlign: 'right' }}>{selectedNode.outputQuality.sulfur}</td>
                        <td style={{ padding: 4, textAlign: 'right', color: (selectedNode.outputQuality.sulfur || 0) <= (selectedNode.inputQuality.sulfur || 0) ? '#52c41a' : '#ff4d4f' }}>
                          {((selectedNode.outputQuality.sulfur || 0) - (selectedNode.inputQuality.sulfur || 0)) > 0 ? '+' : ''}{((selectedNode.outputQuality.sulfur || 0) - (selectedNode.inputQuality.sulfur || 0)).toFixed(2)}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </>
            )}

            {/* 出站链路 */}
            {plan.links.filter(l => l.fromNodeId === selectedNode.id).length > 0 && (
              <>
                <Divider>出站链路</Divider>
                {plan.links.filter(l => l.fromNodeId === selectedNode.id).map(link => {
                  const toNode = plan.nodes.find(n => n.id === link.toNodeId);
                  return (
                    <Card key={link.id} size="small" style={{ marginBottom: 8 }}>
                      <Descriptions column={1} size="small">
                        <Descriptions.Item label="目标">{toNode?.entityName}</Descriptions.Item>
                        <Descriptions.Item label="运输方式">
                          <Tag>{CHAIN_LINK_STATUS_CONFIG[link.status]?.label || link.transportMode}</Tag>
                        </Descriptions.Item>
                        <Descriptions.Item label="数量">{link.plannedQuantity} 吨</Descriptions.Item>
                        <Descriptions.Item label="发运时间">{formatDateTime(link.plannedDepartureTime)}</Descriptions.Item>
                        <Descriptions.Item label="到达时间">{formatDateTime(link.plannedArrivalTime)}</Descriptions.Item>
                      </Descriptions>
                    </Card>
                  );
                })}
              </>
            )}
          </div>
        )}
      </Drawer>
    </div>
  );
};

export default OrchestrationFlowCanvas;
