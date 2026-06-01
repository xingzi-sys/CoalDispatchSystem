// 基础ID类型
export type ID = string;

// 运输方式：汽运、铁运、水运、多式联运
export type TransportMode = 'truck' | 'rail' | 'ship' | 'multimodal';

// 产品用途分类
export type ProductUsage = 'coking' | 'power' | 'chemical' | 'civil_building';

// 交付条款
export type DeliveryTerm = 'mine_delivery' | 'station_delivery' | 'factory_delivery' | 'port_delivery' | 'customer_pickup';

// 运输策略
export type TransportModeStrategy = 'system_recommend' | 'cost_first' | 'time_first' | 'guarantee_first';

// 需求版本协商状态
export type NegotiationStatus = 'draft' | 'pending_confirm' | 'confirmed' | 'rejected';

// 编排失败阶段
export type FailedStage = 'inventory_check' | 'washing_check' | 'blending_check' | 'transport_check' | 'capacity_check' | 'quality_check';

// 建议类型
export type SuggestionType = 'quality_relax' | 'quantity_split' | 'deadline_extend' | 'alternative_product' | 'alternative_route' | 'manual_procurement';

// 订单状态：待匹配 -> 已匹配 -> 待发运 -> 发运中 -> 已到货 -> 已完成
export type OrderStatus =
  | 'pending_match'
  | 'matched'
  | 'pending_shipment'
  | 'shipping'
  | 'arrived'
  | 'completed'
  | 'exception';

// 库存状态：可售、锁定、冻结、质疑、在途
export type InventoryStatus = 'available' | 'locked' | 'frozen' | 'questioned' | 'in_transit';

// 异常等级：一级（集团重大）到四级（一般提醒）
export type ExceptionLevel = 'level1' | 'level2' | 'level3' | 'level4';

// 调度指令状态
export type CommandStatus =
  | 'draft'
  | 'issued'
  | 'accepted'
  | 'processing'
  | 'completed'
  | 'overdue'
  | 'closed';

// 发运计划状态
export type ShipmentStatus =
  | 'planned'
  | 'loading'
  | 'in_transit'
  | 'arrived'
  | 'completed'
  | 'exception';

// 匹配方案状态
export type MatchPlanStatus = 'draft' | 'confirmed' | 'cancelled';

// 异常事件状态
export type ExceptionStatus = 'new' | 'assigned' | 'processing' | 'resolved' | 'closed';

// 煤质指标
export interface QualityMetrics {
  calorificValue?: number;    // 发热量 (kcal/kg)
  ash?: number;               // 灰分 (%)
  sulfur?: number;            // 硫分 (%)
  totalMoisture?: number;     // 全水 (%)
  volatileMatter?: number;    // 挥发分 (%)
  particleSize?: string;      // 粒度
  cakingIndex?: number;       // 粘结指数 (G值)
  ashFusionTemperature?: number; // 灰熔点 (℃)
  fixedCarbon?: number;       // 固定碳 (%)
  reactivity?: number;        // 反应性
  thermalStability?: number;  // 热稳定性
}

// 地理坐标
export interface GeoCoordinate {
  longitude: number;  // 经度
  latitude: number;   // 纬度
}

// 节点类型（地图用）
export type NodeType = 'mine' | 'washing_plant' | 'stockyard' | 'customer' | 'port';

// 编排节点类型：矿井、原煤仓、选煤厂、产品仓、配煤中心、煤场、站台、港口、客户
export type ChainNodeType =
  | 'mine'
  | 'raw_coal_silo'
  | 'washing_plant'
  | 'product_silo'
  | 'blending_center'
  | 'stockyard'
  | 'rail_station'
  | 'port'
  | 'customer';

// 编排状态
export type OrchestrationStatus =
  | 'draft'
  | 'pending_review'
  | 'reviewed'
  | 'executing'
  | 'completed'
  | 'cancelled'
  | 'exception';

// 编排策略
export type OrchestrationStrategy =
  | 'fulfillment_first'
  | 'cost_first'
  | 'inventory_consumption_first';

// 编排节点状态
export type ChainNodeStatus = 'pending' | 'executing' | 'completed' | 'exception' | 'skipped';

// 编排链路状态
export type ChainLinkStatus = 'pending' | 'in_transit' | 'arrived' | 'exception';

