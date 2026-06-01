// API响应类型
export interface ApiResponse<T> {
  code: number;
  message: string;
  data: T;
}

// 分页请求参数
export interface PaginationParams {
  page: number;
  pageSize: number;
}

// 分页响应
export interface PaginatedData<T> {
  list: T[];
  total: number;
  page: number;
  pageSize: number;
}

// 列表查询参数
export interface ListQueryParams extends PaginationParams {
  keyword?: string;
  [key: string]: unknown;
}

// 订单列表查询参数
export interface OrderListParams extends PaginationParams {
  status?: string;
  customerId?: string;
  productId?: string;
  priority?: number;
  transportMode?: string;
  keyword?: string;
}

// 库存列表查询参数
export interface InventoryListParams extends PaginationParams {
  status?: string;
  mineId?: string;
  productId?: string;
  locationId?: string;
  keyword?: string;
}

// 发运计划查询参数
export interface ShipmentListParams extends PaginationParams {
  status?: string;
  transportMode?: string;
  orderId?: string;
  keyword?: string;
}

// 异常列表查询参数
export interface ExceptionListParams extends PaginationParams {
  level?: string;
  type?: string;
  status?: string;
  responsibleOrgId?: string;
  keyword?: string;
}

// 指令列表查询参数
export interface CommandListParams extends PaginationParams {
  status?: string;
  targetOrgId?: string;
  keyword?: string;
}

// 驾驶舱概览数据
export interface DashboardOverview {
  todayProduction: {
    planned: number;
    actual: number;
    completionRate: number;
  };
  inventory: {
    total: number;
    available: number;
    locked: number;
    frozen: number;
    inTransit: number;
  };
  sales: {
    totalOrders: number;
    pendingMatch: number;
    shipping: number;
    completed: number;
    fulfillmentRate: number;
  };
  shipment: {
    todayPlanned: number;
    todayCompleted: number;
    inTransit: number;
    exception: number;
  };
  exceptions: {
    total: number;
    unprocessed: number;
    level1: number;
    level2: number;
    closedRate: number;
  };
}

// 生产统计
export interface ProductionSummary {
  mineId: string;
  mineName: string;
  planned: number;
  actual: number;
  completionRate: number;
}

// 库存结构统计
export interface InventoryStructure {
  productId: string;
  productName: string;
  quantity: number;
  percentage: number;
}

// 订单履约趋势
export interface FulfillmentTrend {
  date: string;
  totalOrders: number;
  fulfilledOrders: number;
  fulfillmentRate: number;
}

// 发运方式统计
export interface ShipmentModeStats {
  mode: string;
  count: number;
  quantity: number;
  percentage: number;
}
