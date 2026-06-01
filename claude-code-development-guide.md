# 使用 Claude Code 开发煤炭产品全流程调度系统指南

## 1. 文档用途

本文档用于指导 Claude Code 按工程化方式开发“煤炭产品全流程智能调度系统”。业务需求来源见 `coal-dispatch-system-requirements.md`。

开发目标不是一次性完成全部智能调度能力，而是先构建可运行、可演示、可扩展的一期 MVP，再逐步演进到规则调度和智能优化。

## 2. 建议补充点

当前需求文档已经覆盖业务流程和功能范围，进入开发前还建议补充以下内容：

1. 技术栈选择
2. 前后端目录结构
3. 数据库表结构
4. API 接口清单
5. 权限模型
6. 页面交互原型
7. 模拟数据标准
8. 调度状态流转规则
9. 测试用例
10. 部署方式

本文档先给出一套默认方案，Claude Code 开发时可直接采用。

## 3. 推荐技术栈

### 3.1 前端

推荐：

- React
- TypeScript
- Vite
- Ant Design 或 Arco Design
- ECharts
- React Router
- Zustand 或 Redux Toolkit
- Axios

原因：

- 调度系统页面多、表格多、筛选多，组件库能快速支撑后台管理界面。
- ECharts 适合驾驶舱、趋势图、库存结构、履约指标展示。
- TypeScript 便于维护复杂业务对象。

### 3.2 后端

推荐：

- Java Spring Boot
- Spring Security
- MyBatis Plus 或 JPA
- PostgreSQL 或 MySQL
- Redis

如果希望前后端全栈 TypeScript，也可选择：

- NestJS
- Prisma
- PostgreSQL
- Redis

### 3.3 一期开发建议

如果目标是快速出原型和演示：

- 前端：React + TypeScript + Vite + Ant Design + ECharts
- 后端：先使用 Mock API 或 Node/NestJS
- 数据库：SQLite 或 PostgreSQL

如果目标是企业级落地：

- 前端：React + TypeScript + Ant Design
- 后端：Spring Boot
- 数据库：PostgreSQL 或 MySQL
- 缓存：Redis

## 4. 系统模块划分

一期建议开发以下模块：

1. 登录与权限
2. 调度驾驶舱
3. 生产调度
4. 洗选加工
5. 库存煤质
6. 销售订单
7. 资源匹配
8. 发运调度
9. 煤炭调度地图
10. 异常预警
11. 调度指令
12. 调度报表
13. 基础数据
14. 全流程自动调度编排

二期再开发：

1. 自动资源推荐
2. 煤质匹配规则
3. 配煤方案辅助计算
4. 履约风险预警
5. 运力不足预警

三期再开发：

1. 需求预测
2. 产量预测
3. 智能配煤优化
4. 调度方案仿真
5. 异常自动重排

## 5. 推荐目录结构

### 5.1 前端目录

```text
frontend/
  src/
    app/
      router.tsx
      providers.tsx
    assets/
    components/
      charts/
      layout/
      tables/
      forms/
      status/
    features/
      dashboard/
      production/
      washing/
      inventory/
      quality/
      sales/
      matching/
      shipment/
      dispatch-map/
      exceptions/
      commands/
      reports/
      master-data/
      auth/
    services/
      api.ts
      mock.ts
    types/
      domain.ts
      api.ts
    utils/
    main.tsx
```

### 5.2 后端目录

以 Spring Boot 为例：

```text
backend/
  src/main/java/com/company/coalscheduler/
    CoalSchedulerApplication.java
    common/
      response/
      exception/
      security/
      audit/
    auth/
    dashboard/
    production/
    washing/
    inventory/
    quality/
    sales/
    matching/
    shipment/
    dispatchmap/
    exceptions/
    commands/
    reports/
    masterdata/
  src/main/resources/
    application.yml
    db/migration/
```

以 NestJS 为例：

```text
backend/
  src/
    main.ts
    app.module.ts
    common/
    auth/
    dashboard/
    production/
    washing/
    inventory/
    quality/
    sales/
    matching/
    shipment/
    dispatch-map/
    exceptions/
    commands/
    reports/
    master-data/
    prisma/
```

## 6. 核心领域模型

Claude Code 开发时应优先定义以下 TypeScript 类型或后端实体。

### 6.1 基础类型

```ts
type ID = string;

type TransportMode = "truck" | "rail" | "ship";

type OrderStatus =
  | "pending_match"
  | "matched"
  | "pending_shipment"
  | "shipping"
  | "arrived"
  | "completed"
  | "exception";

type InventoryStatus =
  | "available"
  | "locked"
  | "frozen"
  | "questioned"
  | "in_transit";

type ExceptionLevel = "level1" | "level2" | "level3" | "level4";

type CommandStatus =
  | "draft"
  | "issued"
  | "accepted"
  | "processing"
  | "completed"
  | "overdue"
  | "closed";
```

### 6.2 核心实体