// 编排链路运输方式
export type ChainLinkTransportMode = 'pipeline' | 'conveyor' | 'truck' | 'rail' | 'ship' | 'restack';

// 地图节点
export interface MapNode {
  id: ID;
  name: string;
  type: NodeType;
  coordinate: GeoCoordinate;
  data: Record<string, unknown>;
}

// 运输路线
export interface TransportRoute {
  id: ID;
  fromId: ID;
  fromType: NodeType;
  fromName: string;
  fromCoord: GeoCoordinate;
  toId: ID;
  toType: NodeType;
  toName: string;
  toCoord: GeoCoordinate;
  transportMode: TransportMode;
  activeShipments: number;
  totalQuantity: number;
}

// 流向数据
export interface FlowData {
  routeId: ID;
  fromCoord: GeoCoordinate;
  toCoord: GeoCoordinate;
  quantity: number;
  status: 'normal' | 'urgent' | 'exception';
}

// 组织
export interface Organization {
  id: ID;
  name: string;
  type: 'group' | 'region' | 'mine' | 'washing_plant' | 'sales' | 'logistics';
  parentId?: ID;
}

// 矿井
export interface Mine {
  id: ID;
  code: string;
  name: string;
  companyName: string;        // 所属子公司
  region: string;             // 区域
  location: string;
  coordinate?: GeoCoordinate;
  coalTypes: string[];        // 可产煤种
  dailyCapacity: number;      // 日产能力（吨）
  currentOutput?: number;     // 今日产量
  status: 'normal' | 'maintenance' | 'stopped';
  linkedRawCoalSiloIds?: ID[];
  linkedWashingPlantIds?: ID[];
  remark?: string;
}

// 原煤仓
export interface RawCoalSilo {
  id: ID;
  code: string;
  name: string;
  companyName: string;
  mineId: ID;
  mineName: string;
  location: string;
  coordinate?: GeoCoordinate;
  capacity: number;           // 仓容（吨）
  currentStock: number;       // 当前库存
  availableQuantity: number;  // 可用量
  lockedQuantity: number;     // 锁定量
  coalType: string;
  quality?: QualityMetrics;
  linkedWashingPlantIds?: ID[];
  status: 'normal' | 'full' | 'low' | 'disabled';
  remark?: string;
}

// 选煤厂/洗煤厂
export interface WashingPlant {
  id: ID;
  code: string;
  name: string;
  companyName: string;
  location: string;
  coordinate?: GeoCoordinate;
  dailyInputCapacity: number;     // 日入洗能力（吨）
  currentInputQuantity?: number;  // 今日已入洗量
  supportedCoalTypes: string[];   // 支持入洗煤种
  processType: string;            // 工艺类型：重介/跳汰/浮选/复合
  concentrateYieldRate: number;   // 精煤产率
  middlingYieldRate: number;      // 中煤产率
  slimeYieldRate: number;         // 煤泥产率
  gangueYieldRate: number;        // 矸石产率
  linkedRawCoalSiloIds?: ID[];
  linkedProductSiloIds?: ID[];
  status: 'normal' | 'maintenance' | 'stopped';
  remark?: string;
}

// 产品仓
export interface ProductSilo {
  id: ID;
  code: string;
  name: string;
  companyName: string;
  washingPlantId: ID;
  washingPlantName: string;
  location: string;
  coordinate?: GeoCoordinate;
  productType: 'concentrate' | 'middling' | 'slime' | 'slack' | 'mixed';
  capacity: number;
  currentStock: number;
  availableQuantity: number;
  lockedQuantity: number;
  frozenQuantity: number;
  questionedQuantity: number;
  quality?: QualityMetrics;
  linkedBlendingCenterIds?: ID[];
  linkedStockyardIds?: ID[];
  status: 'normal' | 'full' | 'low' | 'disabled';
  remark?: string;
}

// 配煤中心
export interface BlendingCenter {
  id: ID;
  code: string;
  name: string;
  companyName: string;
  location: string;
  coordinate?: GeoCoordinate;
  dailyBlendingCapacity: number;      // 日配煤能力（吨）
  currentBlendingQuantity?: number;   // 今日已配煤量
  supportedUsages: ProductUsage[];
  inputSourceTypes: string[];         // 可用原料类型
  blendingAccuracy?: number;          // 配比精度
  linkedProductSiloIds?: ID[];
  linkedStockyardIds?: ID[];
  status: 'normal' | 'maintenance' | 'stopped';
  remark?: string;
}

