import React, { useState, useEffect } from 'react';
import { Card, Table, Tag, Space, Button, Row, Col, Statistic, message, Tabs, Progress } from 'antd';
import {
  ReloadOutlined,
  PlusOutlined,
  CheckCircleOutlined,
  SyncOutlined,
} from '@ant-design/icons';
import apiClient from '../../services/api';
import { formatQuantity, formatDate } from '../../utils/format';
import type { WashingPlan, WashingOutput } from '../../types/domain';
import type { ColumnsType } from 'antd/es/table';

const { TabPane } = Tabs;

const WashingPlanList: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [plans, setPlans] = useState<WashingPlan[]>([]);
  const [outputs, setOutputs] = useState<WashingOutput[]>([]);
  const [activeTab, setActiveTab] = useState('plans');

  // 统计数据
  const [stats, setStats] = useState({
    totalInput: 0,
    totalOutput: 0,
    avgOutputRate: 0,
    executingCount: 0,
    completedCount: 0,
  });

  // 加载数据
  const loadData = async () => {
    setLoading(true);
    try {
      const [plansData, outputsData] = await Promise.all([
        apiClient.get('/washingPlans', { params: { _sort: 'planDate', _order: 'desc' } }),
        apiClient.get('/washingOutputs', { params: { _sort: 'recordDate', _order: 'desc' } }),
      ]);

      setPlans(plansData as WashingPlan[]);
      setOutputs(outputsData as WashingOutput[]);

      // 计算统计数据
      const allPlans = plansData as WashingPlan[];
      const completedPlans = allPlans.filter(p => p.status === 'completed' && p.actualInputQuantity !== undefined);
      const totalInput = completedPlans.reduce((sum, p) => sum + (p.actualInputQuantity || 0), 0);
      const allOutputs = outputsData as WashingOutput[];
      const totalOutput = allOutputs.filter(o => o.productType === 'concentrate').reduce((sum, o) => sum + o.outputQuantity, 0);

      setStats({
        totalInput,
        totalOutput,
        avgOutputRate: totalInput > 0 ? Math.round((totalOutput / totalInput) * 100 * 10) / 10 : 0,
        executingCount: allPlans.filter(p => p.status === 'executing').length,
        completedCount: completedPlans.length,
      });
    } catch (error) {
      console.error('Failed to load washing data:', error);
      message.error('加载洗选数据失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // 洗选计划表格列
  const planColumns: ColumnsType<WashingPlan> = [
    { title: '计划编号', dataIndex: 'planNo', key: 'planNo', width: 140 },
    { title: '选煤厂', dataIndex: 'plantName', key: 'plantName', width: 120 },
    { title: '计划日期', dataIndex: 'planDate', key: 'planDate', width: 100, render: formatDate },
    { title: '来源矿井', dataIndex: 'sourceMineName', key: 'sourceMineName', width: 100 },
    { title: '入洗煤种', dataIndex: 'inputCoalType', key: 'inputCoalType', width: 80 },
    {
      title: '计划入洗量',
      dataIndex: 'plannedInputQuantity',
      key: 'plannedInputQuantity',
      width: 100,
      align: 'right',
      render: (num) => `${formatQuantity(num)} 吨`,
    },
    {
      title: '实际入洗量',
      dataIndex: 'actualInputQuantity',
      key: 'actualInputQuantity',
      width: 100,
      align: 'right',
      render: (num) => num !== undefined ? `${formatQuantity(num)} 吨` : '-',
    },
    {
      title: '产出率',
      key: 'outputRate',
      width: 150,
      render: (_, record) => {
        const rate = record.actualOutputRate || record.expectedOutputRate;
        if (rate === undefined) return '-';
        const color = rate >= 60 ? '#52c41a' : rate >= 50 ? '#1890ff' : '#faad14';
        return (
          <Progress
            percent={rate}
            size="small"
            strokeColor={color}
            format={() => `${rate}%`}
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
  ];

  // 洗选产出表格列
  const outputColumns: ColumnsType<WashingOutput> = [
    { title: '记录编号', dataIndex: 'recordNo', key: 'recordNo', width: 140 },
    { title: '选煤厂', dataIndex: 'plantName', key: 'plantName', width: 120 },
    { title: '记录日期', dataIndex: 'recordDate', key: 'recordDate', width: 100, render: formatDate },
    {
      title: '产品类型',
      dataIndex: 'productType',
      key: 'productType',
      width: 80,
      render: (type) => {
        const typeMap: Record<string, { label: string; color: string }> = {
          concentrate: { label: '精煤', color: '#52c41a' },
          middling: { label: '中煤', color: '#1890ff' },
          slack: { label: '末煤', color: '#722ed1' },
          slime: { label: '煤泥', color: '#faad14' },
          gangue: { label: '矸石', color: '#d9d9d9' },
        };
        const config = typeMap[type];
        return config ? <Tag color={config.color}>{config.label}</Tag> : type;
      },
    },
    { title: '产品名称', dataIndex: 'productName', key: 'productName', width: 100 },
    {
      title: '产出量',
      dataIndex: 'outputQuantity',
      key: 'outputQuantity',
      width: 100,
      align: 'right',
      render: (num) => `${formatQuantity(num)} 吨`,
    },
    {
      title: '产出率',
      dataIndex: 'outputRate',
      key: 'outputRate',
      width: 80,
      align: 'right',
      render: (rate) => `${rate}%`,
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
        };
        const config = statusMap[status];
        return config ? <Tag color={config.color}>{config.label}</Tag> : status;
      },
    },
  ];

  return (
    <div>
      <h2 style={{ marginBottom: 16 }}>洗选加工调度</h2>

      {/* 统计卡片 */}
      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={5}>
          <Card size="small">
            <Statistic title="累计入洗量" value={stats.totalInput} suffix="吨" />
          </Card>
        </Col>
        <Col span={5}>
          <Card size="small">
            <Statistic title="精煤产出量" value={stats.totalOutput} suffix="吨" valueStyle={{ color: '#52c41a' }} />
          </Card>
        </Col>
        <Col span={5}>
          <Card size="small">
            <Statistic
              title="平均产出率"
              value={stats.avgOutputRate}
              suffix="%"
              valueStyle={{ color: '#1890ff' }}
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
          <TabPane tab="洗选计划" key="plans">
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
              scroll={{ x: 1200 }}
              pagination={{ pageSize: 10 }}
            />
          </TabPane>
          <TabPane tab="洗选产出" key="outputs">
            <div style={{ marginBottom: 16, textAlign: 'right' }}>
              <Space>
                <Button icon={<ReloadOutlined />} onClick={loadData}>刷新</Button>
                <Button type="primary" icon={<PlusOutlined />} onClick={() => message.info('记录产出功能开发中')}>
                  记录产出
                </Button>
              </Space>
            </div>
            <Table
              columns={outputColumns}
              dataSource={outputs}
              rowKey="id"
              loading={loading}
              scroll={{ x: 1400 }}
              pagination={{ pageSize: 10 }}
            />
          </TabPane>
        </Tabs>
      </Card>
    </div>
  );
};

export default WashingPlanList;
