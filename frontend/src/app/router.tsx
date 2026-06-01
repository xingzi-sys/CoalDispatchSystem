import { createBrowserRouter, Navigate } from 'react-router-dom';
import { Suspense, lazy } from 'react';
import { Spin } from 'antd';
import MainLayout from '../components/layout/MainLayout';

// 使用 React.lazy 实现页面级懒加载
const Dashboard = lazy(() => import('../features/dashboard/Dashboard'));
const SalesOrderList = lazy(() => import('../features/sales/SalesOrderList'));
const SalesOrderDetail = lazy(() => import('../features/sales/SalesOrderDetail'));
const ResourceMatching = lazy(() => import('../features/matching/ResourceMatching'));
const ShipmentPlanList = lazy(() => import('../features/shipment/ShipmentPlanList'));
const InventoryList = lazy(() => import('../features/inventory/InventoryList'));
const ExceptionList = lazy(() => import('../features/exceptions/ExceptionList'));
const CommandList = lazy(() => import('../features/commands/CommandList'));
const ProductionPlanList = lazy(() => import('../features/production/ProductionPlanList'));
const WashingPlanList = lazy(() => import('../features/washing/WashingPlanList'));
const DailyReportList = lazy(() => import('../features/reports/DailyReportList'));
const MasterDataList = lazy(() => import('../features/master-data/MasterDataList'));
const CoalFlowMap = lazy(() => import('../features/map/CoalFlowMap'));
const OrchestrationPlanList = lazy(() => import('../features/orchestration/OrchestrationPlanList'));
const OrchestrationPlanDetail = lazy(() => import('../features/orchestration/OrchestrationPlanDetail'));

// 通用加载组件
const PageLoader = () => (
  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 400 }}>
    <Spin size="large" />
  </div>
);

// 懒加载包装组件
const LazyComponent = ({ children }: { children: React.ReactNode }) => (
  <Suspense fallback={<PageLoader />}>{children}</Suspense>
);

const router = createBrowserRouter([
  {
    path: '/',
    element: <MainLayout />,
    children: [
      {
        index: true,
        element: <Navigate to="/dashboard" replace />,
      },
      {
        path: 'dashboard',
        element: <LazyComponent><Dashboard /></LazyComponent>,
      },
      {
        path: 'map',
        element: <LazyComponent><CoalFlowMap /></LazyComponent>,
      },
      {
        path: 'production',
        element: <LazyComponent><ProductionPlanList /></LazyComponent>,
      },
      {
        path: 'washing',
        element: <LazyComponent><WashingPlanList /></LazyComponent>,
      },
      {
        path: 'inventory',
        element: <LazyComponent><InventoryList /></LazyComponent>,
      },
      {
        path: 'sales',
        element: <LazyComponent><SalesOrderList /></LazyComponent>,
      },
      {
        path: 'sales/orders/:id',
        element: <LazyComponent><SalesOrderDetail /></LazyComponent>,
      },
      {
        path: 'matching',
        element: <LazyComponent><ResourceMatching /></LazyComponent>,
      },
      {
        path: 'matching/orders/:orderId',
        element: <LazyComponent><ResourceMatching /></LazyComponent>,
      },
      {
        path: 'shipment',
        element: <LazyComponent><ShipmentPlanList /></LazyComponent>,
      },
      {
        path: 'exceptions',
        element: <LazyComponent><ExceptionList /></LazyComponent>,
      },
      {
        path: 'commands',
        element: <LazyComponent><CommandList /></LazyComponent>,
      },
      {
        path: 'reports',
        element: <LazyComponent><DailyReportList /></LazyComponent>,
      },
      {
        path: 'master-data',
        element: <LazyComponent><MasterDataList /></LazyComponent>,
      },
      {
        path: 'orchestration',
        element: <LazyComponent><OrchestrationPlanList /></LazyComponent>,
      },
      {
        path: 'orchestration/:id',
        element: <LazyComponent><OrchestrationPlanDetail /></LazyComponent>,
      },
    ],
  },
]);

export default router;