```ts
interface CoalProduct {
  id: ID;
  code: string;
  name: string;
  coalType: string;
  usage: ProductUsage;           // 用途分类
  usageLabel?: string;           // 用途标签
  particleSize?: string;
  qualityStandardId?: ID;
  defaultQualityTemplateId?: ID; // 默认煤质模板
}

// 煤质模板
interface QualityTemplate {
  id: ID;
  name: string;
  usage: ProductUsage;
  productCategory: string;
  metrics: QualityMetrics;
  description?: string;
}

interface QualityMetrics {
  calorificValue?: number;
  ash?: number;
  sulfur?: number;
  totalMoisture?: number;
  volatileMatter?: number;
  particleSize?: string;
  cakingIndex?: number;
}

interface InventoryBatch {
  id: ID;
  batchNo: string;
  mineId: ID;
  productId: ID;
  locationId: ID;
  stockyardId?: ID;
  positionCode?: string;
  quantity: number;
  availableQuantity: number;
  lockedQuantity: number;
  frozenQuantity: number;
  status: InventoryStatus;
  quality: QualityMetrics;
  inboundTime: string;
}

// 产品用途分类
type ProductUsage = 'coking' | 'power' | 'chemical' | 'civil_building';

// 交付条款
type DeliveryTerm = 'mine_delivery' | 'station_delivery' | 'factory_delivery' | 'port_delivery' | 'customer_pickup';

// 运输策略
type TransportModeStrategy = 'system_recommend' | 'cost_first' | 'time_first' | 'guarantee_first';

interface SalesOrder {
  id: ID;
  orderNo: string;
  contractNo?: string;
  customerId: ID;
  customerName: string;
  productUsage: ProductUsage;       // 产品用途分类
  productId: ID;
  productName: string;
  coalType: string;
  requiredQuantity: number;
  shippedQuantity: number;
  requiredQuality: QualityMetrics;  // 质量要求（用户自由填写，不写死热值）
  deliveryLocation: string;
  deliveryDeadline: string;
  deliveryTerm: DeliveryTerm;       // 交付条款
  preferredTransportModes: TransportMode[];  // 运输偏好（可多选）
  transportModeStrategy: TransportModeStrategy;  // 运输策略
  allowSplitDelivery: boolean;      // 是否允许分批交付
  allowAlternativeProduct: boolean; // 是否允许替代产品
  allowQualityNegotiation: boolean; // 是否允许质量偏差协商
  allowBlending: boolean;           // 是否允许配煤
  finalTransportPlanId?: ID;        // 最终运输方案ID（编排生成）
  priority: number;
  status: OrderStatus;
}

interface MatchPlan {
  id: ID;
  orderId: ID;
  inventoryBatchIds: ID[];
  matchedQuantity: number;
  qualityDeviation: QualityMetrics;
  estimatedCost?: number;
  recommended: boolean;
  status: "draft" | "confirmed" | "cancelled";
}

interface ShipmentPlan {
  id: ID;
  shipmentNo: string;
  orderId: ID;
  matchPlanId?: ID;
  productId: ID;
  quantity: number;
  fromLocationId: ID;
  toLocation: string;
  transportMode: TransportMode;
  plannedDepartureTime: string;
  plannedArrivalTime: string;
  status: "planned" | "loading" | "in_transit" | "arrived" | "completed" | "exception";
}

interface ExceptionEvent {
  id: ID;
  eventNo: string;
  type: string;
  level: ExceptionLevel;
  occurredAt: string;
  location?: string;
  affectedObjectType: string;
  affectedObjectId: ID;
  affectedQuantity?: number;
  responsibleOrgId: ID;
  description: string;
  status: "new" | "assigned" | "processing" | "resolved" | "closed";
}

interface DispatchCommand {
  id: ID;
  commandNo: string;
  title: string;
  content: string;
  targetOrgId: ID;
  deadline: string;
  relatedExceptionId?: ID;
  relatedOrderId?: ID;
  status: CommandStatus;
}
```

### 6.3 调度编排类型

```ts
// 调度编排状态
type OrchestrationStatus =
  | 'draft'
  | 'pending_review'
  | 'reviewed'
  | 'executing'
  | 'completed'
  | 'cancelled'
  | 'exception';

// 编排策略
type OrchestrationStrategy =
  | 'fulfillment_first'
  | 'cost_first'
  | 'inventory_consumption_first';

// 编排节点类型
type ChainNodeType =
  | 'mine'
  | 'raw_coal_silo'
  | 'washing_plant'
  | 'product_silo'
  | 'blending_center'
  | 'stockyard'
  | 'rail_station'
  | 'port'
  | 'customer';

// 编排节点状态
type ChainNodeStatus =
  | 'pending'
  | 'executing'
  | 'completed'
  | 'exception'
  | 'skipped';

// 编排链路状态
type ChainLinkStatus =
  | 'pending'
  | 'in_transit'
  | 'arrived'
  | 'exception';

// 编排链路运输方式
type ChainLinkTransportMode =
  | 'pipeline'
  | 'conveyor'
  | 'truck'
  | 'rail'
  | 'ship'
  | 'restack';

// 调度编排计划
interface DispatchOrchestrationPlan {
  id: ID;
  planNo: string;
  orderId: ID;
  orderNo: string;
  customerId: ID;
  customerName: string;
  productId: ID;
  productName: string;
  targetQuantity: number;
  targetQuality: QualityMetrics;
  deliveryDeadline: string;
  deliveryLocation: string;
  strategy: OrchestrationStrategy;
  status: OrchestrationStatus;
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  matchType: 'direct_inventory' | 'washing_required' | 'blending_required' | 'full_process' | 'infeasible';
  nodes: DispatchChainNode[];
  links: DispatchChainLink[];
  transportPlan?: TransportPlan;           // 运输方案
  infeasibleResult?: InfeasibleOrchestrationResult;  // 不可行结果
  createdAt: string;
  createdBy: string;
  reviewedAt?: string;
  reviewedBy?: string;
  completedAt?: string;
  remark?: string;
}

// 运输段
interface TransportSegment {
  sequence: number;
  fromNodeId: ID;
  fromNodeName: string;
  toNodeId: ID;
  toNodeName: string;
  transportMode: ChainLinkTransportMode;
  quantity: number;
  plannedDepartureTime: string;
  plannedArrivalTime: string;
  status: 'pending' | 'in_transit' | 'arrived' | 'exception';
}

// 运输方案
interface TransportPlan {
  id: ID;
  orderId: ID;
  routeType: 'truck' | 'rail' | 'ship' | 'multimodal';
  segments: TransportSegment[];
  estimatedDistance?: number;
  estimatedDuration?: number;
  estimatedCost?: number;
  riskLevel: 'low' | 'medium' | 'high';
  recommended: boolean;
  reason?: string;
}

// 建议
interface Suggestion {
  type: 'quality_relax' | 'quantity_split' | 'deadline_extend' | 'alternative_product' | 'alternative_route' | 'manual_procurement';
  description: string;
  originalRequirement?: string;
  suggestedRequirement?: string;
  expectedResult?: string;
  riskLevel: 'low' | 'medium' | 'high';
}

// 不可行编排结果
interface InfeasibleOrchestrationResult {
  id: ID;
  orderId: ID;
  reason: string;
  failedStage: 'inventory_check' | 'washing_check' | 'blending_check' | 'transport_check' | 'capacity_check' | 'quality_check';
  failedMetrics: string[];
  bestAvailableQuality?: QualityMetrics;
  requiredQuality: QualityMetrics;
  quantityGap?: number;
  capacityGap?: string;
  deliveryGap?: string;
  suggestions: Suggestion[];
  createdAt: string;
}

// 需求版本
interface DemandVersion {
  id: ID;
  orderId: ID;
  versionNo: number;
  changedFields: string[];
  oldValue: Record<string, any>;
  newValue: Record<string, any>;
  changeReason?: string;
  changedBy: string;
  changedAt: string;
  negotiationStatus: 'draft' | 'pending_confirm' | 'confirmed' | 'rejected';
}

// 调度编排节点
interface DispatchChainNode {
  id: ID;
  planId: ID;
  sequence: number;
  nodeType: ChainNodeType;
  entityId: ID;
  entityName: string;
  plannedInputQuantity: number;
  plannedOutputQuantity: number;
  plannedStartTime: string;
  plannedEndTime: string;
  actualStartTime?: string;
  actualEndTime?: string;
  status: ChainNodeStatus;
  relatedPlanId?: ID;
  relatedPlanType?: 'production' | 'washing' | 'blending' | 'inventory_lock' | 'shipment';
  relatedCommandId?: ID;
  relatedExceptionId?: ID;
  remark?: string;
}

// 调度编排链路
interface DispatchChainLink {
  id: ID;
  planId: ID;
  fromNodeId: ID;
  toNodeId: ID;
  transportMode: ChainLinkTransportMode;
  plannedQuantity: number;
  plannedDepartureTime: string;
  plannedArrivalTime: string;
  actualDepartureTime?: string;
  actualArrivalTime?: string;
  status: ChainLinkStatus;
  relatedShipmentId?: ID;
  remark?: string;
}

// 编排方案对比
interface OrchestrationComparison {
  id: ID;
  orderId: ID;
  strategies: Array<{
    strategy: OrchestrationStrategy;
    estimatedCost: number;
    deliveryFulfillmentRate: number;
    qualityRisk: 'low' | 'medium' | 'high';
    inventoryConsumption: number;
    productionSupplement: number;
    washingQuantity: number;
    blendingQuantity: number;
    shipmentBatchCount: number;
    totalDistance: number;
    exceptionRiskCount: number;
    overallScore: number;
  }>;
  recommendedStrategy: OrchestrationStrategy;
  createdAt: string;
}
```

