const fs = require('fs');
const data = JSON.parse(fs.readFileSync('d:/VSCodeFiles/CoalDispatchSystem/mock-server/db.json', 'utf8'));

// ========== 1. 更新 coalProducts ==========
data.coalProducts = [
  // 炼焦用
  { id: 'prod-coking-01', code: 'C001', name: '主焦精煤', coalType: '焦煤', usage: 'coking', usageLabel: '炼焦用', particleSize: '0-50mm', qualityStandardId: 'qs-coking-01' },
  { id: 'prod-coking-02', code: 'C002', name: '肥精煤', coalType: '肥煤', usage: 'coking', usageLabel: '炼焦用', particleSize: '0-50mm', qualityStandardId: 'qs-coking-02' },
  { id: 'prod-coking-03', code: 'C003', name: '瘦精煤', coalType: '瘦煤', usage: 'coking', usageLabel: '炼焦用', particleSize: '0-50mm', qualityStandardId: 'qs-coking-03' },
  { id: 'prod-coking-04', code: 'C004', name: '气精煤', coalType: '气煤', usage: 'coking', usageLabel: '炼焦用', particleSize: '0-50mm', qualityStandardId: 'qs-coking-04' },
  // 动力用
  { id: 'prod-power-01', code: 'P001', name: '动力煤', coalType: '动力煤', usage: 'power', usageLabel: '动力用', particleSize: '0-50mm', qualityStandardId: 'qs-power-01' },
  { id: 'prod-power-02', code: 'P002', name: '电煤', coalType: '电煤', usage: 'power', usageLabel: '动力用', particleSize: '0-50mm', qualityStandardId: 'qs-power-01' },
  { id: 'prod-power-03', code: 'P003', name: '洗混煤', coalType: '洗混煤', usage: 'power', usageLabel: '动力用', particleSize: '0-25mm', qualityStandardId: 'qs-power-02' },
  { id: 'prod-power-04', code: 'P004', name: '中煤', coalType: '中煤', usage: 'power', usageLabel: '动力用', particleSize: '0-13mm', qualityStandardId: 'qs-power-03' },
  // 化工用
  { id: 'prod-chem-01', code: 'H001', name: '气化煤', coalType: '气化煤', usage: 'chemical', usageLabel: '化工用', particleSize: '13-50mm', qualityStandardId: 'qs-chem-01' },
  { id: 'prod-chem-02', code: 'H002', name: '无烟块煤', coalType: '无烟煤', usage: 'chemical', usageLabel: '化工用', particleSize: '25-80mm', qualityStandardId: 'qs-chem-02' },
  // 民用/建材/锅炉用
  { id: 'prod-civil-01', code: 'M001', name: '工业锅炉煤', coalType: '混煤', usage: 'civil_building', usageLabel: '民用/建材/锅炉用', particleSize: '0-50mm', qualityStandardId: 'qs-civil-01' },
  { id: 'prod-civil-02', code: 'M002', name: '建材用煤', coalType: '混煤', usage: 'civil_building', usageLabel: '民用/建材/锅炉用', particleSize: '0-50mm', qualityStandardId: 'qs-civil-02' },
  { id: 'prod-civil-03', code: 'M003', name: '煤泥', coalType: '煤泥', usage: 'civil_building', usageLabel: '民用/建材/锅炉用', particleSize: '粉煤', qualityStandardId: 'qs-civil-01' },
];

