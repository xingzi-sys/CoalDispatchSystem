import type {
  OrderStatus, InventoryStatus, ExceptionLevel, CommandStatus, ShipmentStatus,
  ChainNodeType, OrchestrationStatus, ChainNodeStatus, ChainLinkStatus, ChainLinkTransportMode,
  ProductUsage, DeliveryTerm, TransportModeStrategy, QualityMetrics,
} from '../types/domain';

// 订单状态配置
export const ORDER_STATUS_CONFIG: Record<OrderStatus, { label: string; color: string }> = {
  pending_match: { label: '待匹配', color: 'default' },
  matched: { label: '已匹配', color: 'processing' },
  pending_shipment: { label: '待发运', color: 'warning' },
  shipping: { label: '发运中', color: 'blue' },
  arrived: { label: '已到货', color: 'cyan' },
  completed: { label: '已完成', color: 'success' },
  exception: { label: '异常', color: 'error' },
};

// 库存状态配置
export const INVENTORY_STATUS_CONFIG: Record<InventoryStatus, { label: string; color: string }> = {
  available: { label: '可售', color: 'success' },
  locked: { label: '锁定', color: 'warning' },
  frozen: { label: '冻结', color: 'default' },
  questioned: { label: '质疑', color: 'error' },
  in_transit: { label: '在途', color: 'processing' },
};

// 异常等级配置
export const EXCEPTION_LEVEL_CONFIG: Record<ExceptionLevel, { label: string; color: string }> = {
  level1: { label: '一级', color: '#ff4d4f' },
  level2: { label: '二级', color: '#fa8c16' },
  level3: { label: '三级', color: '#fadb14' },
  level4: { label: '四级', color: '#d9d9d9' },
};

// 调度指令状态配置
export const COMMAND_STATUS_CONFIG: Record<CommandStatus, { label: string; color: string }> = {
  draft: { label: '草稿', color: 'default' },
  issued: { label: '已下发', color: 'processing' },
  accepted: { label: '已接收', color: 'blue' },
  processing: { label: '处理中', color: 'warning' },
  completed: { label: '已完成', color: 'success' },
  overdue: { label: '已超时', color: 'error' },
  closed: { label: '已关闭', color: 'default' },
};

// 发运计划状态配置
export const SHIPMENT_STATUS_CONFIG: Record<ShipmentStatus, { label: string; color: string }> = {
  planned: { label: '已计划', color: 'default' },
  loading: { label: '装车中', color: 'processing' },
  in_transit: { label: '在途', color: 'blue' },
  arrived: { label: '已到货', color: 'cyan' },
  completed: { label: '已完成', color: 'success' },
  exception: { label: '异常', color: 'error' },
};

// 运输方式配置
export const TRANSPORT_MODE_CONFIG: Record<string, { label: string; icon: string }> = {
  truck: { label: '汽运', icon: 'TruckOutlined' },
  rail: { label: '铁运', icon: 'CarOutlined' },
  ship: { label: '水运', icon: 'RocketOutlined' },
};

// 优先级配置
export const PRIORITY_CONFIG: Record<number, { label: string; color: string }> = {
  1: { label: '紧急', color: '#ff4d4f' },
  2: { label: '高', color: '#fa8c16' },
  3: { label: '中', color: '#1890ff' },
  4: { label: '低', color: '#52c41a' },
  5: { label: '普通', color: '#d9d9d9' },
};

// 异常类型配置
export const EXCEPTION_TYPES = [
  { value: 'production', label: '生产异常' },
  { value: 'washing', label: '洗选异常' },
  { value: 'inventory', label: '库存异常' },
  { value: 'quality', label: '煤质异常' },
  { value: 'order', label: '订单异常' },
  { value: 'transport', label: '运力异常' },
  { value: 'loading', label: '装卸异常' },
  { value: 'customer', label: '客户异常' },
  { value: 'weather', label: '天气异常' },
];

// ========== 调度编排配置 ==========