## 7. 数据库表建议

一期至少建立以下表：

### 7.1 基础数据

- `org`
- `user`
- `role`
- `user_role`
- `mine`
- `washing_plant`
- `stockyard`
- `warehouse_position`
- `customer`
- `carrier`
- `vehicle`
- `rail_station`
- `port`
- `coal_product`
- `quality_standard`

### 7.2 业务数据

- `production_plan`
- `production_actual`
- `washing_plan`
- `washing_output`
- `inventory_batch`
- `quality_report`
- `sales_contract`
- `sales_order`
- `match_plan`
- `match_plan_inventory`
- `blend_plan`
- `shipment_plan`
- `shipment_execution`
- `weighbridge_ticket`
- `arrival_confirmation`
- `dispatch_map_node`
- `dispatch_map_route`
- `dispatch_map_layer`
- `dispatch_map_event`
- `exception_event`
- `dispatch_command`
- `dispatch_command_feedback`
- `dispatch_daily_report`
- `operation_log`

## 8. API 接口清单

建议统一前缀：`/api/v1`

### 8.1 调度驾驶舱

- `GET /dashboard/overview`
- `GET /dashboard/production-summary`
- `GET /dashboard/inventory-summary`
- `GET /dashboard/sales-summary`
- `GET /dashboard/shipment-summary`
- `GET /dashboard/exception-summary`

### 8.2 生产调度

- `GET /production/plans`
- `POST /production/plans`
- `PUT /production/plans/{id}`
- `GET /production/actuals`
- `POST /production/actuals`
- `GET /production/exceptions`

### 8.3 洗选加工

- `GET /washing/plans`
- `POST /washing/plans`
- `GET /washing/outputs`
- `POST /washing/outputs`

### 8.4 库存煤质

- `GET /inventory/batches`
- `GET /inventory/batches/{id}`
- `POST /inventory/batches`
- `PUT /inventory/batches/{id}`
- `POST /inventory/batches/{id}/lock`
- `POST /inventory/batches/{id}/release`
- `GET /quality/reports`
- `POST /quality/reports`

### 8.5 销售订单

- `GET /sales/orders`
- `GET /sales/orders/{id}`
- `POST /sales/orders`
- `PUT /sales/orders/{id}`
- `POST /sales/orders/{id}/cancel`

### 8.6 资源匹配

- `POST /matching/orders/{orderId}/recommend`
- `POST /matching/plans`
- `GET /matching/plans/{id}`
- `POST /matching/plans/{id}/confirm`
- `POST /matching/plans/{id}/cancel`

### 8.7 发运调度

- `GET /shipments/plans`
- `POST /shipments/plans`
- `PUT /shipments/plans/{id}`
- `POST /shipments/plans/{id}/start-loading`
- `POST /shipments/plans/{id}/depart`
- `POST /shipments/plans/{id}/arrive`
- `POST /shipments/plans/{id}/complete`

### 8.8 煤炭调度地图

- `GET /dispatch-map/overview`
- `GET /dispatch-map/nodes`
- `GET /dispatch-map/routes`
- `GET /dispatch-map/events`
- `GET /dispatch-map/layers`
- `GET /dispatch-map/order-chain/{orderId}`
- `GET /dispatch-map/shipment-chain/{shipmentId}`
- `GET /dispatch-map/node/{nodeId}/summary`
- `GET /dispatch-map/route/{routeId}/summary`
- `GET /dispatch-map/usage/{usage}/resources`

一期接口可以全部由 Mock API 返回静态经纬度和业务摘要，后续再接入 GIS、GPS、铁路、港口和 TMS 数据。

### 8.9 异常与指令

- `GET /exceptions`
- `POST /exceptions`
- `PUT /exceptions/{id}`
- `POST /exceptions/{id}/assign`
- `POST /exceptions/{id}/resolve`
- `POST /exceptions/{id}/close`
- `GET /commands`
- `POST /commands`
- `POST /commands/{id}/issue`
- `POST /commands/{id}/feedback`
- `POST /commands/{id}/close`

### 8.10 报表

- `GET /reports/daily`
- `POST /reports/daily/generate`
- `GET /reports/performance`
- `GET /reports/inventory`
- `GET /reports/quality`
- `GET /reports/shipment`

### 8.11 调度编排

- `POST /orchestration/plans` - 创建编排计划（输入订单信息，触发自动编排）
- `GET /orchestration/plans` - 获取编排计划列表
- `GET /orchestration/plans/{id}` - 获取编排计划详情（含节点和链路）
- `POST /orchestration/plans/{id}/review` - 审核编排方案
- `POST /orchestration/plans/{id}/execute` - 执行编排方案（下发各环节指令）
- `POST /orchestration/plans/{id}/cancel` - 取消编排方案
- `POST /orchestration/plans/{id}/replan` - 重新编排（异常触发）
- `GET /orchestration/plans/{id}/chain` - 获取编排链路（节点 + 链路）
- `GET /orchestration/plans/{id}/comparison` - 获取多策略方案对比
- `POST /orchestration/orders/{orderId}/auto-orchestrate` - 一键自动编排
- `GET /orchestration/chain-nodes/{nodeId}` - 获取编排节点详情
- `PUT /orchestration/chain-nodes/{nodeId}/status` - 更新节点执行状态
- `GET /orchestration/chain-links/{linkId}` - 获取编排链路详情

### 8.12 节点资源查询

