import React, { useState, useEffect } from 'react';
import { Card, Table, Tag, Space, Button, Row, Col, Statistic, message, Modal, Descriptions, Divider } from 'antd';
import {
  ReloadOutlined,
  PlusOutlined,
  EyeOutlined,
  FileTextOutlined,
} from '@ant-design/icons';
import apiClient from '../../services/api';
import { formatQuantity, formatDate, formatDateTime } from '../../utils/format';
import type { DispatchDailyReport } from '../../types/domain';
import type { ColumnsType } from 'antd/es/table';

const DailyReportList: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [reports, setReports] = useState<DispatchDailyReport[]>([]);
  const [selectedReport, setSelectedReport] = useState<DispatchDailyReport | null>(null);
  const [detailModalVisible, setDetailModalVisible] = useState(false);

  // 加载数据
  const loadData = async () => {
    setLoading(true);
    try {
      const data = await apiClient.get('/dispatchDailyReports', { params: { _sort: 'reportDate', _order: 'desc' } });
      setReports(data as DispatchDailyReport[]);
    } catch (error) {
      console.error('Failed to load reports:', error);
      message.error('加载日报数据失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // 查看详情
  const handleViewDetail = (report: DispatchDailyReport) => {
    setSelectedReport(report);
    setDetailModalVisible(true);
  };

  // 表格列定义
  const columns: ColumnsType<DispatchDailyReport> = [
    { title: '日报编号', dataIndex: 'reportNo', key: 'reportNo', width: 140 },
    { title: '报告日期', dataIndex: 'reportDate', key: 'reportDate', width: 100, render: formatDate },
    {
      title: '生产完成率',
      key: 'productionRate',
      width: 120,
      render: (_, record) => {
        const rate = record.productionSummary.completionRate;
        const color = rate >= 100 ? '#52c41a' : rate >= 90 ? '#1890ff' : '#faad14';
        return <span style={{ color, fontWeight: 500 }}>{rate}%</span>;
      },
    },
    {
      title: '总库存',
      key: 'inventory',
      width: 120,
      render: (_, record) => `${formatQuantity(record.inventorySummary.totalQuantity)} 吨`,
    },
    {
      title: '订单履约率',
      key: 'fulfillmentRate',
      width: 100,
      render: (_, record) => {
        const rate = record.salesSummary.fulfillmentRate;
        const color = rate >= 90 ? '#52c41a' : rate >= 80 ? '#1890ff' : '#faad14';
        return <span style={{ color }}>{rate}%</span>;
      },
    },
    {
      title: '今日发运',
      key: 'shipment',
      width: 120,
      render: (_, record) => (
        <Space size="small">
          <span>计划: {record.shipmentSummary.todayPlanned}</span>
          <span>完成: {record.shipmentSummary.todayCompleted}</span>
        </Space>
      ),
    },
    {
      title: '未处理异常',
      key: 'exceptions',
      width: 100,
      render: (_, record) => {
        const count = record.exceptionSummary.unprocessed;
        return <span style={{ color: count > 0 ? '#ff4d4f' : '#52c41a' }}>{count} 个</span>;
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
          published: { label: '已发布', color: 'success' },
        };
        const config = statusMap[status];
        return config ? <Tag color={config.color}>{config.label}</Tag> : status;
      },
    },
    {
      title: '操作',
      key: 'action',
      width: 100,
      render: (_, record) => (
        <Button type="link" icon={<EyeOutlined />} onClick={() => handleViewDetail(record)}>
          查看详情
        </Button>
      ),
    },
  ];

  return (
    <div>
      <h2 style={{ marginBottom: 16 }}>调度日报</h2>

      {/* 统计卡片 */}
      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={6}>
          <Card size="small">
            <Statistic title="总日报数" value={reports.length} suffix="份" />
          </Card>
        </Col>
        <Col span={6}>
          <Card size="small">
            <Statistic
              title="已发布"
              value={reports.filter(r => r.status === 'published').length}
              suffix="份"
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card size="small">
            <Statistic
              title="最新日报"
              value={reports.length > 0 ? reports[0].reportDate : '-'}
              valueStyle={{ fontSize: 16 }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card size="small">
            <Statistic
              title="平均生产完成率"
              value={reports.length > 0 ? Math.round(reports.reduce((sum, r) => sum + r.productionSummary.completionRate, 0) / reports.length * 10) / 10 : 0}
              suffix="%"
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
      </Row>

      {/* 日报列表 */}
      <Card>
        <div style={{ marginBottom: 16, textAlign: 'right' }}>
          <Space>
            <Button icon={<ReloadOutlined />} onClick={loadData}>刷新</Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={() => message.info('生成功能开发中')}>
              生成日报
            </Button>
          </Space>
        </div>
        <Table
          columns={columns}
          dataSource={reports}
          rowKey="id"
          loading={loading}
          scroll={{ x: 1200 }}
          pagination={{ pageSize: 10 }}
        />
      </Card>

      {/* 详情弹窗 */}
      <Modal
        title={`调度日报详情 - ${selectedReport?.reportNo}`}
        open={detailModalVisible}
        onCancel={() => {
          setDetailModalVisible(false);
          setSelectedReport(null);
        }}
        footer={null}
        width={800}
      >
        {selectedReport && (
          <div>
            <Descriptions column={2} bordered size="small">
              <Descriptions.Item label="报告日期">{formatDate(selectedReport.reportDate)}</Descriptions.Item>
              <Descriptions.Item label="状态">
                <Tag color={selectedReport.status === 'published' ? 'success' : 'default'}>
                  {selectedReport.status === 'published' ? '已发布' : '草稿'}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="生成时间">{formatDateTime(selectedReport.generatedAt)}</Descriptions.Item>
              <Descriptions.Item label="生成方式">{selectedReport.generatedBy}</Descriptions.Item>
            </Descriptions>

            <Divider>生产完成情况</Divider>
            <Descriptions column={2} bordered size="small">
              <Descriptions.Item label="计划产量">{formatQuantity(selectedReport.productionSummary.totalPlanned)} 吨</Descriptions.Item>
              <Descriptions.Item label="实际产量">{formatQuantity(selectedReport.productionSummary.totalActual)} 吨</Descriptions.Item>
              <Descriptions.Item label="完成率">
                <span style={{ color: selectedReport.productionSummary.completionRate >= 100 ? '#52c41a' : '#faad14' }}>
                  {selectedReport.productionSummary.completionRate}%
                </span>
              </Descriptions.Item>
            </Descriptions>
            <Table
              dataSource={selectedReport.productionSummary.mineDetails}
              rowKey="mineId"
              pagination={false}
              size="small"
              style={{ marginTop: 16 }}
              columns={[
                { title: '矿井', dataIndex: 'mineName', key: 'mineName' },
                { title: '计划产量', dataIndex: 'planned', key: 'planned', render: (n) => `${formatQuantity(n)} 吨` },
                { title: '实际产量', dataIndex: 'actual', key: 'actual', render: (n) => `${formatQuantity(n)} 吨` },
                { title: '完成率', dataIndex: 'completionRate', key: 'completionRate', render: (r) => `${r}%` },
              ]}
            />

            <Divider>库存情况</Divider>
            <Descriptions column={2} bordered size="small">
              <Descriptions.Item label="总库存">{formatQuantity(selectedReport.inventorySummary.totalQuantity)} 吨</Descriptions.Item>
              <Descriptions.Item label="可售库存">{formatQuantity(selectedReport.inventorySummary.availableQuantity)} 吨</Descriptions.Item>
              <Descriptions.Item label="锁定库存">{formatQuantity(selectedReport.inventorySummary.lockedQuantity)} 吨</Descriptions.Item>
              <Descriptions.Item label="冻结库存">{formatQuantity(selectedReport.inventorySummary.frozenQuantity)} 吨</Descriptions.Item>
            </Descriptions>

            <Divider>销售发运</Divider>
            <Descriptions column={2} bordered size="small">
              <Descriptions.Item label="订单总数">{selectedReport.salesSummary.totalOrders} 个</Descriptions.Item>
              <Descriptions.Item label="新增订单">{selectedReport.salesSummary.newOrders} 个</Descriptions.Item>
              <Descriptions.Item label="完成订单">{selectedReport.salesSummary.completedOrders} 个</Descriptions.Item>
              <Descriptions.Item label="履约率">{selectedReport.salesSummary.fulfillmentRate}%</Descriptions.Item>
              <Descriptions.Item label="今日计划发运">{selectedReport.shipmentSummary.todayPlanned} 批次</Descriptions.Item>
              <Descriptions.Item label="今日完成发运">{selectedReport.shipmentSummary.todayCompleted} 批次</Descriptions.Item>
              <Descriptions.Item label="在途">{selectedReport.shipmentSummary.inTransit} 批次</Descriptions.Item>
              <Descriptions.Item label="异常">{selectedReport.shipmentSummary.exception} 批次</Descriptions.Item>
            </Descriptions>

            <Divider>异常情况</Divider>
            <Descriptions column={2} bordered size="small">
              <Descriptions.Item label="新增异常">{selectedReport.exceptionSummary.newExceptions} 个</Descriptions.Item>
              <Descriptions.Item label="已解决">{selectedReport.exceptionSummary.resolvedExceptions} 个</Descriptions.Item>
              <Descriptions.Item label="未处理">{selectedReport.exceptionSummary.unprocessed} 个</Descriptions.Item>
              <Descriptions.Item label="一级/二级">{selectedReport.exceptionSummary.level1Count}/{selectedReport.exceptionSummary.level2Count} 个</Descriptions.Item>
            </Descriptions>

            <Divider>今日要点</Divider>
            <p>{selectedReport.highlights}</p>

            <Divider>存在问题</Divider>
            <p>{selectedReport.issues}</p>

            <Divider>建议措施</Divider>
            <p>{selectedReport.suggestions}</p>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default DailyReportList;