// 编排节点类型配置
export const CHAIN_NODE_TYPE_CONFIG: Record<ChainNodeType, { label: string; icon: string; color: string }> = {
  mine: { label: '矿井', icon: 'FundOutlined', color: '#52c41a' },
  raw_coal_silo: { label: '原煤仓', icon: 'InboxOutlined', color: '#8c8c8c' },
  washing_plant: { label: '选煤厂', icon: 'ExperimentOutlined', color: '#1890ff' },
  product_silo: { label: '产品仓', icon: 'DatabaseOutlined', color: '#722ed1' },
  blending_center: { label: '配煤中心', icon: 'MergeOutlined', color: '#eb2f96' },
  stockyard: { label: '煤场', icon: 'HomeOutlined', color: '#fa8c16' },
  rail_station: { label: '站台', icon: 'TruckOutlined', color: '#13c2c2' },
  port: { label: '港口', icon: 'GlobalOutlined', color: '#2f54eb' },
  customer: { label: '客户', icon: 'ShopOutlined', color: '#f5222d' },
};

// 编排状态配置
export const ORCHESTRATION_STATUS_CONFIG: Record<OrchestrationStatus, { label: string; color: string }> = {
  draft: { label: '草稿', color: 'default' },
  pending_review: { label: '待审核', color: 'warning' },
  reviewed: { label: '已审核', color: 'processing' },
  executing: { label: '执行中', color: 'blue' },
  completed: { label: '已完成', color: 'success' },
  cancelled: { label: '已取消', color: 'default' },
  exception: { label: '异常', color: 'error' },
};

// 编排节点状态配置
export const CHAIN_NODE_STATUS_CONFIG: Record<ChainNodeStatus, { label: string; color: string }> = {
  pending: { label: '待执行', color: 'default' },
  executing: { label: '执行中', color: 'processing' },
  completed: { label: '已完成', color: 'success' },
  exception: { label: '异常', color: 'error' },
  skipped: { label: '跳过', color: 'default' },
};

// 编排链路状态配置
export const CHAIN_LINK_STATUS_CONFIG: Record<ChainLinkStatus, { label: string; color: string }> = {
  pending: { label: '待发运', color: 'default' },
  in_transit: { label: '运输中', color: 'processing' },
  arrived: { label: '已到达', color: 'success' },
  exception: { label: '异常', color: 'error' },
};

// 编排链路运输方式配置
export const CHAIN_LINK_TRANSPORT_CONFIG: Record<ChainLinkTransportMode, { label: string; color: string }> = {
  pipeline: { label: '管道', color: '#8c8c8c' },
  conveyor: { label: '皮带', color: '#595959' },
  truck: { label: '汽运', color: '#1890ff' },
  rail: { label: '铁运', color: '#52c41a' },
  ship: { label: '水运', color: '#13c2c2' },
  restack: { label: '倒堆', color: '#fa8c16' },
};

// 编排匹配类型配置
export const ORCHESTRATION_MATCH_TYPE_CONFIG: Record<string, { label: string; description: string }> = {
  direct_inventory: { label: '直接库存', description: '可售库存充足，直接锁定并发运' },
  washing_required: { label: '需要洗选', description: '库存不足，需要从原煤倒推洗选产出' },
  blending_required: { label: '需要配煤', description: '单批煤质不达标，需要多批次配煤' },
  full_process: { label: '全流程', description: '从矿井开采到客户交付的完整链路' },
  infeasible: { label: '不可行', description: '当前资源无法满足客户需求' },
};

// ========== 产品用途配置 ==========
export const PRODUCT_USAGE_CONFIG: Record<ProductUsage, { label: string; color: string }> = {
  coking: { label: '炼焦用', color: '#722ed1' },
  power: { label: '动力用', color: '#1890ff' },
  chemical: { label: '化工用', color: '#eb2f96' },
  civil_building: { label: '民用/建材/锅炉用', color: '#fa8c16' },
};