// ========== 2. 更新 inventoryBatches ==========
data.inventoryBatches = [
  // 塔山煤场 - 动力煤（可售）
  { id: 'inv-001', batchNo: 'B20260515001', mineId: 'mine-001', mineName: '塔山煤矿', productId: 'prod-power-01', productName: '动力煤', coalType: '动力煤', locationId: 'yard-001', locationName: '塔山煤场', stockyardId: 'yard-001', stockyardName: '塔山煤场', positionCode: 'A-01', quantity: 18000, availableQuantity: 15000, lockedQuantity: 3000, frozenQuantity: 0, status: 'available', quality: { calorificValue: 5600, ash: 11, sulfur: 0.7, totalMoisture: 10.5 }, inboundTime: '2026-05-10T08:00:00Z', lastTestTime: '2026-05-14T15:00:00Z' },
  // 塔山煤场 - 动力煤（可售，不同热值）
  { id: 'inv-002', batchNo: 'B20260515002', mineId: 'mine-001', mineName: '塔山煤矿', productId: 'prod-power-01', productName: '动力煤', coalType: '动力煤', locationId: 'yard-001', locationName: '塔山煤场', stockyardId: 'yard-001', stockyardName: '塔山煤场', positionCode: 'A-02', quantity: 12000, availableQuantity: 10000, lockedQuantity: 2000, frozenQuantity: 0, status: 'available', quality: { calorificValue: 5200, ash: 14, sulfur: 0.9, totalMoisture: 12 }, inboundTime: '2026-05-12T08:00:00Z', lastTestTime: '2026-05-14T15:00:00Z' },
  // 二号煤场 - 电煤（可售）
  { id: 'inv-003', batchNo: 'B20260515003', mineId: 'mine-002', mineName: '同忻煤矿', productId: 'prod-power-02', productName: '电煤', coalType: '电煤', locationId: 'yard-002', locationName: '二号煤场', stockyardId: 'yard-002', stockyardName: '二号煤场', positionCode: 'B-01', quantity: 25000, availableQuantity: 20000, lockedQuantity: 5000, frozenQuantity: 0, status: 'available', quality: { calorificValue: 5000, ash: 16, sulfur: 1.0, totalMoisture: 14 }, inboundTime: '2026-05-11T08:00:00Z', lastTestTime: '2026-05-14T15:00:00Z' },
  // 塔山煤场 - 主焦精煤（可售）
  { id: 'inv-004', batchNo: 'B20260510001', mineId: 'mine-001', mineName: '塔山煤矿', productId: 'prod-coking-01', productName: '主焦精煤', coalType: '焦煤', locationId: 'yard-001', locationName: '塔山煤场', stockyardId: 'yard-001', stockyardName: '塔山煤场', positionCode: 'C-01', quantity: 8000, availableQuantity: 6000, lockedQuantity: 2000, frozenQuantity: 0, status: 'available', quality: { calorificValue: 6200, ash: 8.5, sulfur: 0.6, totalMoisture: 9, volatileMatter: 24, cakingIndex: 82 }, inboundTime: '2026-05-08T08:00:00Z', lastTestTime: '2026-05-14T15:00:00Z' },
  // 二号煤场 - 肥精煤（可售）
  { id: 'inv-005', batchNo: 'B20260510002', mineId: 'mine-002', mineName: '同忻煤矿', productId: 'prod-coking-02', productName: '肥精煤', coalType: '肥煤', locationId: 'yard-002', locationName: '二号煤场', stockyardId: 'yard-002', stockyardName: '二号煤场', positionCode: 'D-01', quantity: 5000, availableQuantity: 4000, lockedQuantity: 1000, frozenQuantity: 0, status: 'available', quality: { calorificValue: 5800, ash: 10, sulfur: 0.75, totalMoisture: 9.5, volatileMatter: 28, cakingIndex: 88 }, inboundTime: '2026-05-09T08:00:00Z', lastTestTime: '2026-05-14T15:00:00Z' },
  // 塔山煤场 - 洗混煤（可售）
  { id: 'inv-006', batchNo: 'B20260515004', mineId: 'mine-001', mineName: '塔山煤矿', productId: 'prod-power-03', productName: '洗混煤', coalType: '洗混煤', locationId: 'yard-001', locationName: '塔山煤场', stockyardId: 'yard-001', stockyardName: '塔山煤场', positionCode: 'E-01', quantity: 15000, availableQuantity: 12000, lockedQuantity: 3000, frozenQuantity: 0, status: 'available', quality: { calorificValue: 4500, ash: 22, sulfur: 1.1, totalMoisture: 16 }, inboundTime: '2026-05-13T08:00:00Z', lastTestTime: '2026-05-14T15:00:00Z' },
  // 三号煤场 - 中煤（可售）
  { id: 'inv-007', batchNo: 'B20260515005', mineId: 'mine-003', mineName: '三号矿井', productId: 'prod-power-04', productName: '中煤', coalType: '中煤', locationId: 'yard-003', locationName: '三号煤场', stockyardId: 'yard-003', stockyardName: '三号煤场', positionCode: 'F-01', quantity: 10000, availableQuantity: 8000, lockedQuantity: 2000, frozenQuantity: 0, status: 'available', quality: { calorificValue: 3800, ash: 30, sulfur: 1.4, totalMoisture: 18 }, inboundTime: '2026-05-14T08:00:00Z', lastTestTime: '2026-05-14T15:00:00Z' },
  // 塔山煤场 - 气化煤（可售）
  { id: 'inv-008', batchNo: 'B20260512001', mineId: 'mine-001', mineName: '塔山煤矿', productId: 'prod-chem-01', productName: '气化煤', coalType: '气化煤', locationId: 'yard-001', locationName: '塔山煤场', stockyardId: 'yard-001', stockyardName: '塔山煤场', positionCode: 'G-01', quantity: 6000, availableQuantity: 5000, lockedQuantity: 1000, frozenQuantity: 0, status: 'available', quality: { calorificValue: 5800, ash: 10, sulfur: 0.5, totalMoisture: 9, particleSize: '13-50mm' }, inboundTime: '2026-05-12T08:00:00Z', lastTestTime: '2026-05-14T15:00:00Z' },
  // 原煤仓 - 塔山原煤（待入洗）
  { id: 'inv-009', batchNo: 'B20260515006', mineId: 'mine-001', mineName: '塔山煤矿', productId: 'raw-coal-01', productName: '焦煤原煤', coalType: '焦煤', locationId: 'silo-rc-001', locationName: '塔山煤矿原煤仓', positionCode: 'RC-01', quantity: 30000, availableQuantity: 25000, lockedQuantity: 5000, frozenQuantity: 0, status: 'available', quality: { calorificValue: 4200, ash: 28, sulfur: 0.9, totalMoisture: 10 }, inboundTime: '2026-05-14T08:00:00Z', lastTestTime: '2026-05-14T15:00:00Z' },
  // 原煤仓 - 同忻原煤（待入洗）
  { id: 'inv-010', batchNo: 'B20260515007', mineId: 'mine-002', mineName: '同忻煤矿', productId: 'raw-coal-02', productName: '动力煤原煤', coalType: '动力煤', locationId: 'silo-rc-002', locationName: '同忻煤矿原煤仓', positionCode: 'RC-02', quantity: 20000, availableQuantity: 18000, lockedQuantity: 2000, frozenQuantity: 0, status: 'available', quality: { calorificValue: 4000, ash: 30, sulfur: 1.0, totalMoisture: 11 }, inboundTime: '2026-05-14T08:00:00Z', lastTestTime: '2026-05-14T15:00:00Z' },
  // 产品仓 - 精煤（洗选产品）
  { id: 'inv-011', batchNo: 'B20260514001', mineId: 'mine-001', mineName: '塔山煤矿', productId: 'prod-coking-01', productName: '主焦精煤', coalType: '焦煤', locationId: 'silo-p-001', locationName: '塔山选煤厂产品仓', positionCode: 'SP-01', quantity: 4000, availableQuantity: 3500, lockedQuantity: 500, frozenQuantity: 0, status: 'available', quality: { calorificValue: 6100, ash: 9, sulfur: 0.65, totalMoisture: 9.5, volatileMatter: 23, cakingIndex: 80 }, inboundTime: '2026-05-14T12:00:00Z', lastTestTime: '2026-05-14T15:00:00Z' },
  // 塔山煤场 - 工业锅炉煤（可售）
  { id: 'inv-012', batchNo: 'B20260515008', mineId: 'mine-001', mineName: '塔山煤矿', productId: 'prod-civil-01', productName: '工业锅炉煤', coalType: '混煤', locationId: 'yard-001', locationName: '塔山煤场', stockyardId: 'yard-001', stockyardName: '塔山煤场', positionCode: 'H-01', quantity: 20000, availableQuantity: 16000, lockedQuantity: 4000, frozenQuantity: 0, status: 'available', quality: { calorificValue: 4300, ash: 25, sulfur: 1.1, totalMoisture: 14 }, inboundTime: '2026-05-13T08:00:00Z', lastTestTime: '2026-05-14T15:00:00Z' },
  // 锁定状态批次
  { id: 'inv-013', batchNo: 'B20260512002', mineId: 'mine-001', mineName: '塔山煤矿', productId: 'prod-power-01', productName: '动力煤', coalType: '动力煤', locationId: 'yard-001', locationName: '塔山煤场', stockyardId: 'yard-001', stockyardName: '塔山煤场', positionCode: 'A-03', quantity: 5000, availableQuantity: 0, lockedQuantity: 5000, frozenQuantity: 0, status: 'locked', quality: { calorificValue: 5400, ash: 13, sulfur: 0.8, totalMoisture: 11 }, inboundTime: '2026-05-12T08:00:00Z', lastTestTime: '2026-05-14T15:00:00Z' },
  // 冻结状态批次
  { id: 'inv-014', batchNo: 'B20260510003', mineId: 'mine-002', mineName: '同忻煤矿', productId: 'prod-power-02', productName: '电煤', coalType: '电煤', locationId: 'yard-002', locationName: '二号煤场', stockyardId: 'yard-002', stockyardName: '二号煤场', positionCode: 'B-02', quantity: 3000, availableQuantity: 0, lockedQuantity: 0, frozenQuantity: 3000, status: 'frozen', quality: { calorificValue: 4800, ash: 18, sulfur: 1.2, totalMoisture: 15 }, inboundTime: '2026-05-10T08:00:00Z', lastTestTime: '2026-05-14T15:00:00Z' },
  // 秦皇岛港库存
  { id: 'inv-015', batchNo: 'B20260513001', mineId: 'mine-001', mineName: '塔山煤矿', productId: 'prod-power-01', productName: '动力煤', coalType: '动力煤', locationId: 'yard-004', locationName: '秦皇岛港堆场', stockyardId: 'yard-004', stockyardName: '秦皇岛港堆场', positionCode: 'Q-01', quantity: 30000, availableQuantity: 25000, lockedQuantity: 5000, frozenQuantity: 0, status: 'available', quality: { calorificValue: 5500, ash: 12, sulfur: 0.75, totalMoisture: 11 }, inboundTime: '2026-05-13T08:00:00Z', lastTestTime: '2026-05-14T15:00:00Z' },
];