- `GET /nodes/mines/{id}/capacity` - 查询矿井产能和可产量
- `GET /nodes/washing-plants/{id}/capacity` - 查询选煤厂入洗能力和产品仓容
- `GET /nodes/blending-centers/{id}/capacity` - 查询配煤中心能力和原料库存
- `GET /nodes/stockyards/{id}/inventory` - 查询煤场库存和堆位
- `GET /nodes/rail-stations/{id}/capacity` - 查询站台装车能力和待装库存
- `GET /nodes/ports/{id}/capacity` - 查询港口装船能力和在港库存
- `GET /nodes/customers/{id}/receiving` - 查询客户接收能力和在途量

### 8.13 需求版本管理

- `POST /demandVersions` - 创建需求版本记录
- `GET /demandVersions` - 获取需求版本列表
- `GET /demandVersions?orderId={id}` - 获取订单的需求版本历史

### 8.14 煤质模板

- `GET /qualityTemplates` - 获取煤质模板列表
- `GET /qualityTemplates?usage={usage}` - 按用途筛选煤质模板
- `GET /qualityTemplates/{id}` - 获取煤质模板详情

### 8.15 运输方案

- `GET /transportPlans` - 获取运输方案列表
- `GET /transportPlans?orderId={id}` - 获取订单的运输方案
- `GET /transportPlans/{id}` - 获取运输方案详情（含多段运输）

## 9. 页面开发任务

### 9.1 首页与布局

开发内容：

- 顶部导航
- 左侧菜单
- 用户信息
- 组织切换
- 全局时间范围筛选
- 消息和异常提醒入口

### 9.2 调度驾驶舱

页面组件：

- 今日生产卡片
- 今日库存卡片
- 今日销售卡片
- 今日发运卡片
- 异常统计卡片
- 生产完成率图
- 库存结构图
- 订单履约趋势图
- 发运方式占比图
- 重点异常列表

### 9.3 生产调度页

页面组件：

- 生产计划表
- 实际产量表
- 计划完成率进度条
- 按矿井筛选
- 按煤种筛选
- 生产异常入口

### 9.4 库存煤质页

页面组件：

- 可售资源池表
- 库存批次表
- 煤质指标列
- 仓位/煤场筛选
- 库存状态标签
- 锁定/释放操作

### 9.5 煤炭调度地图页

页面组件：

- 地图容器：展示矿井、选煤厂、煤场、站台、港口、客户和运输线路。
- 顶部筛选：时间范围、组织、产品用途、产品、运输方式、订单状态、异常等级。
- 图层控制：全流程、产品用途、库存煤质、订单履约、在途运输、异常指令。
- 节点标记：按节点类型使用不同图标，按正常、预警、异常、停用展示状态。
- 线路标记：按汽运、铁运、水运、多式联运展示线路，支持显示拥堵、停运、延误。
- 右侧详情抽屉：展示节点的产量、库存、煤质、订单、发运、异常摘要。
- 订单链路面板：从订单展示资源点、锁定库存、发运路径和客户到货点。
- 在途批次列表：展示发运批次、运输方式、当前位置、预计到达、延误状态。
- 异常定位列表：点击异常后定位地图节点，并可进入调度指令。

一期实现建议：

- 使用 ECharts `geo`/`map`、AntV L7、Leaflet 或高德/百度地图组件均可；如果没有真实地图底图，先用 ECharts 自定义坐标平面图实现。
- Mock 数据使用静态经纬度，重点把业务链路和筛选交互做完整。
- 地图页面保持调度系统风格，左侧/顶部使用紧凑筛选，节点详情以抽屉或侧栏承载，避免做成装饰大屏。

### 9.6 销售订单页

页面组件：

- 订单列表
- 订单详情
- 订单状态标签
- 优先级展示
- 履约进度
- 资源匹配入口

### 9.7 资源匹配页

页面组件：

- 订单需求摘要
- 推荐库存列表
- 煤质偏差展示
- 匹配方案比较
- 确认匹配按钮
- 生成发运计划按钮

### 9.8 发运调度页

页面组件：

- 发运计划表
- 汽运/铁运/水运筛选
- 装车进度
- 在途状态
- 到货确认
- 异常标识

### 9.9 异常中心

页面组件：

- 异常列表
- 异常等级标签
- 异常类型筛选
- 责任单位筛选
- 处置状态
- 指令下发入口
- 关闭异常入口

### 9.10 调度指令中心

页面组件：

- 指令列表
- 指令详情
- 目标单位
- 截止时间
- 反馈记录
- 超时提醒

### 9.11 全流程调度编排页

页面组件：

- 订单需求输入表单：客户、产品、数量、质量要求、交期、交货地、运输方式。
- "自动生成调度方案"按钮，点击后触发编排引擎。
- 编排方案摘要卡片：方案编号、策略、风险等级、整体状态。
- 编排流程画布：以流程图形式展示从矿井到客户的完整编排链路。
  - 每个节点展示：节点类型图标、实体名称、计划数量、计划时间、状态标签。
  - 每条链路展示：运输方式、运输数量、运输时间、状态标签。
  - 节点状态用颜色区分：灰色（待执行）、蓝色（执行中）、绿色（已完成）、红色（异常）。
- 右侧详情面板：点击节点展示详细信息（关联计划、煤质指标、库存状态、异常信息）。
- 底部操作栏：审核方案、下发指令、取消方案、重新编排。
- 方案对比面板：当存在多个可选方案时，展示方案对比表格。

### 9.12 编排链路画布页

页面组件：

- 全屏画布：以可视化流程图展示编排链路。
- 节点自动布局：按矿井 → 原煤仓 → 选煤厂 → 产品仓 → 配煤中心 → 煤场 → 站台/港口 → 客户的顺序从左到右排列。
- 节点详情抽屉：点击节点打开详情，展示关联的生产计划、洗选方案、配煤方案、库存锁定、发运计划。
- 链路详情：点击链路展示运输方式、运输时间、运力资源、在途状态。
- 时间轴：展示各节点和链路的计划时间与实际时间对比。
- 异常标记：异常节点和链路用红色高亮，支持点击查看详情和创建指令。
- 地图联动：支持切换到地图视图，在地图上展示编排链路的空间分布。

### 9.13 编排方案详情页

页面组件：

- 方案概览：订单信息、客户信息、产品信息、交期、整体状态。
- 节点列表：展示编排链路的所有节点，按顺序排列，展示计划/实际时间和状态。
- 链路列表：展示编排链路的所有运输线路。
- 关联计划：展示关联的生产计划、洗选计划、配煤方案、库存锁定单、发运计划。
- 风险提示：展示交期风险、质量风险、库存风险、运力风险。
- 操作日志：展示方案的创建、审核、执行、变更记录。
- 地图入口：跳转到地图链路视图，高亮完整编排链路。

### 9.14 订单详情页增强

在现有订单详情页增加以下组件：

- "自动生成调度方案"按钮：仅在订单状态为"待匹配"时可用。
- 编排方案摘要区：展示当前订单关联的编排方案编号、状态、风险等级。
- 编排链路缩略图：以简化流程图展示编排链路的关键节点。
- "查看完整链路"按钮：跳转到编排链路画布页或地图链路视图。

