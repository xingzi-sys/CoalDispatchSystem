import React, { useState, useEffect } from 'react';
import { Card, Table, Tag, Space, Button, Input, Select, Row, Col, Statistic, message, Tabs, Progress } from 'antd';
import {
  SearchOutlined,
  ReloadOutlined,
  PlusOutlined,
  CheckCircleOutlined,
  SyncOutlined,
} from '@ant-design/icons';
import apiClient from '../../services/api';
import { formatQuantity, formatDate, formatDateTime } from '../../utils/format';
import type { ProductionPlan, ProductionActual } from '../../types/domain';
import type { ColumnsType } from 'antd/es/table';

const { Option } = Select;
const { TabPane } = Tabs;

const ProductionPlanList: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [plans, setPlans] = useState<ProductionPlan[]>([]);
  const [actuals, setActuals] = useState<ProductionActual[]>([]);
  const [activeTab, setActiveTab] = useState('plans');

  // 统计数据
  const [stats, setStats] = useState({
    totalPlanned: 0,
    totalActual: 0,
    completionRate: 0,
    executingCount: 0,
    completedCount: 0,
  });

  // 加载数据
  const loadData = async () => {
    setLoading(true);
    try {
      const [plansData, actualsData] = await Promise.all([
        apiClient.get('/productionPlans', { params: { _sort: 'planDate', _order: 'desc' } }),
        apiClient.get('/productionActuals', { params: { _sort: 'recordDate', _order: 'desc' } }),
      ]);

      setPlans(plansData as ProductionPlan[]);
      setActuals(actualsData as ProductionActual[]);

      // 计算统计数据
      const allPlans = plansData as ProductionPlan[];
      const completedPlans = allPlans.filter(p => p.status === 'completed' && p.actualQuantity !== undefined);
      const totalPlanned = completedPlans.reduce((sum, p) => sum + p.plannedQuantity, 0);
      const totalActual = completedPlans.reduce((sum, p) => sum + (p.actualQuantity || 0), 0);

      setStats({
        totalPlanned,
        totalActual,
        completionRate: totalPlanned > 0 ? Math.round((totalActual / totalPlanned) * 100 * 10) / 10 : 0,
        executingCount: allPlans.filter(p => p.status === 'executing').length,
        completedCount: completedPlans.length,
      });
    } catch (error) {
      console.error('Failed to load production data:', error);
      message.error('加载生产数据失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // 生产计划表格列
  const planColumns: ColumnsType<ProductionPlan> = [
    { title: '计划编号', dataIndex: 'planNo', key: 'planNo', width: 140 },
    { title: '矿井', dataIndex: 'mineName', key: 'mineName', width: 100 },
    {
      title: '计划周期',
      dataIndex: 'period',
      key: 'period',
      width: 80,
      render: (period) => {
        const periodMap: Record<string, string> = { daily: '日', weekly: '周', monthly: '月' };
        return periodMap[period] || period;
      },
    },
    { title: '计划日期', dataIndex: 'planDate', key: 'planDate', width: 100, render: formatDate },
    { title: '产品', dataIndex: 'productName', key: 'productName', width: 100 },
    { title: '煤种', dataIndex: 'coalType', key: 'coalType', width: 80 },
    {
      title: '计划产量',
      dataIndex: 'plannedQuantity',
      key: 'plannedQuantity',
      width: 100,
      align: 'right',
      render: (num) => `${formatQuantity(num)} 吨`,
    },
    {
      title: '实际产量',
      dataIndex: 'actualQuantity',
      key: 'actualQuantity',
      width: 100,
      align: 'right',
      render: (num) => num !== undefined ? `${formatQuantity(num)} 吨` : '-',
    },
    {
      title: '完成率',
      key: 'completionRate',
      width: 150,
      render: (_, record) => {
        if (record.completionRate === undefined) return '-';
        const color = record.completionRate >= 100 ? '#52c41a' : record.completionRate >= 90 ? '#1890ff' : '#faad14';
        return (
          <Progress
            percent={Math.min(record.completionRate, 100)}
            size="small"
            strokeColor={color}
            format={() => `${record.completionRate}%`}
          />
        );
      },
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 80,
      render: (status) => {
        const statusMap: Record<string, { label: string; color: string }> = {
          draft: { label: '草稿', color: 'default' },
          approved: { label: '已审批', color: 'blue' },
          executing: { label: '执行中', color: 'processing' },
          completed: { label: '已完成', color: 'success' },
        };
        const config = statusMap[status];
        return config ? <Tag color={config.color}>{config.label}</Tag> : status;
      },
    },
    { title: '备注', dataIndex: 'remark', key: 'remark', width: 150, ellipsis: true },
  ];

  // 实际产量表格列
  const actualColumns: ColumnsType<ProductionActual> = [
    { title: '记录编号', dataIndex: 'recordNo', key: 'recordNo', width: 140 },
    { title: '矿井', dataIndex: 'mineName', key: 'mineName', width: 100 },
    { title: '记录日期', dataIndex: 'recordDate', key: 'recordDate', width: 100, render: formatDate },
    {
      title: '班次',
      dataIndex: 'shift',
      key: 'shift',
      width: 80,
      render: (shift) => {
        const shiftMap: Record<string, string> = { morning: '早班', afternoon: '中班', night: '晚班' };
        return shiftMap[shift] || shift;
      },
    },
    { title: '产品', dataIndex: 'productName', key: 'productName', width: 100 },
    {
      title: '实际产量',
      dataIndex: 'actualQuantity',
      key: 'actualQuantity',
      width: 100,
      align: 'right',
      render: (num) => `${formatQuantity(num)} 吨`,
    },
    {
      title: '煤质指标',
      key: 'quality',
      width: 200,
      render: (_, record) => (
        <Space size="small" direction="vertical" style={{ fontSize: 12 }}>
          <span>热值: {record.quality.calorificValue || '-'} kcal/kg</span>
          <span>灰分: {record.quality.ash || '-'}% | 硫分: {record.quality.sulfur || '-'}%</span>
        </Space>
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 80,
      render: (status) => {
        const statusMap: Record<string, { label: string; color: string }> = {
          reported: { label: '已上报', color: 'processing' },
          verified: { label: '已核实', color: 'success' },
          rejected: { label: '已驳回', color: 'error' },
        };
        const config = statusMap[status];
        return config ? <Tag color={config.color}>{config.label}</Tag> : status;
      },
    },
    { title: '上报人', dataIndex: 'reportedBy', key: 'reportedBy', width: 80 },
  ];

  return (
    <div>
      <h2 style={{ marginBottom: 16 }}>生产调度管理</h2>

      {/* 统计卡片 */}
      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={5}>
          <Card size="small">
            <Statistic title="累计计划产量" value={stats.totalPlanned} suffix="吨" />
          </Card>
        </Col>
        <Col span={5}>
          <Card size="small">
            <Statistic title="累计实际产量" value={stats.totalActual} suffix="吨" valueStyle={{ color: '#1890ff' }} />
          </Card>
        </Col>
        <Col span={5}>
          <Card size="small">
            <Statistic
              title="总体完成率"
              value={stats.completionRate}
              suffix="%"
              valueStyle={{ color: stats.completionRate >= 100 ? '#52c41a' : '#faad14' }}
              prefix={stats.completionRate >= 100 ? <CheckCircleOutlined /> : <SyncOutlined spin />}
            />
          </Card>
        </Col>
        <Col span={4}>
          <Card size="small">
            <Statistic title="执行中" value={stats.executingCount} suffix="个" valueStyle={{ color: '#1890ff' }} />
          </Card>
        </Col>
        <Col span={5}>
          <Card size="small">
            <Statistic title="已完成" value={stats.completedCount} suffix="个" valueStyle={{ color: '#52c41a' }} />
          </Card>
        </Col>
      </Row>

      {/* 主要内容 */}
      <Card>
        <Tabs activeKey={activeTab} onChange={setActiveTab}>
          <TabPane tab="生产计划" key="plans">
            <div style={{ marginBottom: 16, textAlign: 'right' }}>
              <Space>
                <Button icon={<ReloadOutlined />} onClick={loadData}>刷新</Button>
                <Button type="primary" icon={<PlusOutlined />} onClick={() => message.info('新建计划功能开发中')}>
                  新建计划
                </Button>
              </Space>
            </div>
            <Table
              columns={planColumns}
              dataSource={plans}
              rowKey="id"
              loading={loading}
              scroll={{ x: 1500 }}
              pagination={{ pageSize: 10 }}
            />
          </TabPane>
          <TabPane tab="实际产量" key="actuals">
            <div style={{ marginBottom: 16, textAlign: 'right' }}>
              <Space>
                <Button icon={<ReloadOutlined />} onClick={loadData}>刷新</Button>
                <Button type="primary" icon={<PlusOutlined />} onClick={() => message.info('上报产量功能开发中')}>
                  上报产量
                </Button>
              </Space>
            </div>
            <Table
              columns={actualColumns}
              dataSource={actuals}
              rowKey="id"
              loading={loading}
              scroll={{ x: 1200 }}
              pagination={{ pageSize: 10 }}
            />
          </TabPane>
        </Tabs>
      </Card>
    </div>
  );
};

export default ProductionPlanList;