// ========== 3. 更新 salesOrders ==========
data.salesOrders = [
  // 场景1：库存充足 - 动力煤直发
  { id: 'order-001', orderNo: 'SO-2026-001', contractNo: 'HT-2026-001', customerId: 'customer-001', customerName: '大唐电厂', productUsage: 'power', productId: 'prod-power-01', productName: '动力煤', coalType: '动力煤', requiredQuantity: 15000, shippedQuantity: 0, requiredQuality: { calorificValue: 5500, sulfur: 0.8, totalMoisture: 12 }, deliveryLocation: '秦皇岛港', deliveryDeadline: '2026-06-10T00:00:00Z', deliveryTerm: 'port_delivery', preferredTransportModes: ['rail', 'ship'], transportModeStrategy: 'system_recommend', allowSplitDelivery: true, allowAlternativeProduct: false, allowQualityNegotiation: false, allowBlending: true, priority: 2, status: 'pending_match', salespersonName: '张三', remark: '长协客户保供订单', createdAt: '2026-05-30T08:00:00Z', updatedAt: '2026-05-30T08:00:00Z' },
  // 场景2：需要洗选
  { id: 'order-002', orderNo: 'SO-2026-002', contractNo: 'HT-2026-002', customerId: 'customer-002', customerName: '华能电厂', productUsage: 'power', productId: 'prod-power-01', productName: '动力煤', coalType: '动力煤', requiredQuantity: 10000, shippedQuantity: 0, requiredQuality: { calorificValue: 5500, sulfur: 0.9, totalMoisture: 12 }, deliveryLocation: '唐山港', deliveryDeadline: '2026-06-12T00:00:00Z', deliveryTerm: 'port_delivery', preferredTransportModes: ['rail'], transportModeStrategy: 'time_first', allowSplitDelivery: true, allowAlternativeProduct: true, allowQualityNegotiation: false, allowBlending: true, priority: 3, status: 'pending_match', salespersonName: '李四', remark: '', createdAt: '2026-05-30T08:00:00Z', updatedAt: '2026-05-30T08:00:00Z' },
  // 场景3：需要配煤
  { id: 'order-003', orderNo: 'SO-2026-003', contractNo: 'HT-2026-003', customerId: 'customer-003', customerName: '河钢集团', productUsage: 'coking', productId: 'prod-coking-01', productName: '主焦精煤', coalType: '焦煤', requiredQuantity: 8000, shippedQuantity: 0, requiredQuality: { calorificValue: 5800, ash: 10, sulfur: 0.6, totalMoisture: 8, cakingIndex: 80 }, deliveryLocation: '唐山站', deliveryDeadline: '2026-06-08T00:00:00Z', deliveryTerm: 'station_delivery', preferredTransportModes: ['rail'], transportModeStrategy: 'guarantee_first', allowSplitDelivery: false, allowAlternativeProduct: false, allowQualityNegotiation: false, allowBlending: true, priority: 2, status: 'pending_match', salespersonName: '王五', remark: '焦化厂专用配煤', createdAt: '2026-05-30T08:00:00Z', updatedAt: '2026-05-30T08:00:00Z' },
  // 场景4：全流程
  { id: 'order-004', orderNo: 'SO-2026-004', contractNo: 'HT-2026-004', customerId: 'customer-004', customerName: '宝钢集团', productUsage: 'coking', productId: 'prod-coking-01', productName: '主焦精煤', coalType: '焦煤', requiredQuantity: 5000, shippedQuantity: 0, requiredQuality: { calorificValue: 6000, ash: 9, sulfur: 0.5, totalMoisture: 8, cakingIndex: 82 }, deliveryLocation: '上海港', deliveryDeadline: '2026-06-15T00:00:00Z', deliveryTerm: 'port_delivery', preferredTransportModes: ['rail', 'ship'], transportModeStrategy: 'cost_first', allowSplitDelivery: true, allowAlternativeProduct: false, allowQualityNegotiation: false, allowBlending: true, priority: 1, status: 'pending_match', salespersonName: '赵六', remark: '重点客户', createdAt: '2026-05-30T08:00:00Z', updatedAt: '2026-05-30T08:00:00Z' },
  // 场景5：不可行 - 化工用煤要求过高
  { id: 'order-005', orderNo: 'SO-2026-005', contractNo: '', customerId: 'customer-005', customerName: '中煤能源化工', productUsage: 'chemical', productId: 'prod-chem-01', productName: '气化煤', coalType: '气化煤', requiredQuantity: 12000, shippedQuantity: 0, requiredQuality: { calorificValue: 6500, ash: 8, sulfur: 0.4, totalMoisture: 8, particleSize: '13-50mm' }, deliveryLocation: '榆林化工厂', deliveryDeadline: '2026-06-05T00:00:00Z', deliveryTerm: 'factory_delivery', preferredTransportModes: ['truck'], transportModeStrategy: 'time_first', allowSplitDelivery: false, allowAlternativeProduct: false, allowQualityNegotiation: true, allowBlending: false, priority: 1, status: 'pending_match', salespersonName: '张三', remark: '化工炉型要求严格', createdAt: '2026-05-30T08:00:00Z', updatedAt: '2026-05-30T08:00:00Z' },
  // 已发运订单
  { id: 'order-006', orderNo: 'SO-2026-006', contractNo: 'HT-2026-005', customerId: 'customer-001', customerName: '大唐电厂', productUsage: 'power', productId: 'prod-power-02', productName: '电煤', coalType: '电煤', requiredQuantity: 20000, shippedQuantity: 12000, requiredQuality: { calorificValue: 5000, sulfur: 1.0, totalMoisture: 14 }, deliveryLocation: '秦皇岛港', deliveryDeadline: '2026-06-20T00:00:00Z', deliveryTerm: 'port_delivery', preferredTransportModes: ['rail', 'ship'], transportModeStrategy: 'system_recommend', allowSplitDelivery: true, allowAlternativeProduct: true, allowQualityNegotiation: false, allowBlending: true, priority: 3, status: 'shipping', salespersonName: '李四', remark: '', createdAt: '2026-05-25T08:00:00Z', updatedAt: '2026-05-30T08:00:00Z' },
  // 已完成订单
  { id: 'order-007', orderNo: 'SO-2026-007', contractNo: 'HT-2026-006', customerId: 'customer-003', customerName: '河钢集团', productUsage: 'coking', productId: 'prod-coking-02', productName: '肥精煤', coalType: '肥煤', requiredQuantity: 6000, shippedQuantity: 6000, requiredQuality: { calorificValue: 5600, ash: 11, sulfur: 0.8, totalMoisture: 10, cakingIndex: 85 }, deliveryLocation: '唐山站', deliveryDeadline: '2026-05-28T00:00:00Z', deliveryTerm: 'station_delivery', preferredTransportModes: ['rail'], transportModeStrategy: 'guarantee_first', allowSplitDelivery: false, allowAlternativeProduct: false, allowQualityNegotiation: false, allowBlending: true, priority: 2, status: 'completed', salespersonName: '王五', remark: '', createdAt: '2026-05-15T08:00:00Z', updatedAt: '2026-05-28T08:00:00Z' },
  // 建材用煤订单
  { id: 'order-008', orderNo: 'SO-2026-008', contractNo: '', customerId: 'customer-006', customerName: '海螺水泥', productUsage: 'civil_building', productId: 'prod-civil-01', productName: '工业锅炉煤', coalType: '混煤', requiredQuantity: 15000, shippedQuantity: 0, requiredQuality: { calorificValue: 4200, sulfur: 1.2, ash: 32, totalMoisture: 15 }, deliveryLocation: '芜湖港', deliveryDeadline: '2026-06-18T00:00:00Z', deliveryTerm: 'port_delivery', preferredTransportModes: ['rail', 'ship'], transportModeStrategy: 'cost_first', allowSplitDelivery: true, allowAlternativeProduct: true, allowQualityNegotiation: true, allowBlending: true, priority: 4, status: 'pending_match', salespersonName: '赵六', remark: '', createdAt: '2026-05-30T08:00:00Z', updatedAt: '2026-05-30T08:00:00Z' },
];