// 各用途下的产品类别
export const PRODUCTS_BY_USAGE: Record<ProductUsage, Array<{ id: string; name: string; coalType: string }>> = {
  coking: [
    { id: 'prod-coking-01', name: '主焦精煤', coalType: '焦煤' },
    { id: 'prod-coking-02', name: '肥精煤', coalType: '肥煤' },
    { id: 'prod-coking-03', name: '瘦精煤', coalType: '瘦煤' },
    { id: 'prod-coking-04', name: '气精煤', coalType: '气煤' },
    { id: 'prod-coking-05', name: '1/3焦精煤', coalType: '1/3焦煤' },
    { id: 'prod-coking-06', name: '配焦煤', coalType: '配焦煤' },
  ],
  power: [
    { id: 'prod-power-01', name: '动力煤', coalType: '动力煤' },
    { id: 'prod-power-02', name: '电煤', coalType: '电煤' },
    { id: 'prod-power-03', name: '洗混煤', coalType: '洗混煤' },
    { id: 'prod-power-04', name: '中煤', coalType: '中煤' },
    { id: 'prod-power-05', name: '末煤', coalType: '末煤' },
    { id: 'prod-power-06', name: '低热值混煤', coalType: '低热值混煤' },
  ],
  chemical: [
    { id: 'prod-chem-01', name: '气化煤', coalType: '气化煤' },
    { id: 'prod-chem-02', name: '化工煤', coalType: '化工煤' },
    { id: 'prod-chem-03', name: '无烟块煤', coalType: '无烟煤' },
    { id: 'prod-chem-04', name: '兰炭原料煤', coalType: '兰炭原料煤' },
    { id: 'prod-chem-05', name: '化工末煤', coalType: '化工末煤' },
  ],
  civil_building: [
    { id: 'prod-civil-01', name: '工业锅炉煤', coalType: '工业锅炉煤' },
    { id: 'prod-civil-02', name: '建材用煤', coalType: '建材用煤' },
    { id: 'prod-civil-03', name: '民用块煤', coalType: '民用块煤' },
    { id: 'prod-civil-04', name: '末煤', coalType: '末煤' },
    { id: 'prod-civil-05', name: '煤泥', coalType: '煤泥' },
    { id: 'prod-civil-06', name: '低热值混煤', coalType: '低热值混煤' },
  ],
};

// ========== 煤质模板 ==========
export interface QualityTemplateDef {
  id: string;
  name: string;
  usage: ProductUsage;
  productCategory: string;
  metrics: QualityMetrics;
  description: string;
}

export const QUALITY_TEMPLATES: QualityTemplateDef[] = [
  // 动力用
  { id: 'qt-power-01', name: '动力煤/电煤', usage: 'power', productCategory: '动力煤', metrics: { calorificValue: 5000, sulfur: 1.0, ash: 25, totalMoisture: 15, volatileMatter: 28 }, description: '发热量默认5000，硫分<=1.0%，灰分<=25%' },
  { id: 'qt-power-02', name: '洗混煤', usage: 'power', productCategory: '洗混煤', metrics: { calorificValue: 4500, sulfur: 1.2, ash: 30, totalMoisture: 18 }, description: '发热量默认4500，硫分<=1.2%，灰分<=30%' },
  { id: 'qt-power-03', name: '中煤/低热值混煤', usage: 'power', productCategory: '中煤', metrics: { calorificValue: 3800, sulfur: 1.5, ash: 38, totalMoisture: 20 }, description: '发热量默认3800，硫分<=1.5%，灰分<=38%' },
  // 炼焦用
  { id: 'qt-coking-01', name: '主焦精煤', usage: 'coking', productCategory: '主焦精煤', metrics: { ash: 10.8, sulfur: 0.7, totalMoisture: 10, volatileMatter: 24, cakingIndex: 80 }, description: '灰分<=10.8%，硫分<=0.7%，G值>=80' },
  { id: 'qt-coking-02', name: '肥精煤', usage: 'coking', productCategory: '肥精煤', metrics: { ash: 11.0, sulfur: 0.8, totalMoisture: 10, volatileMatter: 28, cakingIndex: 85 }, description: '灰分<=11.0%，硫分<=0.8%，G值>=85' },
  { id: 'qt-coking-03', name: '瘦精煤', usage: 'coking', productCategory: '瘦精煤', metrics: { ash: 11.5, sulfur: 0.8, totalMoisture: 10, volatileMatter: 17, cakingIndex: 55 }, description: '灰分<=11.5%，硫分<=0.8%，G值>=55' },
  // 化工用
  { id: 'qt-chem-01', name: '气化煤', usage: 'chemical', productCategory: '气化煤', metrics: { calorificValue: 5500, sulfur: 0.6, ash: 12, totalMoisture: 10, particleSize: '13-50mm' }, description: '发热量默认5500，硫分<=0.6%，灰熔点>=1250℃' },
  { id: 'qt-chem-02', name: '无烟块煤', usage: 'chemical', productCategory: '无烟块煤', metrics: { sulfur: 0.8, ash: 15, totalMoisture: 8, particleSize: '25-80mm' }, description: '固定碳>=75%，硫分<=0.8%' },
  // 民用/建材
  { id: 'qt-civil-01', name: '工业锅炉煤', usage: 'civil_building', productCategory: '工业锅炉煤', metrics: { calorificValue: 4200, sulfur: 1.2, ash: 32, totalMoisture: 15 }, description: '发热量默认4200，硫分<=1.2%' },
  { id: 'qt-civil-02', name: '建材用煤', usage: 'civil_building', productCategory: '建材用煤', metrics: { calorificValue: 4000, sulfur: 1.5, ash: 35, totalMoisture: 18 }, description: '发热量默认4000，硫分<=1.5%' },
  { id: 'qt-civil-03', name: '民用块煤', usage: 'civil_building', productCategory: '民用块煤', metrics: { calorificValue: 5000, sulfur: 1.0, ash: 20, totalMoisture: 12, particleSize: '块煤' }, description: '发热量默认5000，硫分<=1.0%' },
];