## 10. 状态流转规则

### 10.1 订单状态

```text
待匹配 -> 已匹配 -> 待发运 -> 发运中 -> 已到货 -> 已完成
                           ↓
                         异常
```

### 10.2 发运状态

```text
已计划 -> 装车中 -> 在途 -> 已到货 -> 已完成
                      ↓
                    异常
```

### 10.3 异常状态

```text
新建 -> 已分派 -> 处理中 -> 已解决 -> 已关闭
```

### 10.4 调度指令状态

```text
草稿 -> 已下发 -> 已接收 -> 处理中 -> 已完成 -> 已关闭
                                  ↓
                                已超时
```

### 10.5 编排方案状态

```text
草稿 -> 待审核 -> 已审核 -> 执行中 -> 已完成
                ↓
              已取消
                ↓
              异常（触发重新编排）
```

### 10.6 编排节点状态

```text
待执行 -> 执行中 -> 已完成
    ↓
  异常（触发重排或人工处置）
    ↓
  跳过（该环节不需要执行）
```

### 10.7 编排链路状态

```text
待发运 -> 运输中 -> 已到达
    ↓
  异常（延误、中断）
```

## 11. 一期开发顺序

建议 Claude Code 按以下顺序开发，避免一开始陷入复杂算法。

### 阶段 1：工程骨架

1. 初始化前端项目
2. 初始化后端项目或 Mock API
3. 建立目录结构
4. 配置路由、布局、主题
5. 定义领域类型
6. 准备模拟数据

### 阶段 2：基础数据与列表

1. 矿井、选煤厂、煤场、客户、产品基础数据
2. 库存批次列表
3. 销售订单列表
4. 生产计划列表
5. 发运计划列表
6. 调度地图节点和线路数据

### 阶段 3：核心调度闭环

1. 订单详情
2. 订单资源匹配
3. 库存锁定
4. 发运计划生成
5. 发运状态流转
6. 到货确认
7. 订单履约完成
8. 订单链路在煤炭调度地图上展示

### 阶段 4：异常与指令

1. 异常事件创建
2. 异常分派
3. 调度指令下发
4. 指令反馈
5. 异常关闭
6. 异常统计
7. 异常点位在煤炭调度地图上定位

### 阶段 5：驾驶舱和报表

1. 调度驾驶舱
2. 煤炭调度地图总览
3. 生产统计
4. 库存统计
5. 销售履约统计
6. 发运效率统计
7. 调度日报

## 12. Claude Code 开发提示词模板

### 12.1 初始化项目

```text
请基于本文档和 coal-dispatch-system-requirements.md 初始化一个煤炭产品全流程调度系统。
前端使用 React + TypeScript + Vite + Ant Design + ECharts。
先实现前端原型和 Mock API，不接真实后端。
请建立清晰的目录结构、领域类型、模拟数据、路由和主布局。
一期优先实现调度驾驶舱、煤炭调度地图、订单、库存、资源匹配、发运、异常、指令页面。
```

### 12.1.1 开发煤炭调度地图

```text
请实现煤炭调度地图页面：
1. 在地图上展示矿井、选煤厂、煤场、站台、港口、客户节点。
2. 展示矿井到选煤厂、选煤厂到煤场/站台、站台到客户的运输线路。
3. 支持按炼焦用、动力用、化工用、建材/锅炉用筛选节点、库存、订单和线路。
4. 支持库存煤质、订单履约、在途运输、异常指令图层切换。
5. 点击节点打开详情抽屉，展示产量、库存、煤质、订单、发运、异常摘要。
6. 从订单详情进入地图时，高亮订单资源点、锁定库存、发运路径和客户到货点。
7. 从异常列表进入地图时，定位异常节点并展示关联调度指令。
先用 Mock 经纬度和 Mock API 完成完整交互。
```

### 12.2 开发核心闭环

```text
请实现订单到发运的核心调度闭环：
1. 销售订单列表和详情
2. 根据订单质量和数量要求推荐可售库存
3. 确认匹配后锁定库存
4. 根据匹配结果生成发运计划
5. 发运状态从已计划、装车中、在途、已到货、已完成流转
6. 更新订单履约进度
先用本地 Mock 数据实现完整交互。
```

### 12.3 开发异常闭环

```text
请实现异常预警和调度指令闭环：
1. 异常列表、详情、新建异常
2. 异常按等级、类型、责任单位、状态筛选
3. 从异常生成调度指令
4. 指令下发、反馈、完成、关闭
5. 驾驶舱显示未处理异常、超时指令和闭环率
```

### 12.4 开发驾驶舱

```text
请实现集团调度驾驶舱：
1. 今日生产、库存、销售、发运、异常核心指标卡片
2. 生产完成率图
3. 库存结构图
4. 订单履约趋势图
5. 发运方式占比图
6. 重点异常列表
要求页面信息密度适中，适合调度中心大屏和桌面端管理使用。
```

### 12.5 代码质量要求

```text
请在修改后运行类型检查、构建和测试。
如发现页面显示问题，请修复布局、表格宽度、状态标签和移动端适配。
不要引入与当前功能无关的大型依赖。
```

### 12.6 开发全流程调度编排

```text
请实现订单驱动的全流程自动调度编排功能：
1. 在订单详情页增加"自动生成调度方案"按钮。
2. 点击按钮后，系统自动执行编排流程：
   a. 解析订单需求（产品、质量、数量、交期、交货地）。
   b. 扫描可售库存，判断是否满足。
   c. 库存不足时，倒推原煤资源，确定矿井。
   d. 生成洗选计划（选煤厂、入洗量、预期产出）。
   e. 如需配煤，生成配煤方案（配煤源、配比、预计质量）。
   f. 锁定商品煤库存。
   g. 生成发运计划（运输方式、发运时间、到达时间）。
   h. 生成地图链路（节点、线路、状态）。
3. 编排结果以流程画布形式展示，每个节点可点击查看详情。
4. 支持方案审核、下发指令、执行跟踪。
5. 编排链路可在煤炭调度地图上展示。
6. 支持异常触发重新编排。
先用 Mock 数据和规则算法实现完整交互。
```

### 12.7 开发编排链路画布

```text
请实现编排链路画布页面：
1. 以流程图形式展示编排链路，从左到右排列节点。
2. 节点类型包括：矿井、原煤仓、选煤厂、产品仓、配煤中心、煤场、站台、港口、客户。
3. 每个节点展示：类型图标、名称、计划数量、计划时间、状态标签。
4. 节点间用带箭头的连线表示运输关系，标注运输方式和数量。
5. 节点状态用颜色区分：灰色（待执行）、蓝色（执行中）、绿色（已完成）、红色（异常）。
6. 点击节点打开详情抽屉，展示关联的生产计划、洗选方案、库存信息。
7. 支持切换到地图视图，在地图上展示编排链路。
8. 底部展示时间轴，对比计划时间和实际时间。
先用 Mock 数据实现完整交互。
```