// ========== 4. 新增 qualityTemplates ==========
data.qualityTemplates = [
  // 动力用
  { id: 'qt-power-01', name: '动力煤/电煤', usage: 'power', productCategory: '动力煤', metrics: { calorificValue: 5000, sulfur: 1.0, ash: 25, totalMoisture: 15, volatileMatter: 28 }, description: '发热量默认5000，硫分<=1.0%，灰分<=25%' },
  { id: 'qt-power-02', name: '洗混煤', usage: 'power', productCategory: '洗混煤', metrics: { calorificValue: 4500, sulfur: 1.2, ash: 30, totalMoisture: 18 }, description: '发热量默认4500，硫分<=1.2%，灰分<=30%' },
  { id: 'qt-power-03', name: '中煤/低热值混煤', usage: 'power', productCategory: '中煤', metrics: { calorificValue: 3800, sulfur: 1.5, ash: 38, totalMoisture: 20 }, description: '发热量默认3800，硫分<=1.5%，灰分<=38%' },
  // 炼焦用
  { id: 'qt-coking-01', name: '主焦精煤', usage: 'coking', productCategory: '主焦精煤', metrics: { ash: 10.8, sulfur: 0.7, totalMoisture: 10, volatileMatter: 24, cakingIndex: 80 }, description: '灰分<=10.8%，硫分<=0.7%，G值>=80' },
  { id: 'qt-coking-02', name: '肥精煤', usage: 'coking', productCategory: '肥精煤', metrics: { ash: 11.0, sulfur: 0.8, totalMoisture: 10, volatileMatter: 28, cakingIndex: 85 }, description: '灰分<=11.0%，硫分<=0.8%，G值>=85' },
  { id: 'qt-coking-03', name: '瘦精煤', usage: 'coking', productCategory: '瘦精煤', metrics: { ash: 11.5, sulfur: 0.8, totalMoisture: 10, volatileMatter: 17, cakingIndex: 55 }, description: '灰分<=11.5%，硫分<=0.8%，G值>=55' },
  // 化工用
  { id: 'qt-chem-01', name: '气化煤', usage: 'chemical', productCategory: '气化煤', metrics: { calorificValue: 5500, sulfur: 0.6, ash: 12, totalMoisture: 10, particleSize: '13-50mm' }, description: '发热量默认5500，硫分<=0.6%' },
  { id: 'qt-chem-02', name: '无烟块煤', usage: 'chemical', productCategory: '无烟块煤', metrics: { sulfur: 0.8, ash: 15, totalMoisture: 8, particleSize: '25-80mm' }, description: '固定碳>=75%，硫分<=0.8%' },
  // 民用/建材
  { id: 'qt-civil-01', name: '工业锅炉煤', usage: 'civil_building', productCategory: '工业锅炉煤', metrics: { calorificValue: 4200, sulfur: 1.2, ash: 32, totalMoisture: 15 }, description: '发热量默认4200，硫分<=1.2%' },
  { id: 'qt-civil-02', name: '建材用煤', usage: 'civil_building', productCategory: '建材用煤', metrics: { calorificValue: 4000, sulfur: 1.5, ash: 35, totalMoisture: 18 }, description: '发热量默认4000，硫分<=1.5%' },
  { id: 'qt-civil-03', name: '民用块煤', usage: 'civil_building', productCategory: '民用块煤', metrics: { calorificValue: 5000, sulfur: 1.0, ash: 20, totalMoisture: 12, particleSize: '块煤' }, description: '发热量默认5000，硫分<=1.0%' },
];