// ========== 交付条款配置 ==========
export const DELIVERY_TERM_CONFIG: Record<DeliveryTerm, { label: string; description: string }> = {
  mine_delivery: { label: '矿/厂交货', description: '在矿井或选煤厂交货' },
  station_delivery: { label: '到站交货', description: '铁路到站交货' },
  factory_delivery: { label: '到厂交货', description: '送到客户工厂' },
  port_delivery: { label: '到港交货', description: '港口交货' },
  customer_pickup: { label: '客户自提', description: '客户自行提货' },
};

// ========== 运输策略配置 ==========
export const TRANSPORT_STRATEGY_CONFIG: Record<TransportModeStrategy, { label: string; description: string }> = {
  system_recommend: { label: '系统推荐', description: '由系统根据距离、成本、时间综合推荐' },
  cost_first: { label: '成本优先', description: '优先选择成本最低的运输方案' },
  time_first: { label: '时效优先', description: '优先选择速度最快的运输方案' },
  guarantee_first: { label: '保供优先', description: '优先保障供应可靠性' },
};

// ========== 煤场类型配置 ==========
export const STOCKYARD_TYPE_CONFIG: Record<string, { label: string; color: string }> = {
  mine_yard: { label: '矿区煤场', color: '#52c41a' },
  washing_yard: { label: '洗选厂煤场', color: '#1890ff' },
  blending_yard: { label: '储配煤场', color: '#eb2f96' },
  rail_yard: { label: '站台煤场', color: '#13c2c2' },
  port_yard: { label: '港口煤场', color: '#2f54eb' },
};

// ========== 产品仓类型配置 ==========
export const PRODUCT_SILO_TYPE_CONFIG: Record<string, { label: string; color: string }> = {
  concentrate: { label: '精煤', color: '#722ed1' },
  middling: { label: '中煤', color: '#fa8c16' },
  slime: { label: '煤泥', color: '#8c8c8c' },
  slack: { label: '末煤/洗混煤', color: '#13c2c2' },
  mixed: { label: '混合', color: '#1890ff' },
};

// ========== 港口类型配置 ==========
export const PORT_TYPE_CONFIG: Record<string, { label: string }> = {
  sea: { label: '海港' },
  river: { label: '内河港' },
};

