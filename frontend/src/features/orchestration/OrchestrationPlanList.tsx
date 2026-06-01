import React, { useState, useEffect } from 'react';
import { Card, Table, Tag, Button, Space, Row, Col, message, Statistic, Modal, Popconfirm, Alert } from 'antd';
import {
  RocketOutlined,
  EyeOutlined,
  EnvironmentOutlined,
  ReloadOutlined,
  DeleteOutlined,
  EditOutlined,
  ExclamationCircleOutlined,
  ClearOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import apiClient from '../../services/api';
import { ORCHESTRATION_STATUS_CONFIG, ORCHESTRATION_MATCH_TYPE_CONFIG, PRODUCT_USAGE_CONFIG } from '../../utils/constants';
import { formatDateTime, formatQuantity } from '../../utils/format';
import type { DispatchOrchestrationPlan, ProductUsage } from '../../types/domain';
import type { ColumnsType } from 'antd/es/table';

const OrchestrationPlanList: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [plans, setPlans] = useState<DispatchOrchestrationPlan[]>([]);

  const loadPlans = async () => {
    setLoading(true);
    try {
      const data = await apiClient.get('/orchestrationPlans');
      const apiPlans = Array.isArray(data) ? data : [];
      const localPlans: DispatchOrchestrationPlan[] = [];
      const keys = Object.keys(localStorage).filter(k => k.startsWith('orchestration_'));
      for (const key of keys) {
        try {
          const stored = JSON.parse(localStorage.getItem(key) || '');
          if (stored && stored.id && !apiPlans.find((p: DispatchOrchestrationPlan) => p.id === stored.id)) {
            localPlans.push(stored);
          }
        } catch { /* ignore */ }
      }
      setPlans([...apiPlans, ...localPlans]);
    } catch {
      const localPlans: DispatchOrchestrationPlan[] = [];
      const keys = Object.keys(localStorage).filter(k => k.startsWith('orchestration_'));
      for (const key of keys) {
        try {
          const stored = JSON.parse(localStorage.getItem(key) || '');
          if (stored && stored.id) localPlans.push(stored);
        } catch { /* ignore */ }
      }
      setPlans(localPlans);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadPlans(); }, []);

  // 删除方案
  const handleDelete = async (plan: DispatchOrchestrationPlan) => {
    try {
      await apiClient.delete(`/orchestrationPlans/${plan.id}`);
    } catch { /* API不可用时忽略 */ }
    localStorage.removeItem(`orchestration_${plan.id}`);
    message.success('方案已删除');
    loadPlans();
  };

  // 清理所有草稿和不可行方案
  const handleClearDrafts = () => {
    const draftsAndInfeasible = plans.filter(p => p.status === 'draft' || p.matchType === 'infeasible');
    if (draftsAndInfeasible.length === 0) {
      message.info('没有需要清理的方案');
      return;
    }
    Modal.confirm({
      title: '批量清理方案',
      content: `确定要删除 ${draftsAndInfeasible.length} 个草稿/不可行方案吗？此操作不可撤销。`,
      okText: '确定删除',
      okType: 'danger',
      onOk: async () => {
        for (const plan of draftsAndInfeasible) {
          try { await apiClient.delete(`/orchestrationPlans/${plan.id}`); } catch { /* ignore */ }
          localStorage.removeItem(`orchestration_${plan.id}`);
        }
        message.success(`已清理 ${draftsAndInfeasible.length} 个方案`);
        loadPlans();
      },
    });
  };

  // 跳转到订单编辑需求
  const handleEditDemand = (plan: DispatchOrchestrationPlan) => {
    navigate(`/sales/orders/${plan.orderId}`);
    message.info('请在订单详情页编辑需求后重新编排');
  };

  // 统计
  const stats = {
    total: plans.length,
    draft: plans.filter(p => p.status === 'draft' && p.matchType !== 'infeasible').length,
    infeasible: plans.filter(p => p.matchType === 'infeasible').length,
    executing: plans.filter(p => p.status === 'executing').length,
    completed: plans.filter(p => p.status === 'completed').length,
    exception: plans.filter(p => p.status === 'exception').length,
  };

  const columns: ColumnsType<DispatchOrchestrationPlan> = [
    {
      title: '方案编号',
      dataIndex: 'planNo',
      key: 'planNo',
      width: 180,
      render: (text, record) => (
        <Button type="link" onClick={() => navigate(`/orchestration/${record.id}`)}>
          {text}
        </Button>
      ),
    },
    {
      title: '关联订单',
      dataIndex: 'orderNo',
      key: 'orderNo',
      width: 160,
      render: (text, record) => (
        <Button type="link" onClick={() => navigate(`/sales/orders/${record.orderId}`)}>
          {text}
        </Button>
      ),
    },
    { title: '客户', dataIndex: 'customerName', key: 'customerName', width: 120 },
    { title: '产品', dataIndex: 'productName', key: 'productName', width: 120 },
    {
      title: '目标数量',
      dataIndex: 'targetQuantity',
      key: 'targetQuantity',
      width: 100,
      align: 'right',
      render: (num) => formatQuantity(num),
    },
    {
      title: '编排类型',
      dataIndex: 'matchType',
      key: 'matchType',
      width: 120,
      render: (type) => {
        const config = ORCHESTRATION_MATCH_TYPE_CONFIG[type];
        const color = type === 'infeasible' ? 'error' : type === 'direct_inventory' ? 'success' : type === 'full_process' ? 'processing' : 'default';
        return config ? <Tag color={color}>{config.label}</Tag> : type;
      },
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status) => {
        const config = ORCHESTRATION_STATUS_CONFIG[status];
        return config ? <Tag color={config.color}>{config.label}</Tag> : status;
      },
    },
    {
      title: '节点数',
      key: 'nodeCount',
      width: 80,
      align: 'center',
      render: (_, record) => record.nodes?.length || 0,
    },
    {
      title: '失败原因',
      key: 'failReason',
      width: 200,
      ellipsis: true,
      render: (_, record) => {
        if (record.matchType !== 'infeasible' || !record.infeasibleResult) return '-';
        return (
          <span style={{ color: '#ff4d4f', fontSize: 12 }}>
            {record.infeasibleResult.reason}
          </span>
        );
      },
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 140,
      render: formatDateTime,
    },
    {
      title: '操作',
      key: 'action',
      width: 240,
      fixed: 'right',
      render: (_, record) => (
        <Space size="small">
          <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => navigate(`/orchestration/${record.id}`)}>
            详情
          </Button>
          {record.matchType !== 'infeasible' && (
            <Button type="link" size="small" icon={<EnvironmentOutlined />} onClick={() => navigate(`/map?chainId=${record.id}`)}>
              地图
            </Button>
          )}
          {record.matchType === 'infeasible' && (
            <Button type="link" size="small" icon={<EditOutlined />} onClick={() => handleEditDemand(record)}>
              编辑需求
            </Button>
          )}
          <Popconfirm
            title="确定删除此方案？"
            description={record.matchType === 'infeasible' ? '此为不可行方案，删除后可在订单页重新编排' : '删除后不可恢复'}
            onConfirm={() => handleDelete(record)}
            okText="删除"
            cancelText="取消"
            okButtonProps={{ danger: true }}
          >
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <h2 style={{ marginBottom: 16 }}>调度编排中心</h2>

      {/* 统计卡片 */}
      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={3}>
          <Card size="small"><Statistic title="总方案" value={stats.total} prefix={<RocketOutlined />} /></Card>
        </Col>
        <Col span={3}>
          <Card size="small"><Statistic title="草稿" value={stats.draft} /></Card>
        </Col>
        <Col span={4}>
          <Card size="small"><Statistic title="不可行" value={stats.infeasible} valueStyle={{ color: '#ff4d4f' }} prefix={<ExclamationCircleOutlined />} /></Card>
        </Col>
        <Col span={4}>
          <Card size="small"><Statistic title="执行中" value={stats.executing} valueStyle={{ color: '#1890ff' }} /></Card>
        </Col>
        <Col span={4}>
          <Card size="small"><Statistic title="已完成" value={stats.completed} valueStyle={{ color: '#52c41a' }} /></Card>
        </Col>
        <Col span={3}>
          <Card size="small"><Statistic title="异常" value={stats.exception} valueStyle={{ color: '#fa8c16' }} /></Card>
        </Col>
        <Col span={3}>
          <Card size="small">
            <Button icon={<ClearOutlined />} danger block onClick={handleClearDrafts} disabled={stats.draft + stats.infeasible === 0}>
              清理草稿
            </Button>
          </Card>
        </Col>
      </Row>

      {/* 提示 */}
      {stats.infeasible > 0 && (
        <Alert
          type="warning"
          showIcon
          message={`当前有 ${stats.infeasible} 个不可行方案`}
          description='点击"编辑需求"可跳转到订单详情页修改客户需求后重新编排，或点击"删除"清理无效方案。'
          style={{ marginBottom: 16 }}
          closable
        />
      )}

      {/* 操作栏 */}
      <Card style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <Space>
            <span style={{ color: '#999' }}>提示：从订单详情页点击"自动生成调度方案"创建新方案</span>
          </Space>
          <Button icon={<ReloadOutlined />} onClick={loadPlans}>刷新</Button>
        </div>
      </Card>

      {/* 方案列表 */}
      <Card>
        <Table
          columns={columns}
          dataSource={plans}
          rowKey="id"
          loading={loading}
          scroll={{ x: 1600 }}
          pagination={{ pageSize: 10, showSizeChanger: true, showTotal: (total) => `共 ${total} 条` }}
          rowClassName={(record) => record.matchType === 'infeasible' ? 'ant-table-row-error' : ''}
        />
      </Card>
    </div>
  );
};

export default OrchestrationPlanList;
