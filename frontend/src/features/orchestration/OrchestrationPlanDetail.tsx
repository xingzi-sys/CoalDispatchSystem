import React, { useState, useEffect } from 'react';
import { Card, Button, Space, message, Spin, Tabs, Table, Tag, Modal, Row, Col, Statistic, Alert } from 'antd';
import {
  ArrowLeftOutlined,
  RocketOutlined,
  CheckCircleOutlined,
  SendOutlined,
  ReloadOutlined,
  EnvironmentOutlined,
  DeleteOutlined,
  EditOutlined,
} from '@ant-design/icons';
import { useParams, useNavigate } from 'react-router-dom';
import apiClient from '../../services/api';
import OrchestrationFlowCanvas from '../../components/orchestration/OrchestrationFlowCanvas';
import OrchestrationPlanSummary from '../../components/orchestration/OrchestrationPlanSummary';
import type { DispatchOrchestrationPlan, DispatchChainNode } from '../../types/domain';
import { ORCHESTRATION_STATUS_CONFIG, CHAIN_NODE_TYPE_CONFIG, CHAIN_NODE_STATUS_CONFIG } from '../../utils/constants';
import { formatDateTime, formatQuantity } from '../../utils/format';
import type { ColumnsType } from 'antd/es/table';

const OrchestrationPlanDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [plan, setPlan] = useState<DispatchOrchestrationPlan | null>(null);

  const loadPlan = async () => {
    setLoading(true);
    try {
      const data = await apiClient.get<DispatchOrchestrationPlan>(`/orchestrationPlans/${id}`);
      setPlan(data);
    } catch (error) {
      // 如果API不存在，尝试从localStorage获取
      try {
        const stored = localStorage.getItem(`orchestration_${id}`);
        if (stored) {
          setPlan(JSON.parse(stored));
        } else {
          message.error('编排方案不存在');
        }
      } catch {
        message.error('加载编排方案失败');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPlan();
  }, [id]);

  // 删除方案
  const handleDelete = () => {
    if (!plan) return;
    Modal.confirm({
      title: '确定删除此方案？',
      content: plan.matchType === 'infeasible' ? '此为不可行方案，删除后可在订单页重新编排' : '删除后不可恢复',
      okText: '删除',
      okType: 'danger',
      onOk: async () => {
        try { await apiClient.delete(`/orchestrationPlans/${plan.id}`); } catch { /* ignore */ }
        localStorage.removeItem(`orchestration_${plan.id}`);
        message.success('方案已删除');
        navigate('/orchestration');
      },
    });
  };

  // 跳转到订单编辑需求
  const handleEditDemand = () => {
    if (!plan) return;
    navigate(`/sales/orders/${plan.orderId}`);
  };

  // 审核方案
  const handleReview = async () => {
    if (!plan) return;
    try {
      const updated = { ...plan, status: 'reviewed' as const, reviewedAt: new Date().toISOString(), reviewedBy: '调度员' };
      await apiClient.patch(`/orchestrationPlans/${plan.id}`, { status: 'reviewed', reviewedAt: updated.reviewedAt });
      setPlan(updated);
      message.success('方案已审核');
    } catch {
      // 本地模式
      const updated = { ...plan, status: 'reviewed' as const, reviewedAt: new Date().toISOString(), reviewedBy: '调度员' };
      localStorage.setItem(`orchestration_${plan.id}`, JSON.stringify(updated));
      setPlan(updated);
      message.success('方案已审核（本地）');
    }
  };

  // 执行方案
  const handleExecute = async () => {
    if (!plan) return;
    Modal.confirm({
      title: '确认执行编排方案',
      content: '执行后将向各环节下发调度指令，确定继续？',
      onOk: async () => {
        try {
          // 更新节点状态为执行中
          const updatedNodes = plan.nodes.map((n, i) => ({
            ...n,
            status: i === 0 ? 'executing' as const : 'pending' as const,
          }));
          const updated = { ...plan, status: 'executing' as const, nodes: updatedNodes };
          await apiClient.patch(`/orchestrationPlans/${plan.id}`, { status: 'executing' });
          setPlan(updated);
          message.success('方案已开始执行');
        } catch {
          const updatedNodes = plan.nodes.map((n, i) => ({
            ...n,
            status: i === 0 ? 'executing' as const : 'pending' as const,
          }));
          const updated = { ...plan, status: 'executing' as const, nodes: updatedNodes };
          localStorage.setItem(`orchestration_${plan.id}`, JSON.stringify(updated));
          setPlan(updated);
          message.success('方案已开始执行（本地）');
        }
      },
    });
  };

  // 完成节点
  const handleCompleteNode = (nodeId: string) => {
    if (!plan) return;
    const updatedNodes = plan.nodes.map(n => {
      if (n.id === nodeId) {
        return { ...n, status: 'completed' as const, actualEndTime: new Date().toISOString() };
      }
      // 激活下一个节点
      const completedNode = plan.nodes.find(nn => nn.id === nodeId);
      if (completedNode && n.sequence === completedNode.sequence + 1) {
        return { ...n, status: 'executing' as const, actualStartTime: new Date().toISOString() };
      }
      return n;
    });
    // 更新链路状态
    const updatedLinks = plan.links.map(l => {
      if (l.fromNodeId === nodeId) {
        return { ...l, status: 'arrived' as const };
      }
      return l;
    });
    const allCompleted = updatedNodes.every(n => n.status === 'completed' || n.status === 'skipped');
    const updated = {
      ...plan,
      nodes: updatedNodes,
      links: updatedLinks,
      status: allCompleted ? 'completed' as const : 'executing' as const,
    };
    localStorage.setItem(`orchestration_${plan.id}`, JSON.stringify(updated));
    setPlan(updated);
    message.success('节点已完成');
  };

  // 节点表格列
  const nodeColumns: ColumnsType<DispatchChainNode> = [
    {
      title: '序号',
      dataIndex: 'sequence',
      width: 60,
      align: 'center',
    },
    {
      title: '节点类型',
      dataIndex: 'nodeType',
      width: 100,
      render: (type) => {
        const config = CHAIN_NODE_TYPE_CONFIG[type];
        return config ? <Tag color={config.color}>{config.label}</Tag> : type;
      },
    },
    {
      title: '实体名称',
      dataIndex: 'entityName',
      width: 150,
    },
    {
      title: '输入量(吨)',
      dataIndex: 'plannedInputQuantity',
      width: 100,
      align: 'right',
      render: (num) => formatQuantity(num),
    },
    {
      title: '输出量(吨)',
      dataIndex: 'plannedOutputQuantity',
      width: 100,
      align: 'right',
      render: (num) => formatQuantity(num),
    },
    {
      title: '计划开始',
      dataIndex: 'plannedStartTime',
      width: 160,
      render: formatDateTime,
    },
    {
      title: '计划完成',
      dataIndex: 'plannedEndTime',
      width: 160,
      render: formatDateTime,
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 100,
      render: (status) => {
        const config = CHAIN_NODE_STATUS_CONFIG[status];
        return config ? <Tag color={config.color}>{config.label}</Tag> : status;
      },
    },
    {
      title: '操作',
      key: 'action',
      width: 120,
      render: (_, record) => (
        <Space size="small">
          {record.status === 'executing' && plan?.status === 'executing' && (
            <Button type="link" size="small" onClick={() => handleCompleteNode(record.id)}>
              完成
            </Button>
          )}
          {record.remark && <span style={{ fontSize: 11, color: '#999' }}>{record.remark}</span>}
        </Space>
      ),
    },
  ];

  if (loading) {
    return <div style={{ textAlign: 'center', padding: 100 }}><Spin size="large" /></div>;
  }

  if (!plan) {
    return <div style={{ textAlign: 'center', padding: 100 }}>编排方案不存在</div>;
  }

  const completedNodes = plan.nodes.filter(n => n.status === 'completed').length;
  const executingNodes = plan.nodes.filter(n => n.status === 'executing').length;
  const exceptionNodes = plan.nodes.filter(n => n.status === 'exception').length;

  return (
    <div>
      {/* 顶部操作栏 */}
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Space>
          <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(-1)}>返回</Button>
          <h2 style={{ margin: 0 }}>编排方案详情</h2>
        </Space>
        <Space>
          {plan.matchType === 'infeasible' ? (
            <>
              <Button icon={<EditOutlined />} onClick={handleEditDemand}>编辑需求</Button>
              <Button danger icon={<DeleteOutlined />} onClick={handleDelete}>删除方案</Button>
            </>
          ) : (
            <>
              {plan.status === 'draft' && (
                <>
                  <Button icon={<CheckCircleOutlined />} onClick={handleReview}>审核方案</Button>
                  <Button type="primary" icon={<SendOutlined />} onClick={handleExecute}>执行方案</Button>
                </>
              )}
              {plan.status === 'reviewed' && (
                <Button type="primary" icon={<SendOutlined />} onClick={handleExecute}>执行方案</Button>
              )}
              {plan.status === 'executing' && (
                <Button icon={<ReloadOutlined />} onClick={loadPlan}>刷新状态</Button>
              )}
              <Button icon={<EnvironmentOutlined />} onClick={() => navigate(`/map?chainId=${plan.id}`)}>
                地图查看
              </Button>
              <Button danger icon={<DeleteOutlined />} onClick={handleDelete}>删除</Button>
            </>
          )}
        </Space>
      </div>

      {/* 方案摘要 */}
      <OrchestrationPlanSummary
        plan={plan}
        onViewChain={() => {}}
        onViewMap={() => navigate(`/map?chainId=${plan.id}`)}
      />

      {/* 统计卡片 */}
      <Row gutter={16} style={{ marginTop: 16, marginBottom: 16 }}>
        <Col span={4}>
          <Card size="small"><Statistic title="总节点" value={plan.nodes.length} /></Card>
        </Col>
        <Col span={4}>
          <Card size="small"><Statistic title="已完成" value={completedNodes} valueStyle={{ color: '#52c41a' }} /></Card>
        </Col>
        <Col span={4}>
          <Card size="small"><Statistic title="执行中" value={executingNodes} valueStyle={{ color: '#1890ff' }} /></Card>
        </Col>
        <Col span={4}>
          <Card size="small"><Statistic title="异常" value={exceptionNodes} valueStyle={{ color: '#ff4d4f' }} /></Card>
        </Col>
        <Col span={4}>
          <Card size="small"><Statistic title="链路数" value={plan.links.length} /></Card>
        </Col>
        <Col span={4}>
          <Card size="small"><Statistic title="目标数量" value={plan.targetQuantity} suffix="吨" /></Card>
        </Col>
      </Row>

      {/* 流程画布和节点列表 */}
      <Card title="编排流程画布" style={{ marginBottom: 16 }}>
        <OrchestrationFlowCanvas plan={plan} />
      </Card>

      <Card title="编排节点明细">
        <Table
          columns={nodeColumns}
          dataSource={plan.nodes}
          rowKey="id"
          pagination={false}
          size="small"
          scroll={{ x: 1000 }}
        />
      </Card>
    </div>
  );
};

export default OrchestrationPlanDetail;