// 煤场/仓位（扩展）
export interface Stockyard {
  id: ID;
  code: string;
  name: string;
  companyName: string;
  locationId: ID;
  locationName: string;
  stockyardType: 'mine_yard' | 'washing_yard' | 'blending_yard' | 'rail_yard' | 'port_yard';
  capacity: number;
  currentStock: number;
  availableQuantity: number;
  lockedQuantity: number;
  frozenQuantity: number;
  questionedQuantity: number;
  supportedUsages?: ProductUsage[];
  coordinate?: GeoCoordinate;
  linkedProductSiloIds?: ID[];
  linkedBlendingCenterIds?: ID[];
  linkedRailStationIds?: ID[];
  linkedPortIds?: ID[];
  status: 'normal' | 'full' | 'low' | 'disabled';
  remark?: string;
}

// 站台
export interface RailStation {
  id: ID;
  code: string;
  name: string;
  companyName: string;
  location: string;
  coordinate?: GeoCoordinate;
  dailyLoadingCapacity: number;       // 日装车能力（吨）
  trackCount?: number;                // 股道数
  loadingSystem?: string;             // 装车系统
  linkedStockyardIds?: ID[];
  linkedPortIds?: ID[];
  railwayDestinationStations?: string[];
  currentCarPlan?: number;            // 今日车皮计划
  currentLoadedQuantity?: number;     // 今日已装量
  status: 'normal' | 'congested' | 'stopped';
  remark?: string;
}

// 港口
export interface Port {
  id: ID;
  code: string;
  name: string;
  companyName: string;
  location: string;
  coordinate?: GeoCoordinate;
  portType: 'sea' | 'river';
  dailyLoadingCapacity: number;       // 日装船能力（吨）
  yardCapacity: number;               // 港口堆场容量
  currentStock: number;
  berthCount?: number;                // 泊位数
  linkedRailStationIds?: ID[];
  linkedStockyardIds?: ID[];
  shippingDestinations?: string[];
  currentShipPlan?: string;
  status: 'normal' | 'congested' | 'stopped';
  remark?: string;
}

// 客户（扩展）
export interface Customer {
  id: ID;
  code: string;
  name: string;
  companyName?: string;
  contactPerson?: string;
  contactPhone?: string;
  coordinate?: GeoCoordinate;
  address?: string;
  creditLevel: 'A' | 'B' | 'C' | 'D';
  customerType: 'long_term' | 'spot' | 'guaranteed';
  receivingCapacity?: number;         // 日接收能力
  hasRailwaySiding?: boolean;
  nearestRailStation?: string;
  nearestPort?: string;
}

// 运输线路
export interface TransportRoute2 {
  id: ID;
  code: string;
  name: string;
  fromNodeType: ChainNodeType;
  fromNodeId: ID;
  fromNodeName: string;
  toNodeType: ChainNodeType;
  toNodeId: ID;
  toNodeName: string;
  transportMode: ChainLinkTransportMode;
  distanceKm?: number;
  estimatedDurationHours?: number;
  estimatedCostPerTon?: number;
  dailyCapacity?: number;
  status: 'normal' | 'congested' | 'stopped';
  supportedProductUsages?: ProductUsage[];
  remark?: string;
}

// 煤炭产品
export interface CoalProduct {
  id: ID;
  code: string;
  name: string;
  coalType: string;           // 煤种：焦煤、肥煤、气煤、瘦煤、无烟煤等
  usage: ProductUsage;        // 用途分类
  usageLabel?: string;        // 用途标签
  particleSize?: string;      // 粒度规格
  qualityStandardId?: ID;
  defaultQualityTemplateId?: ID;  // 默认煤质模板
}

// 煤质模板
export interface QualityTemplate {
  id: ID;
  name: string;
  usage: ProductUsage;
  productCategory: string;    // 产品类别名称
  metrics: QualityMetrics;
  description?: string;
}

// 质量标准
export interface QualityStandard {
  id: ID;
  name: string;
  productId: ID;
  metrics: QualityMetrics;
}