## 13. Mock 数据建议

一期至少准备以下模拟数据：

- 5 个矿井
- 2 个选煤厂
- 4 个煤场
- 20 个库存批次
- 6 类煤炭产品
- 10 个客户
- 30 个销售订单
- 20 个发运计划
- 15 个异常事件
- 10 条调度指令
- 20 个调度地图节点
- 20 条调度地图线路
- 30 个地图事件或在途批次

模拟数据应包含正常、临期、异常、库存不足、煤质不匹配等多种场景。

### 13.1 产品用途配置

Mock 数据需要覆盖四类用途产品，不要把动力煤写死为"5500大卡动力煤、5000大卡动力煤"等固定产品。热值应作为订单质量要求自由填写。

| 用途分类 | 产品类别 | 煤质模板（推荐值，可调整） |
|---|---|---|
| 炼焦用 coking | 主焦精煤、肥精煤、瘦精煤、气精煤、1/3焦精煤、配焦煤 | 灰分<=10.8%，硫分<=0.7%，G值>=80 |
| 动力用 power | 动力煤、电煤、洗混煤、中煤、末煤、低热值混煤 | 发热量默认5000（可修改），硫分<=1.0% |
| 化工用 chemical | 气化煤、化工煤、无烟块煤、兰炭原料煤、化工末煤 | 发热量默认5500（可修改），硫分<=0.6% |
| 民用/建材/锅炉用 civil_building | 工业锅炉煤、建材用煤、民用块煤、末煤、煤泥、低热值混煤 | 发热量默认4200（可修改），硫分<=1.2% |

### 13.2 订单创建流程

新建订单时：
1. 先选择产品用途分类（productUsage）
2. 根据用途筛选产品类别
3. 选择产品后自动填充推荐煤质模板
4. 所有质量指标允许用户自由调整
5. 运输方式不再必填单选，改为运输偏好（preferredTransportModes）多选 + 运输策略（transportModeStrategy）
6. 交付条款（deliveryTerm）单独选择

### 13.3 编排场景覆盖

至少准备 5 个编排场景：

1. **库存充足**：煤场商品煤满足订单，直接发运。
2. **需要洗选**：商品煤不足，但原煤仓有原煤，需要经过选煤厂洗选。
3. **需要配煤**：单批煤质不达标，需要两个或多个批次进入配煤中心。
4. **全流程**：需要从矿井生产开始，经过原煤仓、选煤厂、产品仓、配煤中心、煤场、站台、客户。
5. **不可行后编辑需求**：客户要求过高（如热值、硫分、灰分无法同时满足），系统提示不可行原因，给出建议，用户编辑需求后重新编排成功。

调度地图 Mock 数据应覆盖：

1. 矿井、选煤厂、煤场、站台、港口、客户六类节点。
2. 汽运、铁运、水运、多式联运四类线路。
3. 炼焦用、动力用、化工用、建材/锅炉用四类用途产品的资源分布。
4. 一个订单从资源匹配、库存锁定、发运到客户到货的完整地图链路。
5. 生产异常、煤质异常、库存异常、运力异常、客户异常的地图点位。
6. 在途批次的当前位置、预计到达时间、延误状态。

建议新增以下地图类型：

```ts
export type MapNodeType =
  | 'mine'
  | 'washing_plant'
  | 'stockyard'
  | 'rail_station'
  | 'port'
  | 'customer'
  | 'blending_center'
  | 'transfer_point';

export type MapRouteMode = 'truck' | 'rail' | 'ship' | 'multimodal';

export type MapLayerType =
  | 'full_process'
  | 'product_usage'
  | 'inventory_quality'
  | 'order_fulfillment'
  | 'in_transit'
  | 'exception_command';

export interface DispatchMapNode {
  id: string;
  name: string;
  type: MapNodeType;
  longitude: number;
  latitude: number;
  supportedUsages: ProductUsage[];
  status: 'normal' | 'warning' | 'exception' | 'disabled';
  summary: {
    productionQuantity?: number;
    inventoryQuantity?: number;
    availableQuantity?: number;
    lockedQuantity?: number;
    frozenQuantity?: number;
    inTransitQuantity?: number;
    pendingOrderQuantity?: number;
    exceptionCount?: number;
  };
}

export interface DispatchMapRoute {
  id: string;
  name: string;
  fromNodeId: string;
  toNodeId: string;
  mode: MapRouteMode;
  supportedUsages: ProductUsage[];
  distanceKm: number;
  plannedQuantity: number;
  actualQuantity: number;
  inTransitBatchCount: number;
  delayedBatchCount: number;
  status: 'normal' | 'congested' | 'stopped' | 'exception';
}
```

### 13.1 用途产品 Mock 数据要求

Mock 数据需要覆盖炼焦用、动力用、化工用、建材/锅炉用四类产品，不要只用“动力煤A、动力煤B、炼焦精煤”这类简单名称。产品、库存和订单之间应通过用途分类、生产节点类型和质量标准关联。

建议产品主数据至少包含：

| 用途 | 产品样例 | 生产节点类型 | 关键质量指标 |
|---|---|---|---|
| 炼焦用 | 主焦精煤、肥精煤、瘦精煤、气精煤、配焦煤 | 洗选产品、配煤产品、商品煤 | 灰分、硫分、挥发分、G值、Y值、水分 |
| 动力用 | 5500大卡动力煤、5000大卡动力煤、洗混煤、中煤 | 洗选产品、配煤产品、商品煤 | 低位发热量、硫分、灰分、全水、挥发分 |
| 化工用 | 气化煤、无烟块煤、兰炭原料煤 | 原煤、筛分产品、商品煤 | 固定碳、灰熔点、硫分、粒度、反应性、热稳定性 |
| 建材/锅炉用 | 工业锅炉混煤、建材用煤、煤泥、末煤 | 洗选副产品、降级商品煤、配煤产品 | 发热量、硫分、灰分、水分、粒度、含矸率 |

建议新增或扩展以下 TypeScript 类型：

```ts
export type ProductUsage = 'coking' | 'power' | 'chemical' | 'building_boiler';

export type ProductionStage =
  | 'raw_coal'
  | 'washed_product'
  | 'blended_product'
  | 'commercial_coal'
  | 'shipment_batch'
  | 'in_transit'
  | 'arrived';

export type QualityStatus = 'qualified' | 'blendable_deviation' | 'pending_retest' | 'unqualified';

export interface CoalProduct {
  id: string;
  code: string;
  name: string;
  usage: ProductUsage;
  stage: ProductionStage;
  coalType: string;
  particleSize: string;
  directSaleAllowed: boolean;
  blendingAllowed: boolean;
  downgradeAllowed: boolean;
  qualityStandardId: string;
}

export interface QualityStandardItem {
  metric: string;
  unit: string;
  min?: number;
  max?: number;
  target?: number;
  tolerance?: number;
  hardConstraint: boolean;
  deviationAction: 'block' | 'retest' | 'blend' | 'downgrade' | 'customer_confirm' | 'price_adjust';
}
```

