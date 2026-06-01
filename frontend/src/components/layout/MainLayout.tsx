import React, { useState } from 'react';
import { Layout, Menu, theme, Avatar, Dropdown, Space } from 'antd';
import {
  DashboardOutlined,
  ShoppingCartOutlined,
  InboxOutlined,
  CarryOutOutlined,
  SendOutlined,
  AlertOutlined,
  FileTextOutlined,
  BarChartOutlined,
  SettingOutlined,
  UserOutlined,
  BellOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  FundOutlined,
  ExperimentOutlined,
  GlobalOutlined,
  RocketOutlined,
} from '@ant-design/icons';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';

const { Header, Sider, Content } = Layout;

// 菜单项配置
const menuItems = [
  {
    key: '/dashboard',
    icon: <DashboardOutlined />,
    label: '调度驾驶舱',
  },
  {
    key: '/map',
    icon: <GlobalOutlined />,
    label: '全流程地图',
  },
  {
    key: '/production',
    icon: <FundOutlined />,
    label: '生产调度',
  },
  {
    key: '/washing',
    icon: <ExperimentOutlined />,
    label: '洗选加工',
  },
  {
    key: '/inventory',
    icon: <InboxOutlined />,
    label: '库存煤质',
  },
  {
    key: '/sales',
    icon: <ShoppingCartOutlined />,
    label: '销售订单',
  },
  {
    key: '/matching',
    icon: <CarryOutOutlined />,
    label: '资源匹配',
  },
  {
    key: '/orchestration',
    icon: <RocketOutlined />,
    label: '调度编排',
  },
  {
    key: '/shipment',
    icon: <SendOutlined />,
    label: '发运调度',
  },
  {
    key: '/exceptions',
    icon: <AlertOutlined />,
    label: '异常预警',
  },
  {
    key: '/commands',
    icon: <FileTextOutlined />,
    label: '调度指令',
  },
  {
    key: '/reports',
    icon: <BarChartOutlined />,
    label: '调度报表',
  },
  {
    key: '/master-data',
    icon: <SettingOutlined />,
    label: '基础数据',
  },
];

const MainLayout: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { token: { colorBgContainer, borderRadiusLG } } = theme.useToken();

  // 用户下拉菜单
  const userMenuItems = [
    { key: 'profile', label: '个人信息' },
    { key: 'settings', label: '系统设置' },
    { type: 'divider' as const },
    { key: 'logout', label: '退出登录' },
  ];

  // 获取当前选中的菜单项
  const getSelectedKey = () => {
    const path = location.pathname;
    if (path === '/') return '/dashboard';
    const matched = menuItems.find(item => path.startsWith(item.key));
    return matched ? matched.key : '/dashboard';
  };

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider
        trigger={null}
        collapsible
        collapsed={collapsed}
        style={{
          overflow: 'auto',
          height: '100vh',
          position: 'fixed',
          left: 0,
          top: 0,
          bottom: 0,
          background: '#001529',
        }}
      >
        <div style={{
          height: 64,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'rgba(255, 255, 255, 0.1)',
          margin: '0 1px',
        }}>
          <h1 style={{
            color: '#fff',
            margin: 0,
            fontSize: collapsed ? 14 : 16,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
          }}>
            {collapsed ? '调度' : '煤炭调度系统'}
          </h1>
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[getSelectedKey()]}
          items={menuItems}
          onClick={({ key }) => navigate(key)}
        />
      </Sider>
      <Layout style={{ marginLeft: collapsed ? 80 : 200, transition: 'margin-left 0.2s' }}>
        <Header style={{
          padding: '0 24px',
          background: colorBgContainer,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          boxShadow: '0 1px 4px rgba(0,0,0,0.08)',
          position: 'sticky',
          top: 0,
          zIndex: 100,
        }}>
          <Space>
            {React.createElement(collapsed ? MenuUnfoldOutlined : MenuFoldOutlined, {
              className: 'trigger',
              onClick: () => setCollapsed(!collapsed),
              style: { fontSize: 18, cursor: 'pointer' }
            })}
          </Space>
          <Space size={24}>
            <BellOutlined style={{ fontSize: 18, cursor: 'pointer' }} />
            <Dropdown menu={{ items: userMenuItems }} placement="bottomRight">
              <Space style={{ cursor: 'pointer' }}>
                <Avatar icon={<UserOutlined />} />
                <span>调度员</span>
              </Space>
            </Dropdown>
          </Space>
        </Header>
        <Content style={{
          margin: 24,
          padding: 24,
          background: colorBgContainer,
          borderRadius: borderRadiusLG,
          minHeight: 280,
        }}>
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
};

export default MainLayout;