// ========== 5. 更新 customers（增加坐标） ==========
data.customers = [
  { id: 'customer-001', code: 'C001', name: '大唐电厂', contactPerson: '王经理', contactPhone: '13800001111', coordinate: { longitude: 116.4, latitude: 39.9 }, address: '北京市朝阳区', creditLevel: 'A', customerType: 'long_term' },
  { id: 'customer-002', code: 'C002', name: '华能电厂', contactPerson: '李经理', contactPhone: '13800002222', coordinate: { longitude: 117.2, latitude: 39.1 }, address: '天津市滨海新区', creditLevel: 'A', customerType: 'long_term' },
  { id: 'customer-003', code: 'C003', name: '河钢集团', contactPerson: '张总', contactPhone: '13800003333', coordinate: { longitude: 114.5, latitude: 38.0 }, address: '河北省石家庄市', creditLevel: 'A', customerType: 'long_term' },
  { id: 'customer-004', code: 'C004', name: '宝钢集团', contactPerson: '刘总', contactPhone: '13800004444', coordinate: { longitude: 121.5, latitude: 31.2 }, address: '上海市宝山区', creditLevel: 'A', customerType: 'long_term' },
  { id: 'customer-005', code: 'C005', name: '中煤能源化工', contactPerson: '赵工', contactPhone: '13800005555', coordinate: { longitude: 109.7, latitude: 38.3 }, address: '陕西省榆林市', creditLevel: 'B', customerType: 'long_term' },
  { id: 'customer-006', code: 'C006', name: '海螺水泥', contactPerson: '孙经理', contactPhone: '13800006666', coordinate: { longitude: 118.8, latitude: 31.6 }, address: '安徽省芜湖市', creditLevel: 'B', customerType: 'spot' },
  { id: 'customer-007', code: 'C007', name: '华润电力', contactPerson: '周经理', contactPhone: '13800007777', coordinate: { longitude: 113.3, latitude: 23.1 }, address: '广东省广州市', creditLevel: 'A', customerType: 'long_term' },
  { id: 'customer-008', code: 'C008', name: '国电电力', contactPerson: '吴经理', contactPhone: '13800008888', coordinate: { longitude: 116.4, latitude: 39.9 }, address: '北京市西城区', creditLevel: 'A', customerType: 'guaranteed' },
  { id: 'customer-009', code: 'C009', name: '太钢不锈', contactPerson: '郑总', contactPhone: '13800009999', coordinate: { longitude: 112.6, latitude: 37.9 }, address: '山西省太原市', creditLevel: 'B', customerType: 'long_term' },
  { id: 'customer-010', code: 'C010', name: '建龙集团', contactPerson: '冯总', contactPhone: '13800010000', coordinate: { longitude: 126.6, latitude: 45.8 }, address: '黑龙江省哈尔滨市', creditLevel: 'B', customerType: 'spot' },
];