// 库存批次（增强版）
export interface InventoryBatch {
  id: ID;
  batchNo: string;
  // 节点信息
  nodeType: ChainNodeType;
  nodeId: ID;
  nodeName: string;
  storageUnitType?: string;   // 原煤仓、产品仓、煤场、站台堆位、港口堆场
  storageUnitId?: ID;
  // 产品信息
  productId: ID;
  productName: string;
  coalType: string;
  materialType: 'raw_coal' | 'concentrate' | 'middling' | 'washed_mixed' | 'slack' | 'lump' | 'slime' | 'gangue' | 'blended_commercial' | 'purchased_coal' | 'downgraded_coal';
  productUsage: ProductUsage;
  // 来源矿井（兼容旧数据）
  mineId: ID;
  mineName: string;
  // 位置（兼容旧数据）
  locationId: ID;
  locationName: string;
  stockyardId?: ID;
  stockyardName?: string;
  positionCode?: string;
  // 数量
  quantity: number;
  availableQuantity: number;
  lockedQuantity: number;
  frozenQuantity: number;
  inTransitQuantity?: number;
  questionedQuantity?: number;
  // 状态
  status: InventoryStatus;
  // 煤质
  quality: QualityMetrics;
  // 溯源
  sourceNodeId?: ID;
  sourceNodeName?: string;
  sourceBatchIds?: ID[];
  upstreamProcessId?: ID;
  // 时间
  inboundTime: string;
  lastTestTime?: string;
  storageDays?: number;
  createdAt?: string;
  updatedAt?: string;
  // 兼容字段
  blendable?: boolean;
  customerDedicated?: boolean;
  allowedBlendUsages?: ProductUsage[];
  remark?: string;
}

// 销售合同
export interface SalesContract {
  id: ID;
  contractNo: string;
  customerId: ID;
  customerName: string;
  productId: ID;
  productName: string;
  totalQuantity: number;      // 合同总量
  executedQuantity: number;   // 已执行量
  unitPrice?: number;
  startDate: string;
  endDate: string;
  status: 'active' | 'completed' | 'terminated';
}

// 销售订单
export interface SalesOrder {
  id: ID;
  orderNo: string;
  contractNo?: string;
  contractId?: ID;
  customerId: ID;
  customerName: string;
  productUsage: ProductUsage; // 产品用途分类
  productId: ID;
  productName: string;
  coalType: string;
  requiredQuantity: number;   // 需求数量
  shippedQuantity: number;    // 已发数量
  requiredQuality: QualityMetrics;  // 质量要求
  deliveryLocation: string;   // 交货地点
  deliveryDeadline: string;   // 交货期限
  deliveryTerm: DeliveryTerm; // 交付条款
  preferredTransportModes: TransportMode[];  // 运输偏好（可多选）
  transportModeStrategy: TransportModeStrategy; // 运输策略
  allowSplitDelivery: boolean;     // 是否允许分批交付
  allowAlternativeProduct: boolean; // 是否允许替代产品
  allowQualityNegotiation: boolean; // 是否允许质量偏差协商
  allowBlending: boolean;          // 是否允许配煤
  finalTransportPlanId?: ID;       // 最终运输方案ID
  priority: number;           // 优先级 1-5，1最高
  status: OrderStatus;
  salespersonId?: ID;
  salespersonName?: string;
  remark?: string;
  createdAt: string;
  updatedAt: string;
}

// 资源匹配方案
export interface MatchPlan {
  id: ID;
  orderId: ID;
  orderNo: string;
  customerId: ID;
  customerName: string;
  productId: ID;
  productName: string;
  inventoryBatchIds: ID[];    // 匹配的库存批次ID列表
  inventoryBatches?: InventoryBatch[];  // 关联的库存批次详情
  matchedQuantity: number;    // 匹配数量
  qualityDeviation: QualityMetrics;  // 煤质偏差
  estimatedCost?: number;     // 预估成本
  recommended: boolean;       // 是否推荐方案
  status: MatchPlanStatus;
  createdAt: string;
  confirmedAt?: string;
}

// 发运计划
export interface ShipmentPlan {
  id: ID;
  shipmentNo: string;
  orderId: ID;
  orderNo: string;
  customerId: ID;
  customerName: string;
  matchPlanId?: ID;
  productId: ID;
  productName: string;
  quantity: number;
  fromLocationId: ID;
  fromLocationName: string;
  toLocation: string;
  transportMode: TransportMode;
  plannedDepartureTime: string;
  plannedArrivalTime: string;
  actualDepartureTime?: string;
  actualArrivalTime?: string;
  vehicleNo?: string;         // 车牌号/车皮号/船名
  carrierName?: string;       // 承运商
  status: ShipmentStatus;
  exceptionId?: ID;           // 关联异常ID
  remark?: string;
  createdAt: string;
  updatedAt: string;
}

