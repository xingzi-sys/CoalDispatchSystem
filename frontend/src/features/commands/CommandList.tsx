import React, { useState, useEffect } from 'react';
import { Card, Space, Button, Input, Select, Row, Col, message, Modal, Form, Timeline } from 'antd';
import { SearchOutlined, ReloadOutlined, MessageOutlined } from '@ant-design/icons';
import apiClient from '../../services/api';
import StatsCard from '../../components/status/StatsCard';
import StatusTag from '../../components/status/StatusTag';
import DataTable from '../../components/tables/DataTable';
import { COMMAND_STATUS_CONFIG } from '../../utils/constants';
import { formatDateTime } from '../../utils/format';
import type { DispatchCommand, CommandFeedback } from '../../types/domain';
import type { ColumnsType } from 'antd/es/table';

const { Option } = Select;
const { TextArea } = Input;

const CommandList: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [commands, setCommands] = useState<DispatchCommand[]>([]);
  const [total, setTotal] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // 筛选条件
  const [filters, setFilters] = useState({
    status: undefined as string | undefined,
    keyword: undefined as string | undefined,
  });

  // 统计数据
  const [stats, setStats] = useState({
    total: 0,
    issued: 0,
    processing: 0,
    completed: 0,
    overdue: 0,
  });

  // 反馈对话框
  const [feedbackModalVisible, setFeedbackModalVisible] = useState(false);
  const [feedbackCommand, setFeedbackCommand] = useState<DispatchCommand | null>(null);
  const [feedbacks, setFeedbacks] = useState<CommandFeedback[]>([]);
  const [feedbackForm] = Form.useForm();
  const [feedbackLoading, setFeedbackLoading] = useState(false);

  // 加载指令数据
  const loadCommands = async () => {
    setLoading(true);
    try {
      const params: any = {
        _page: currentPage,
        _limit: pageSize,
        _sort: 'createdAt',
        _order: 'desc',
      };
      if (filters.status) params.status = filters.status;
      if (filters.keyword) params.q = filters.keyword;

      const response = await apiClient.get('/commands', { params });
      const data = response;
      setCommands(Array.isArray(data) ? data : []);

      // 获取总数
      const countResponse = await apiClient.get('/commands', { params: { ...params, _page: undefined, _limit: undefined } });
      setTotal(Array.isArray(countResponse) ? countResponse.length : 0);
    } catch (error) {
      console.error('Failed to load commands:', error);
      message.error('加载指令数据失败');
    } finally {
      setLoading(false);
    }
  };

  // 加载统计数据
  const loadStats = async () => {
    try {
      const response = await apiClient.get<DispatchCommand[]>('/commands');
      const allCommands = response;
      setStats({
        total: allCommands.length,
        issued: allCommands.filter(c => c.status === 'issued').length,
        processing: allCommands.filter(c => c.status === 'processing' || c.status === 'accepted').length,
        completed: allCommands.filter(c => c.status === 'completed').length,
        overdue: allCommands.filter(c => c.status === 'overdue').length,
      });
    } catch (error) {
      console.error('Failed to load stats:', error);
    }
  };

  useEffect(() => {
    loadCommands();
  }, [currentPage, pageSize, filters]);

  useEffect(() => {
    loadStats();
  }, []);

  // 加载反馈记录
  const loadFeedbacks = async (commandId: string) => {
    try {
      const response = await apiClient.get<CommandFeedback[]>('/commandFeedbacks', { params: { commandId } });
      setFeedbacks(response);
    } catch (error) {
      console.error('Failed to load feedbacks:', error);
    }
  };

  // 打开反馈对话框
  const handleOpenFeedback = async (command: DispatchCommand) => {
    setFeedbackCommand(command);
    await loadFeedbacks(command.id);
    setFeedbackModalVisible(true);
  };

  // 提交反馈
  const handleSubmitFeedback = async (values: any) => {
    if (!feedbackCommand) return;

    setFeedbackLoading(true);
    try {
      const newFeedback = {
        commandId: feedbackCommand.id,
        content: values.content,
        progress: values.progress || 0,
        createdAt: new Date().toISOString(),
        createdBy: 'current-user',
        createdByName: '调度员',
      };

      await apiClient.post('/commandFeedbacks', newFeedback);
      message.success('反馈提交成功');
      feedbackForm.resetFields();
      await loadFeedbacks(feedbackCommand.id);
    } catch (error) {
      console.error('Failed to submit feedback:', error);
      message.error('反馈提交失败');
    } finally {
      setFeedbackLoading(false);
    }
  };

  // 表格列定义
  const columns: ColumnsType<DispatchCommand> = [
    {
      title: '指令编号',
      dataIndex: 'commandNo',
      key: 'commandNo',
      width: 140,
      render: (text) => <span style={{ fontWeight: 500 }}>{text}</span>,
    },
    { title: '标题', dataIndex: 'title', key: 'title', width: 250, ellipsis: true },
    { title: '目标单位', dataIndex: 'targetOrgName', key: 'targetOrgName', width: 120 },
    {
      title: '截止时间',
      dataIndex: 'deadline',
      key: 'deadline',
      width: 160,
      render: (date, record) => {
        const isOverdue = new Date(date) < new Date() && record.status !== 'completed' && record.status !== 'closed';
        return (
          <span style={{ color: isOverdue ? '#ff4d4f' : undefined }}>
            {formatDateTime(date)}
            {isOverdue && ' (已超时)'}
          </span>
        );
      },
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status) => <StatusTag type="command" status={status} />,
    },
    { title: '创建时间', dataIndex: 'createdAt', key: 'createdAt', width: 160, render: formatDateTime },
    {
      title: '操作',
      key: 'action',
      width: 120,
      fixed: 'right',
      render: (_, record) => (
        <Space size="small">
          {record.status !== 'draft' && record.status !== 'closed' && (
            <Button
              type="link"
              size="small"
              icon={<MessageOutlined />}
              onClick={() => handleOpenFeedback(record)}
            >
              反馈
            </Button>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div>
      <h2 style={{ marginBottom: 16 }}>调度指令中心</h2>

      {/* 统计卡片 */}
      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={4}>
          <StatsCard title="总指令" value={stats.total} />
        </Col>
        <Col span={5}>
          <StatsCard
            title="已下发"
            value={stats.issued}
            valueStyle={{ color: '#1890ff' }}
          />
        </Col>
        <Col span={5}>
          <StatsCard
            title="处理中"
            value={stats.processing}
            valueStyle={{ color: '#722ed1' }}
          />
        </Col>
        <Col span={5}>
          <StatsCard
            title="已完成"
            value={stats.completed}
            valueStyle={{ color: '#52c41a' }}
          />
        </Col>
        <Col span={5}>
          <StatsCard
            title="已超时"
            value={stats.overdue}
            valueStyle={{ color: '#ff4d4f' }}
          />
        </Col>
      </Row>

      {/* 筛选栏 */}
      <Card style={{ marginBottom: 16 }}>
        <Row gutter={16} align="middle">
          <Col span={6}>
            <Input
              placeholder="搜索指令编号、标题"
              prefix={<SearchOutlined />}
              allowClear
              onChange={(e) => setFilters({ ...filters, keyword: e.target.value || undefined })}
            />
          </Col>
          <Col span={4}>
            <Select
              placeholder="指令状态"
              allowClear
              style={{ width: '100%' }}
              onChange={(value) => setFilters({ ...filters, status: value })}
            >
              {Object.entries(COMMAND_STATUS_CONFIG).map(([key, config]) => (
                <Option key={key} value={key}>{config.label}</Option>
              ))}
            </Select>
          </Col>
          <Col span={14} style={{ textAlign: 'right' }}>
            <Button icon={<ReloadOutlined />} onClick={loadCommands}>
              刷新
            </Button>
          </Col>
        </Row>
      </Card>

      {/* 指令表格 */}
      <Card>
        <DataTable
          columns={columns}
          dataSource={commands}
          rowKey="id"
          loading={loading}
          scroll={{ x: 1200 }}
          currentPage={currentPage}
          pageSize={pageSize}
          total={total}
          onPageChange={(page, size) => {
            setCurrentPage(page);
            setPageSize(size);
          }}
        />
      </Card>

      {/* 反馈对话框 */}
      <Modal
        title={`指令反馈 - ${feedbackCommand?.commandNo}`}
        open={feedbackModalVisible}
        onCancel={() => {
          setFeedbackModalVisible(false);
          setFeedbackCommand(null);
          setFeedbacks([]);
          feedbackForm.resetFields();
        }}
        footer={null}
        width={700}
      >
        {feedbackCommand && (
          <div>
            <Card size="small" style={{ marginBottom: 16 }}>
              <p><strong>标题：</strong>{feedbackCommand.title}</p>
              <p><strong>内容：</strong>{feedbackCommand.content}</p>
              <p><strong>目标单位：</strong>{feedbackCommand.targetOrgName}</p>
              <p><strong>截止时间：</strong>{formatDateTime(feedbackCommand.deadline)}</p>
            </Card>

            <h4>反馈记录</h4>
            {feedbacks.length === 0 ? (
              <p style={{ color: '#999', textAlign: 'center', padding: 20 }}>暂无反馈记录</p>
            ) : (
              <Timeline
                style={{ marginBottom: 16 }}
                items={feedbacks.map(fb => ({
                  children: (
                    <div>
                      <div style={{ color: '#999', fontSize: 12 }}>
                        {formatDateTime(fb.createdAt)} - {fb.createdByName}
                      </div>
                      <div>{fb.content}</div>
                      {fb.progress !== undefined && fb.progress > 0 && (
                        <Space>
                          <span>进度:</span>
                          <div style={{ width: 100, height: 8, background: '#f0f0f0', borderRadius: 4 }}>
                            <div
                              style={{
                                width: `${fb.progress}%`,
                                height: '100%',
                                background: '#1890ff',
                                borderRadius: 4,
                              }}
                            />
                          </div>
                          <span>{fb.progress}%</span>
                        </Space>
                      )}
                    </div>
                  ),
                }))}
              />
            )}

            <h4>提交反馈</h4>
            <Form
              form={feedbackForm}
              layout="vertical"
              onFinish={handleSubmitFeedback}
            >
              <Form.Item name="content" label="反馈内容" rules={[{ required: true, message: '请输入反馈内容' }]}>
                <TextArea rows={3} placeholder="请输入反馈内容" />
              </Form.Item>
              <Form.Item name="progress" label="进度 (%)">
                <Input type="number" min={0} max={100} placeholder="请输入进度百分比" />
              </Form.Item>
              <Form.Item style={{ textAlign: 'right' }}>
                <Button type="primary" htmlType="submit" loading={feedbackLoading}>
                  提交反馈
                </Button>
              </Form.Item>
            </Form>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default CommandList;