库存批次 Mock 数据必须体现：

1. 可售、锁定、冻结、质疑、在途五类状态。
2. 同一产品下存在达标、偏差可配、待复检、不达标批次。
3. 炼焦用批次覆盖 G 值不足、灰分偏高、硫分达标等场景。
4. 动力用批次覆盖热值不足但可配、保供订单临期、港口/铁路发运场景。
5. 化工用批次覆盖粒度不符、灰熔点不达标、炉型不适配场景。
6. 建材/锅炉用批次覆盖长期堆存、高水分、降级销售、短途汽运场景。

订单 Mock 数据必须体现：

1. 用途分类字段。
2. 客户工艺类型字段，例如焦炉、电厂锅炉、气化炉、水泥窑、工业锅炉。
3. 是否允许配煤、是否允许分批交付、是否允许替代产品。
4. 必须满足指标和可接受偏差指标。
5. 到货验收标准和异常处理策略。

### 13.2 调度编排 Mock 数据要求

编排模拟数据应覆盖以下场景：

1. **库存充足场景**：订单所需商品煤库存充足，直接锁定并发运（2-3 个节点）。
2. **需要洗选场景**：库存不足，需要从原煤倒推到洗选产出（4-5 个节点）。
3. **需要配煤场景**：单一煤源质量不达标，需要多批次配煤（5-6 个节点）。
4. **全流程场景**：从矿井开采、洗选、配煤、库存锁定到发运的完整链路（6-8 个节点）。
5. **异常重排场景**：执行过程中发生异常（如选煤厂故障），触发重新编排。
6. **多方案对比场景**：存在多个可选编排策略（履约优先 vs 成本优先）。

每个编排方案应包含：

- 3-8 个编排节点（从矿井或煤场到客户）。
- 2-7 条编排链路（节点间的运输线路）。
- 每个节点关联具体的业务计划（生产计划、洗选计划、配煤方案等）。
- 地图坐标（经纬度），用于在调度地图上展示链路。

建议 Mock 数据结构：

```ts
const mockOrchestrationPlans: DispatchOrchestrationPlan[] = [
  {
    id: 'orch-001',
    planNo: 'ORC-2026-001',
    orderId: 'order-001',
    orderNo: 'SO-2026-001',
    customerId: 'customer-001',
    customerName: '大唐电厂',
    productId: 'product-power-5500',
    productName: '5500大卡动力煤',
    targetQuantity: 20000,
    targetQuality: { calorificValue: 5500, sulfur: 0.8, totalMoisture: 12 },
    deliveryDeadline: '2026-06-15',
    deliveryLocation: '秦皇岛港',
    strategy: 'fulfillment_first',
    status: 'executing',
    riskLevel: 'medium',
    nodes: [
      { id: 'node-1', nodeType: 'mine', entityId: 'mine-001', entityName: '塔山煤矿', sequence: 1, ... },
      { id: 'node-2', nodeType: 'washing_plant', entityId: 'wash-001', entityName: '塔山选煤厂', sequence: 2, ... },
      { id: 'node-3', nodeType: 'stockyard', entityId: 'yard-001', entityName: '塔山煤场', sequence: 3, ... },
      { id: 'node-4', nodeType: 'port', entityId: 'port-001', entityName: '秦皇岛港', sequence: 4, ... },
      { id: 'node-5', nodeType: 'customer', entityId: 'customer-001', entityName: '大唐电厂', sequence: 5, ... },
    ],
    links: [
      { id: 'link-1', fromNodeId: 'node-1', toNodeId: 'node-2', transportMode: 'conveyor', ... },
      { id: 'link-2', fromNodeId: 'node-2', toNodeId: 'node-3', transportMode: 'conveyor', ... },
      { id: 'link-3', fromNodeId: 'node-3', toNodeId: 'node-4', transportMode: 'rail', ... },
      { id: 'link-4', fromNodeId: 'node-4', toNodeId: 'node-5', transportMode: 'ship', ... },
    ],
    ...
  },
  // 更多方案：库存直接发运、需要配煤、全流程等
];
```

## 14. 资源匹配基础算法

一期可先采用规则算法，不做复杂优化。

匹配条件：

1. 产品用途一致（productUsage 匹配或兼容）
2. 库存状态为可售
3. 可用数量大于 0
4. 煤质指标满足订单要求或偏差在允许范围内
5. 发运地点可达

### 煤质容差配置

匹配时库存煤质不需要与客户要求完全一致，允许在合理范围内偏差。容差按用途分级设置：

```ts
// 容差配置（按用途分级）
const TOLERANCE_BY_USAGE = {
  power:          { cvMin: 0.97, sMax: 1.15, ashMax: 1.15, mMax: 1.15, gMin: 0.95, aftMin: 0.95 },
  coking:         { cvMin: 0.98, sMax: 1.10, ashMax: 1.10, mMax: 1.10, gMin: 0.95, aftMin: 0.95 },
  chemical:       { cvMin: 0.95, sMax: 1.05, ashMax: 1.10, mMax: 1.10, gMin: 0.95, aftMin: 0.97 },
  civil_building: { cvMin: 0.93, sMax: 1.20, ashMax: 1.20, mMax: 1.20, gMin: 0.95, aftMin: 0.95 },
};

// 校验逻辑
// 发热量：actual >= required × cvMin（热值不能太低）
// 硫分：actual <= required × sMax（硫分不能太高）
// 灰分：actual <= required × ashMax
// 全水：actual <= required × mMax
// G值：actual >= required × gMin
// 灰熔点：actual >= required × aftMin
```

设计原则：
- **发热量**是计价基础，容差最严（3%-7%）
- **硫分**是环保红线，化工最严（5%），建材最松（20%）
- **炼焦G值**影响焦炭质量，容差5%
- **化工灰熔点**是炉型硬约束，容差3%
- **建材/锅炉用**容差最宽，重点是消纳和成本

排序规则：

1. 质量偏差小的优先
2. 可用数量充足的优先
3. 距离交货地点近的优先
4. 入库时间早的优先
5. 未长期堆存的优先

伪代码：

```text
输入：订单需求、库存批次列表
过滤：产品一致、状态可售、数量可用
计算：煤质偏差、可满足数量、运输距离、库存时间
排序：质量偏差、距离、库存时间、数量
输出：推荐匹配方案
```

