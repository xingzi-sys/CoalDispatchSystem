import React, { useState, useEffect } from 'react';
import { Card, Tag, Space, Button, Input, Select, Row, Col, message, Modal, Form } from 'antd';
import { SearchOutlined, ReloadOutlined, PlusOutlined, FileTextOutlined } from '@ant-design/icons';
import apiClient from '../../services/api';
import StatsCard from '../../components/status/StatsCard';
import StatusTag from '../../components/status/StatusTag';
import DataTable from '../../components/tables/DataTable';
import { EXCEPTION_LEVEL_CONFIG, EXCEPTION_TYPES } from '../../utils/constants';
import { formatQuantity, formatDateTime } from '../../utils/format';
import type { ExceptionEvent } from '../../types/domain';
import type { ColumnsType } from 'antd/es/table';

const { Option } = Select;
const { TextArea } = Input;

const ExceptionList: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [exceptions, setExceptions] = useState<ExceptionEvent[]>([]);
  const [total, setTotal] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // 筛选条件
  const [filters, setFilters] = useState({
    level: undefined as string | undefined,
    status: undefined as string | undefined,
    keyword: undefined as string | undefined,
  });

  // 统计数据
  const [stats, setStats] = useState({
    total: 0,
    new: 0,
    processing: 0,
    resolved: 0,
    level1: 0,
    level2: 0,
  });

  // 新建异常对话框
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [createForm] = Form.useForm();
  const [createLoading, setCreateLoading] = useState(false);

  // 生成指令对话框
  const [commandModalVisible, setCommandModalVisible] = useState(false);
  const [commandForm] = Form.useForm();
  const [commandLoading, setCommandLoading] = useState(false);
  const [selectedException, setSelectedException] = useState<ExceptionEvent | null>(null);

  // 加载异常数据
  const loadExceptions = async () => {
    setLoading(true);
    try {
      const params: any = {
        _page: currentPage,
        _limit: pageSize,
        _sort: 'createdAt',
        _order: 'desc',
      };
      if (filters.level) params.level = filters.level;
      if (filters.status) params.status = filters.status;
      if (filters.keyword) params.q = filters.keyword;

      const data = await apiClient.get('/exceptions', { params });
      setExceptions(Array.isArray(data) ? data : []);

      // 获取总数
      const countData = await apiClient.get('/exceptions', { params: { ...params, _page: undefined, _limit: undefined } });
      setTotal(Array.isArray(countData) ? countData.length : 0);
    } catch (error) {
      console.error('Failed to load exceptions:', error);
      message.error('加载异常数据失败');
    } finally {
      setLoading(false);
    }
  };

  // 加载统计数据
  const loadStats = async () => {
    try {
      const allExceptions = await apiClient.get<ExceptionEvent[]>('/exceptions');
      setStats({
        total: allExceptions.length,
        new: allExceptions.filter(e => e.status === 'new').length,
        processing: allExceptions.filter(e => e.status === 'processing' || e.status === 'assigned').length,
        resolved: allExceptions.filter(e => e.status === 'resolved' || e.status === 'closed').length,
        level1: allExceptions.filter(e => e.level === 'level1').length,
        level2: allExceptions.filter(e => e.level === 'level2').length,
      });
    } catch (error) {
      console.error('Failed to load stats:', error);
    }
  };

  useEffect(() => {
    loadExceptions();
  }, [currentPage, pageSize, filters]);

  useEffect(() => {
    loadStats();
  }, []);

  // 创建异常
  const handleCreateException = async (values: any) => {
    setCreateLoading(true);
    try {
      const newException = {
        ...values,
        eventNo: `EX${new Date().toISOString().slice(0, 10).replace(/-/g, '')}${String(stats.total + 1).padStart(3, '0')}`,
        occurredAt: new Date().toISOString(),
        responsibleOrgId: 'org-001',
        status: 'new',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      await apiClient.post('/exceptions', newException);
      message.success('异常创建成功');
      setCreateModalVisible(false);
      createForm.resetFields();
      loadExceptions();
      loadStats();
    } catch (error) {
      console.error('Failed to create exception:', error);
      message.error('创建异常失败');
    } finally {
      setCreateLoading(false);
    }
  };

  // 打开生成指令对话框
  const handleOpenCommand = (exception: ExceptionEvent) => {
    setSelectedException(exception);
    commandForm.setFieldsValue({
      title: `关于${exception.description}的处置指令`,
      content: `针对异常${exception.eventNo}（${exception.description}），请相关单位立即处理。`,
      targetOrgName: exception.responsibleOrgName,
    });
    setCommandModalVisible(true);
  };

  // 生成调度指令
  const handleCreateCommand = async (values: any) => {
    if (!selectedException) return;

    setCommandLoading(true);
    try {
      const newCommand = {
        commandNo: `DC${new Date().toISOString().slice(0, 10).replace(/-/g, '')}${Date.now().toString().slice(-3)}`,
        title: values.title,
        content: values.content,
        targetOrgId: selectedException.responsibleOrgId,
        targetOrgName: values.targetOrgName,
        issuedByOrgId: 'org-dispatch',
        issuedByOrgName: '调度中心',
        deadline: values.deadline.toISOString(),
        relatedExceptionId: selectedException.id,
        status: 'issued',
        createdAt: new Date().toISOString(),
        issuedAt: new Date().toISOString(),
      };

      await apiClient.post('/commands', newCommand);

      // 更新异常状态为已分派
      await apiClient.patch(`/exceptions/${selectedException.id}`, {
        status: 'assigned',
        updatedAt: new Date().toISOString(),
      });

      message.success('调度指令已生成并下发');
      setCommandModalVisible(false);
      commandForm.resetFields();
      setSelectedException(null);
      loadExceptions();
      loadStats();
    } catch (error) {
      console.error('Failed to create command:', error);
      message.error('生成指令失败');
    } finally {
      setCommandLoading(false);
    }
  };

  // 表格列定义
  const columns: ColumnsType<ExceptionEvent> = [
    {
      title: '异常编号',
      dataIndex: 'eventNo',
      key: 'eventNo',
      width: 140,
      render: (text) => <span style={{ fontWeight: 500 }}>{text}</span>,
    },
    {
      title: '异常类型',
      dataIndex: 'type',
      key: 'type',
      width: 100,
      render: (type) => {
        const found = EXCEPTION_TYPES.find(t => t.value === type);
        return found ? found.label : type;
      },
    },
    {
      title: '等级',
      dataIndex: 'level',
      key: 'level',
      width: 80,
      render: (level) => <StatusTag type="exception" status={level} />,
    },
    { title: '描述', dataIndex: 'description', key: 'description', width: 300, ellipsis: true },
    { title: '影响对象', dataIndex: 'affectedObjectNo', key: 'affectedObjectNo', width: 140 },
    {
      title: '影响数量',
      dataIndex: 'affectedQuantity',
      key: 'affectedQuantity',
      width: 100,
      align: 'right',
      render: (num) => num ? formatQuantity(num) : '-',
    },
    { title: '责任单位', dataIndex: 'responsibleOrgName', key: 'responsibleOrgName', width: 120 },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status) => {
        const statusMap: Record<string, { label: string; color: string }> = {
          new: { label: '新建', color: 'error' },
          assigned: { label: '已分派', color: 'warning' },
          processing: { label: '处理中', color: 'processing' },
          resolved: { label: '已解决', color: 'success' },
          closed: { label: '已关闭', color: 'default' },
        };
        const config = statusMap[status];
        return config ? <Tag color={config.color}>{config.label}</Tag> : status;
      },
    },
    { title: '发生时间', dataIndex: 'occurredAt', key: 'occurredAt', width: 160, render: formatDateTime },
    {
      title: '操作',
      key: 'action',
      width: 120,
      fixed: 'right',
      render: (_, record) => (
        <Space size="small">
          {(record.status === 'new' || record.status === 'assigned') && (
            <Button
              type="link"
              size="small"
              icon={<FileTextOutlined />}
              onClick={() => handleOpenCommand(record)}
            >
              生成指令
            </Button>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div>
      <h2 style={{ marginBottom: 16 }}>异常预警中心</h2>

      {/* 统计卡片 */}
      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={4}>
          <StatsCard title="总异常" value={stats.total} />
        </Col>
        <Col span={4}>
          <StatsCard
            title="新建"
            value={stats.new}
            valueStyle={{ color: '#ff4d4f' }}
          />
        </Col>
        <Col span={4}>
          <StatsCard
            title="处理中"
            value={stats.processing}
            valueStyle={{ color: '#1890ff' }}
          />
        </Col>
        <Col span={4}>
          <StatsCard
            title="已解决"
            value={stats.resolved}
            valueStyle={{ color: '#52c41a' }}
          />
        </Col>
        <Col span={4}>
          <StatsCard
            title="一级异常"
            value={stats.level1}
            valueStyle={{ color: '#ff4d4f' }}
          />
        </Col>
        <Col span={4}>
          <StatsCard
            title="二级异常"
            value={stats.level2}
            valueStyle={{ color: '#fa8c16' }}
          />
        </Col>
      </Row>

      {/* 筛选栏 */}
      <Card style={{ marginBottom: 16 }}>
        <Row gutter={16} align="middle">
          <Col span={6}>
            <Input
              placeholder="搜索异常编号、描述"
              prefix={<SearchOutlined />}
              allowClear
              onChange={(e) => setFilters({ ...filters, keyword: e.target.value || undefined })}
            />
          </Col>
          <Col span={4}>
            <Select
              placeholder="异常等级"
              allowClear
              style={{ width: '100%' }}
              onChange={(value) => setFilters({ ...filters, level: value })}
            >
              {Object.entries(EXCEPTION_LEVEL_CONFIG).map(([key, config]) => (
                <Option key={key} value={key}>{config.label}</Option>
              ))}
            </Select>
          </Col>
          <Col span={4}>
            <Select
              placeholder="处理状态"
              allowClear
              style={{ width: '100%' }}
              onChange={(value) => setFilters({ ...filters, status: value })}
            >
              <Option value="new">新建</Option>
              <Option value="assigned">已分派</Option>
              <Option value="processing">处理中</Option>
              <Option value="resolved">已解决</Option>
              <Option value="closed">已关闭</Option>
            </Select>
          </Col>
          <Col span={10} style={{ textAlign: 'right' }}>
            <Space>
              <Button icon={<ReloadOutlined />} onClick={loadExceptions}>
                刷新
              </Button>
              <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateModalVisible(true)}>
                新建异常
              </Button>
            </Space>
          </Col>
        </Row>
      </Card>

      {/* 异常表格 */}
      <Card>
        <DataTable
          columns={columns}
          dataSource={exceptions}
          rowKey="id"
          loading={loading}
          scroll={{ x: 1800 }}
          currentPage={currentPage}
          pageSize={pageSize}
          total={total}
          onPageChange={(page, size) => {
            setCurrentPage(page);
            setPageSize(size);
          }}
        />
      </Card>

      {/* 新建异常对话框 */}
      <Modal
        title="新建异常"
        open={createModalVisible}
        onCancel={() => {
          setCreateModalVisible(false);
          createForm.resetFields();
        }}
        footer={null}
        width={600}
      >
        <Form
          form={createForm}
          layout="vertical"
          onFinish={handleCreateException}
        >
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="type" label="异常类型" rules={[{ required: true, message: '请选择异常类型' }]}>
                <Select placeholder="请选择异常类型">
                  {EXCEPTION_TYPES.map(type => (
                    <Option key={type.value} value={type.value}>{type.label}</Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="level" label="异常等级" rules={[{ required: true, message: '请选择异常等级' }]}>
                <Select placeholder="请选择异常等级">
                  {Object.entries(EXCEPTION_LEVEL_CONFIG).map(([key, config]) => (
                    <Option key={key} value={key}>{config.label}</Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="description" label="异常描述" rules={[{ required: true, message: '请输入异常描述' }]}>
            <TextArea rows={3} placeholder="请输入异常描述" />
          </Form.Item>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="location" label="发生地点">
                <Input placeholder="请输入发生地点" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="responsibleOrgName" label="责任单位" rules={[{ required: true, message: '请输入责任单位' }]}>
                <Input placeholder="请输入责任单位" />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item style={{ textAlign: 'right' }}>
            <Space>
              <Button onClick={() => {
                setCreateModalVisible(false);
                createForm.resetFields();
              }}>
                取消
              </Button>
              <Button type="primary" htmlType="submit" loading={createLoading}>
                创建
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      {/* 生成指令对话框 */}
      <Modal
        title="生成调度指令"
        open={commandModalVisible}
        onCancel={() => {
          setCommandModalVisible(false);
          commandForm.resetFields();
          setSelectedException(null);
        }}
        footer={null}
        width={600}
      >
        {selectedException && (
          <Card size="small" style={{ marginBottom: 16 }}>
            <p><strong>异常编号：</strong>{selectedException.eventNo}</p>
            <p><strong>异常描述：</strong>{selectedException.description}</p>
            <p><strong>异常等级：</strong>
              <StatusTag type="exception" status={selectedException.level} />
            </p>
          </Card>
        )}
        <Form
          form={commandForm}
          layout="vertical"
          onFinish={handleCreateCommand}
        >
          <Form.Item name="title" label="指令标题" rules={[{ required: true, message: '请输入指令标题' }]}>
            <Input placeholder="请输入指令标题" />
          </Form.Item>
          <Form.Item name="content" label="指令内容" rules={[{ required: true, message: '请输入指令内容' }]}>
            <TextArea rows={4} placeholder="请输入指令内容" />
          </Form.Item>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="targetOrgName" label="目标单位" rules={[{ required: true, message: '请输入目标单位' }]}>
                <Input placeholder="请输入目标单位" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="deadline" label="截止时间" rules={[{ required: true, message: '请选择截止时间' }]}>
                <input
                  type="datetime-local"
                  style={{ width: '100%', padding: '4px 11px', border: '1px solid #d9d9d9', borderRadius: 4 }}
                />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item style={{ textAlign: 'right' }}>
            <Space>
              <Button onClick={() => {
                setCommandModalVisible(false);
                commandForm.resetFields();
                setSelectedException(null);
              }}>
                取消
              </Button>
              <Button type="primary" htmlType="submit" loading={commandLoading}>
                生成并下发指令
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default ExceptionList;