// 异常事件
export interface ExceptionEvent {
  id: ID;
  eventNo: string;
  type: string;               // 异常类型：生产异常、库存异常、煤质异常、运力异常等
  level: ExceptionLevel;
  occurredAt: string;
  location?: string;
  affectedObjectType: string; // 影响对象类型：订单、发运、库存等
  affectedObjectId: ID;
  affectedObjectNo?: string;  // 影响对象编号
  affectedQuantity?: number;
  responsibleOrgId: ID;
  responsibleOrgName: string;
  description: string;
  status: ExceptionStatus;
  resolvedAt?: string;
  resolution?: string;
  createdAt: string;
  updatedAt: string;
}

// 调度指令
export interface DispatchCommand {
  id: ID;
  commandNo: string;
  title: string;
  content: string;
  targetOrgId: ID;
  targetOrgName: string;
  issuedByOrgId: ID;
  issuedByOrgName: string;
  deadline: string;
  relatedExceptionId?: ID;
  relatedOrderId?: ID;
  relatedShipmentId?: ID;
  status: CommandStatus;
  createdAt: string;
  issuedAt?: string;
  completedAt?: string;
  closedAt?: string;
}

// 指令反馈
export interface CommandFeedback {
  id: ID;
  commandId: ID;
  content: string;
  progress?: number;          // 进度百分比
  attachments?: string[];
  createdAt: string;
  createdBy: string;
  createdByName: string;
}

// 操作日志
export interface OperationLog {
  id: ID;
  objectType: string;         // 操作对象类型
  objectId: ID;               // 操作对象ID
  objectNo?: string;          // 操作对象编号
  action: string;             // 操作动作
  description: string;
  operatorId: ID;
  operatorName: string;
  createdAt: string;
}

// 生产计划类型
export type PlanPeriod = 'daily' | 'weekly' | 'monthly';

// 生产计划
export interface ProductionPlan {
  id: ID;
  planNo: string;
  mineId: ID;
  mineName: string;
  period: PlanPeriod;
  planDate: string;           // 计划日期
  productId: ID;
  productName: string;
  coalType: string;
  plannedQuantity: number;    // 计划产量（吨）
  actualQuantity?: number;    // 实际产量
  completionRate?: number;    // 完成率
  status: 'draft' | 'approved' | 'executing' | 'completed';
  remark?: string;
  createdAt: string;
  updatedAt: string;
}

// 实际产量记录
export interface ProductionActual {
  id: ID;
  recordNo: string;
  mineId: ID;
  mineName: string;
  recordDate: string;
  shift: 'morning' | 'afternoon' | 'night';  // 班次
  productId: ID;
  productName: string;
  coalType: string;
  actualQuantity: number;     // 实际产量（吨）
  quality: QualityMetrics;
  status: 'reported' | 'verified' | 'rejected';
  reportedBy: string;
  createdAt: string;
}

// 洗选计划
export interface WashingPlan {
  id: ID;
  planNo: string;
  plantId: ID;
  plantName: string;
  planDate: string;
  sourceMineId: ID;
  sourceMineName: string;
  inputCoalType: string;
  plannedInputQuantity: number;   // 计划入洗量（吨）
  actualInputQuantity?: number;   // 实际入洗量
  expectedOutputRate?: number;    // 预期产出率
  actualOutputRate?: number;      // 实际产出率
  status: 'draft' | 'approved' | 'executing' | 'completed';
  remark?: string;
  createdAt: string;
  updatedAt: string;
}

// 洗选产出记录
export interface WashingOutput {
  id: ID;
  recordNo: string;
  planId?: ID;
  plantId: ID;
  plantName: string;
  recordDate: string;
  productType: 'concentrate' | 'middling' | 'slack' | 'slime' | 'gangue';  // 精煤、中煤、末煤、煤泥、矸石
  productId: ID;
  productName: string;
  outputQuantity: number;     // 产出量（吨）
  outputRate: number;         // 产出率（%）
  quality: QualityMetrics;
  status: 'reported' | 'verified';
  createdAt: string;
}