### 14.1 用途产品匹配规则

资源匹配应先按用途分类和硬约束过滤，再按产品、质量、数量、位置和时间排序。

通用流程：

```text
输入：订单、产品主数据、质量标准、库存批次、运力资源
用途过滤：库存可匹配用途必须包含订单用途
状态过滤：仅使用可售库存，排除锁定、冻结、质疑、在途不可改配库存
硬约束过滤：硬约束质量指标必须满足
软约束评估：可配偏差进入配煤或客户确认候选
数量评估：单批次满足或多批次组合满足
位置评估：发运地点、运输方式、预计到达时间可行
排序：用途优先级、质量偏差、交期风险、运距成本、库存消纳策略
输出：直接匹配、配煤匹配、降级改发、生产补充、无资源五类结果
```

四类用途的差异化规则：

| 用途 | 硬约束 | 可配/可调策略 | 排序偏好 |
|---|---|---|---|
| 炼焦用 | G值、硫分、灰分、挥发分、客户专用标准 | 支持精煤多批次配煤；不达标批次进入复检、降级或改发 | 质量稳定性、客户优先级、交期、专用库存 |
| 动力用 | 硫分上限、环保限制、最低热值、交期 | 支持高低热值配煤；保供订单可抢占普通现货资源 | 保供等级、交期、车皮兑现率、运距、热值偏差 |
| 化工用 | 炉型适配、粒度、灰熔点、硫分、固定碳 | 不建议宽松替代；不达标优先冻结、复检或改发适配客户 | 炉型匹配、质量硬约束、粒度达标、客户稳定供应 |
| 建材/锅炉用 | 环保限硫、最低热值、水分上限、粒度 | 支持降级煤和低热值配煤；优先消纳长期堆存库存 | 运输半径、库存消纳、成本、水分风险、客户接收能力 |

### 14.2 四类调度流程实现建议

炼焦用流程：

```text
订单详情 -> 质量标准解析 -> 精煤/配煤批次筛选 -> 配煤方案计算
-> 预计质量校验 -> 库存锁定 -> 洗选/备煤指令 -> 发运计划
-> 装车采样 -> 到厂复检 -> 履约或质量争议
```

动力用流程：

```text
订单详情 -> 保供等级识别 -> 动力煤/洗混煤/中煤筛选
-> 热值和硫分校验 -> 高低热值配煤 -> 车皮/汽运/港口能力匹配
-> 库存锁定 -> 发运跟踪 -> 到厂热值与短吨结算异常
```

化工用流程：

```text
订单详情 -> 客户炉型识别 -> 粒度/灰熔点/固定碳硬约束筛选
-> 达标批次锁定或不达标批次冻结复检 -> 筛分/防混煤要求
-> 发运计划 -> 到厂验收 -> 异常暂停后续发运
```

建材/锅炉用流程：

```text
订单详情 -> 环保和热值要求解析 -> 中煤/煤泥/末煤/降级煤筛选
-> 水分和含矸率预警 -> 长期堆存优先推荐 -> 汽运短倒计划
-> 发运过磅 -> 客户签收 -> 水分/短吨/拒收异常处理
```

### 14.3 页面与接口落地要求

资源匹配页应展示：

1. 订单用途、客户工艺类型、质量标准和硬约束指标。
2. 推荐库存批次的生产节点、用途判定、实测质量和质量达标状态。
3. 直接匹配、配煤匹配、降级改发、生产补充、无资源的推荐结果标签。
4. 对每个推荐方案展示质量偏差、可满足数量、预计到达时间、发运路径和风险说明。
5. 对配煤方案展示来源批次、配比、预计配后质量和是否需要客户确认。

接口或 Mock API 建议增加：

```text
GET /qualityStandards
GET /coalProducts?usage=power
GET /inventoryBatches?usage=coking&qualityStatus=qualified
POST /matchingPlans
POST /blendingPlans
POST /inventoryLocks
POST /downgradeApprovals
```

一期可以只实现规则计算和 Mock 交互，但类型、字段和页面展示必须预留四类用途产品的差异化能力。

## 15. 验收标准

一期开发完成后，至少满足以下验收条件：

1. 用户可以查看集团调度驾驶舱。
2. 用户可以查看生产、库存、订单、发运、异常数据。
3. 用户可以从订单进入资源匹配页面。
4. 用户可以确认匹配方案并锁定库存。
5. 用户可以根据匹配结果生成发运计划。
6. 用户可以推进发运状态并完成到货确认。
7. 用户可以创建异常并下发调度指令。
8. 用户可以反馈指令并关闭异常。
9. 系统可以生成基础调度日报。
10. 用户可以在煤炭调度地图上查看节点、线路、库存、订单、在途和异常状态。
11. 用户可以按产品用途筛选地图，并从订单或异常定位到对应地图链路。
12. 页面具备清晰的状态标签、筛选、搜索和详情查看能力。
13. 用户可以从订单详情触发自动调度编排，系统自动生成从矿井到客户的完整编排方案。
14. 编排方案以流程画布形式展示，节点和链路状态清晰可见。
15. 编排链路可在煤炭调度地图上展示，支持从订单详情跳转到地图链路视图。
16. 编排方案支持审核、执行、异常重排和方案对比。

## 16. 测试建议

### 16.1 单元测试

重点测试：

- 订单状态流转
- 发运状态流转
- 库存锁定与释放
- 资源匹配算法
- 异常分级规则

### 16.2 集成测试

重点测试：

- 订单匹配到库存锁定
- 匹配方案到发运计划
- 发运完成到订单履约更新
- 异常到调度指令
- 指令反馈到异常关闭

### 16.3 页面测试

重点测试：

- 列表筛选
- 表格分页
- 状态标签
- 详情抽屉或详情页
- 表单校验
- 图表加载
- 地图节点、线路、图层筛选和详情抽屉
- 移动端基本适配

## 17. 风险与注意事项

1. 不要一开始就做复杂 AI 调度，先完成业务闭环。
2. 不要把 ERP、MES、TMS 的全部功能搬进调度系统。
3. 先统一编码和状态流转，否则后续数据难以贯通。
4. 资源匹配必须考虑煤质，不应只按数量匹配。
5. 库存必须区分可售、锁定、冻结和在途。
6. 调度指令必须有反馈和闭环，否则系统会退化成看板。
7. 驾驶舱指标必须能下钻到明细数据。
8. 二期再做规则引擎，三期再做智能优化。

## 18. 建议交付物

Claude Code 开发阶段建议形成以下交付物：

1. 可运行前端原型
2. Mock API 与模拟数据
3. 领域类型定义
4. 页面路由和菜单
5. 核心业务闭环代码
6. 数据库建表脚本
7. API 文档
8. 测试用例
9. 部署说明
10. 演示脚本