// ========== 6. 更新 matchPlans ==========
data.matchPlans = [];

// ========== 7. 更新 shipmentPlans ==========
data.shipmentPlans = [
  { id: 'sp-001', shipmentNo: 'SP-2026-001', orderId: 'order-006', orderNo: 'SO-2026-006', customerId: 'customer-001', customerName: '大唐电厂', productId: 'prod-power-02', productName: '电煤', quantity: 12000, fromLocationId: 'yard-001', fromLocationName: '塔山煤场', toLocation: '秦皇岛港', transportMode: 'rail', plannedDepartureTime: '2026-05-28T08:00:00Z', plannedArrivalTime: '2026-05-30T08:00:00Z', vehicleNo: 'C70-001', carrierName: '中铁物流', status: 'in_transit', createdAt: '2026-05-27T08:00:00Z', updatedAt: '2026-05-28T08:00:00Z' },
];

// ========== 8. 更新 orchestrationPlans（清空旧数据） ==========
data.orchestrationPlans = [];

// 保存
fs.writeFileSync('d:/VSCodeFiles/CoalDispatchSystem/mock-server/db.json', JSON.stringify(data, null, 2));
console.log('Done!');
console.log('coalProducts:', data.coalProducts.length);
console.log('inventoryBatches:', data.inventoryBatches.length);
console.log('salesOrders:', data.salesOrders.length);
console.log('qualityTemplates:', data.qualityTemplates.length);
console.log('customers:', data.customers.length);
console.log('matchPlans:', data.matchPlans.length);
console.log('shipmentPlans:', data.shipmentPlans.length);
console.log('orchestrationPlans:', data.orchestrationPlans.length);