// 调度日报
export interface DispatchDailyReport {
  id: ID;
  reportNo: string;
  reportDate: string;
  productionSummary: {
    totalPlanned: number;
    totalActual: number;
    completionRate: number;
    mineDetails: Array<{
      mineId: ID;
      mineName: string;
      planned: number;
      actual: number;
      completionRate: number;
    }>;
  };
  inventorySummary: {
    totalQuantity: number;
    availableQuantity: number;
    lockedQuantity: number;
    frozenQuantity: number;
  };
  salesSummary: {
    totalOrders: number;
    newOrders: number;
    completedOrders: number;
    fulfillmentRate: number;
  };
  shipmentSummary: {
    todayPlanned: number;
    todayCompleted: number;
    inTransit: number;
    exception: number;
  };
  exceptionSummary: {
    newExceptions: number;
    resolvedExceptions: number;
    unprocessed: number;
    level1Count: number;
    level2Count: number;
  };
  highlights: string;         // 今日要点
  issues: string;             // 存在问题
  suggestions: string;        // 建议措施
  generatedBy: string;
  generatedAt: string;
  status: 'draft' | 'published';
}

// ========== 调度编排 ==========

// 物料项
export interface MaterialItem {
  name: string;           // 物料名称
  quantity: number;       // 数量（吨）
  quality?: QualityMetrics; // 质量指标
  batchNo?: string;       // 批次号
}

// 调度编排节点
export interface DispatchChainNode {
  id: ID;
  planId: ID;
  sequence: number;
  nodeType: ChainNodeType;
  entityId: ID;
  entityName: string;
  // 输入物
  inputMaterials: MaterialItem[];
  // 输出物
  outputMaterials: MaterialItem[];
  plannedInputQuantity: number;
  plannedOutputQuantity: number;
  inputQuality?: QualityMetrics;    // 输入质量
  outputQuality?: QualityMetrics;   // 输出质量
  yieldRate?: number;               // 产率（%）
  lossQuantity?: number;            // 损耗量（吨）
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
  // 地图坐标
  coordinate?: GeoCoordinate;
}