// ========== 节点状态配置（通用） ==========
export const NODE_STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  normal: { label: '正常', color: 'success' },
  maintenance: { label: '维修中', color: 'warning' },
  stopped: { label: '停用', color: 'error' },
  full: { label: '满仓', color: 'warning' },
  low: { label: '低库存', color: 'warning' },
  disabled: { label: '停用', color: 'error' },
  congested: { label: '拥堵', color: 'warning' },
};

// ========== 产品类别配置 ==========
export const PRODUCT_CATEGORY_CONFIG: Record<string, { label: string; color: string }> = {
  raw_coal: { label: '原煤', color: '#8c8c8c' },
  concentrate: { label: '精煤', color: '#722ed1' },
  middling: { label: '中煤', color: '#fa8c16' },
  washed_mixed: { label: '洗混煤', color: '#13c2c2' },
  slack: { label: '末煤', color: '#595959' },
  lump: { label: '块煤', color: '#2f54eb' },
  slime: { label: '煤泥', color: '#8c8c8c' },
  blended_commercial: { label: '配煤商品煤', color: '#eb2f96' },
  purchased_coal: { label: '外购煤', color: '#1890ff' },
  downgraded_coal: { label: '降级煤', color: '#faad14' },
};

// ========== 配煤兼容规则 ==========
// 各用途可参与配煤的产品类别
export const BLENDING_COMPATIBILITY: Record<string, string[]> = {
  power: ['raw_coal', 'concentrate', 'middling', 'washed_mixed', 'slack', 'slime', 'blended_commercial', 'purchased_coal', 'downgraded_coal'],
  coking: ['concentrate', 'blended_commercial'],  // 炼焦用必须用精煤或配焦煤
  chemical: ['concentrate', 'lump', 'slack', 'purchased_coal'],  // 化工用对粒度要求严
  civil_building: ['middling', 'washed_mixed', 'slack', 'slime', 'lump', 'downgraded_coal', 'blended_commercial', 'purchased_coal'],
};

// 配煤策略配置
export const BLENDING_STRATEGY_CONFIG: Record<string, { label: string; description: string }> = {
  quality_first: { label: '质量优先', description: '优先满足煤质，成本其次' },
  cost_first: { label: '成本优先', description: '在满足质量底线前提下，选择成本低的批次' },
  inventory_consumption: { label: '库存消纳', description: '优先使用长期堆存、低周转库存' },
  delivery_first: { label: '交期优先', description: '优先选择距离近、可立即发运的库存' },
};

// ========== 煤质容差配置（按用途分级） ==========
export interface QualityToleranceConfig {
  cvMin: number;   // 热值下限倍数（≥需求×cvMin）
  sMax: number;    // 硫分上限倍数（≤需求×sMax）
  ashMax: number;  // 灰分上限倍数
  mMax: number;    // 全水上限倍数
  gMin: number;    // G值下限倍数
  aftMin: number;  // 灰熔点下限倍数
  label: string;
  description: string;
}

export const QUALITY_TOLERANCE_CONFIG: Record<ProductUsage, QualityToleranceConfig> = {
  power: {
    cvMin: 0.97, sMax: 1.15, ashMax: 1.15, mMax: 1.15, gMin: 0.95, aftMin: 0.95,
    label: '动力用', description: '热值±3%，硫分/灰分/水分+15%',
  },
  coking: {
    cvMin: 0.98, sMax: 1.10, ashMax: 1.10, mMax: 1.10, gMin: 0.95, aftMin: 0.95,
    label: '炼焦用', description: '热值±2%，硫分/灰分/水分+10%，G值±5%',
  },
  chemical: {
    cvMin: 0.95, sMax: 1.05, ashMax: 1.10, mMax: 1.10, gMin: 0.95, aftMin: 0.97,
    label: '化工用', description: '热值±5%，硫分+5%，灰熔点±3%',
  },
  civil_building: {
    cvMin: 0.93, sMax: 1.20, ashMax: 1.20, mMax: 1.20, gMin: 0.95, aftMin: 0.95,
    label: '建材/锅炉用', description: '热值±7%，硫分/灰分/水分+20%',
  },
};