// 调度编排链路
export interface DispatchChainLink {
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

// 调度编排计划
export interface DispatchOrchestrationPlan {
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
  transportPlan?: TransportPlan;
  infeasibleResult?: InfeasibleOrchestrationResult;
  createdAt: string;
  createdBy: string;
  reviewedAt?: string;
  reviewedBy?: string;
  completedAt?: string;
  remark?: string;
}

// ========== 运输方案 ==========

export interface TransportSegment {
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

export interface TransportPlan {
  id: ID;
  orderId: ID;
  routeType: 'truck' | 'rail' | 'ship' | 'multimodal';
  segments: TransportSegment[];
  estimatedDistance?: number;     // 预估距离(km)
  estimatedDuration?: number;     // 预估时长(h)
  estimatedCost?: number;         // 预估成本(元)
  riskLevel: 'low' | 'medium' | 'high';
  recommended: boolean;
  reason?: string;
}

// ========== 需求版本 ==========

export interface DemandVersion {
  id: ID;
  orderId: ID;
  versionNo: number;
  changedFields: string[];
  oldValue: Record<string, unknown>;
  newValue: Record<string, unknown>;
  changeReason?: string;
  changedBy: string;
  changedAt: string;
  negotiationStatus: NegotiationStatus;
}

// ========== 不可行编排结果 ==========

export interface Suggestion {
  type: SuggestionType;
  description: string;
  originalRequirement?: string;
  suggestedRequirement?: string;
  expectedResult?: string;
  riskLevel: 'low' | 'medium' | 'high';
}

export interface QualityComparisonDetail {
  metric: string;           // 指标名称
  required: string;         // 要求值
  actual: string;           // 实际值
  diff: string;             // 差异值
  passed: boolean;          // 是否达标
}

export interface InfeasibleOrchestrationResult {
  id: ID;
  orderId: ID;
  reason: string;
  failedStage: FailedStage;
  failedMetrics: string[];         // 不满足的指标名称列表
  bestAvailableQuality?: QualityMetrics;
  requiredQuality: QualityMetrics;
  qualityDetails?: QualityComparisonDetail[];  // 详细质量对比
  quantityGap?: number;            // 数量缺口
  capacityGap?: string;            // 产能缺口描述
  deliveryGap?: string;            // 交期缺口描述
  suggestions: Suggestion[];
  createdAt: string;
}

// ========== 多源资源组合与配煤 ==========

// 产品类别
export type ProductCategory =
  | 'raw_coal'
  | 'concentrate'
  | 'middling'
  | 'washed_mixed'
  | 'slack'
  | 'lump'
  | 'slime'
  | 'blended_commercial'
  | 'purchased_coal'
  | 'downgraded_coal';

// 资源来源
export interface ResourceSource {
  batchId: ID;
  batchNo: string;
  nodeType: ChainNodeType;
  nodeId: ID;
  nodeName: string;
  productUsage: ProductUsage;
  productCategory: ProductCategory;
  productName: string;
  quantity: number;
  quality: QualityMetrics;
  distanceToBlendingCenter?: number;
  availableTime?: string;
  blendable: boolean;
  customerDedicated: boolean;
  storageDays?: number;
}

// 配煤来源
export interface BlendingSource {
  batchId: ID;
  batchNo: string;
  nodeId: ID;
  nodeName: string;
  productName: string;
  productCategory: ProductCategory;
  quantity: number;
  ratio: number;            // 配比（%）
  quality: QualityMetrics;
}

// 配煤方案
export interface BlendingPlan {
  id: ID;
  orderId: ID;
  strategy: 'quality_first' | 'cost_first' | 'inventory_consumption' | 'delivery_first';
  targetQuantity: number;
  targetQuality: QualityMetrics;
  sources: BlendingSource[];
  outputQuantity: number;
  outputQuality: QualityMetrics;
  meetsRequirement: boolean;
  failedMetrics: string[];
  estimatedCost?: number;
  estimatedTransportDistance?: number;
  recommended: boolean;
  riskLevel: 'low' | 'medium' | 'high';
  reason?: string;
  createdAt: string;
}

// 多源匹配计划
export interface MultiSourceMatchPlan {
  id: ID;
  orderId: ID;
  matchType: 'direct_inventory' | 'multi_source' | 'blending' | 'washing' | 'full_process' | 'infeasible';
  sourceBatches: ResourceSource[];
  sourceNodes: Array<{ nodeId: ID; nodeType: ChainNodeType; nodeName: string; contribution: number }>;
  totalQuantity: number;
  weightedQuality: QualityMetrics;
  meetsRequirement: boolean;
  failedMetrics: string[];
  blendingRequired: boolean;
  blendingPlans?: BlendingPlan[];
  recommendedBlendingPlanId?: ID;
  shipmentBatchCount: number;
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  recommended: boolean;
  infeasibleResult?: InfeasibleOrchestrationResult;
  createdAt: string;
}

// 扩展库存批次字段（已合并到 InventoryBatch）
export type InventoryBatchExtension = Partial<InventoryBatch>;

// 物料流转记录
export interface InventoryTransaction {
  id: ID;
  transactionNo: string;
  transactionType: 'produce' | 'store' | 'wash_input' | 'wash_output' | 'blend_input' | 'blend_output' | 'lock' | 'release' | 'ship' | 'arrive' | 'adjust' | 'quality_hold' | 'quality_release' | 'consume';
  fromNodeType?: ChainNodeType;
  fromNodeId?: ID;
  fromNodeName?: string;
  toNodeType?: ChainNodeType;
  toNodeId?: ID;
  toNodeName?: string;
  inputBatchIds?: ID[];
  outputBatchIds?: ID[];
  productName: string;
  quantity: number;
  qualityBefore?: QualityMetrics;
  qualityAfter?: QualityMetrics;
  relatedOrderId?: ID;
  relatedPlanId?: ID;
  createdAt: string;
  operator?: string;
  remark?: string;
}

// 节点加工关系
export interface ProcessRoute {
  id: ID;
  routeNo: string;
  fromNodeType: ChainNodeType;
  fromNodeId: ID;
  fromNodeName: string;
  toNodeType: ChainNodeType;
  toNodeId: ID;
  toNodeName: string;
  processType: 'mining' | 'storage' | 'washing' | 'blending' | 'yard_transfer' | 'rail_shipment' | 'water_shipment' | 'road_shipment' | 'customer_delivery' | 'conveyor';
  inputMaterialTypes: string[];
  outputMaterialTypes: string[];
  capacityLimit?: number;
  routeDistance?: number;
  transportMode?: ChainLinkTransportMode;
  leadTimeHours?: number;
  lossRate?: number;
  enabled: boolean;
  remark?: string;
}
