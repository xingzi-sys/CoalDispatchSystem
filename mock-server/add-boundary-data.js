const fs = require('fs');
const db = JSON.parse(fs.readFileSync('db.json', 'utf8'));

// 1. 添加 questioned 质量异常库存
const questionedInventory = {
  id: 'inv-q001',
  batchNo: 'B20260529001',
  nodeType: 'productSilo',
  nodeId: 'silo-p-003',
  nodeName: '3号产品仓',
  mineId: 'mine-002',
  mineName: '同忻煤矿',
  productId: 'prod-coking-01',
  productName: '主焦精煤',
  coalType: '焦煤',
  materialType: 'washing_product',
  productUsage: 'coking',
  locationId: 'silo-p-003',
  locationName: '3号产品仓',
  positionCode: 'C-03',
  quantity: 2500,
  availableQuantity: 0,
  lockedQuantity: 0,
  frozenQuantity: 2500,
  questionedQuantity: 2500,
  status: 'questioned',
  quality: { calorificValue: 6800, ash: 10.2, sulfur: 0.65, totalMoisture: 10 },
  qualityIssue: '发热量检测偏差超过允许范围，需复检',
  inboundTime: '2026-05-28T08:00:00Z',
  lastTestTime: '2026-05-29T10:00:00Z',
  remark: '待复检'
};

// 2. 添加库存不足的订单 - 需要 20000，但可用只有几千
const orderInsufficientStock = {
  id: 'order-insufficient-001',
  orderNo: 'SO-2026-008',
  contractId: 'C008',
  contractNo: 'HT-2026-008',
  customerId: 'customer-008',
  customerName: '华能电力',
  productUsage: 'power',
  productId: 'prod-power-01',
  productName: '动力煤',
  coalType: 'power',
  requiredQuantity: 20000,
  shippedQuantity: 0,
  requiredQuality: { calorificValue: 5500, ash: 12, sulfur: 0.8, totalMoisture: 15 },
  deliveryLocation: '天津港',
  deliveryDeadline: '2026-06-15T00:00:00Z',
  deliveryTerm: 'port_delivery',
  preferredTransportModes: ['rail', 'ship'],
  transportModeStrategy: 'system_recommend',
  allowSplitDelivery: false,
  allowAlternativeProduct: false,
  allowQualityNegotiation: false,
  allowBlending: true,
  priority: 2,
  salespersonName: '李四',
  status: 'pending_match',
  createdAt: '2026-05-25T08:00:00Z',
  updatedAt: '2026-05-25T08:00:00Z'
};

// 3. 添加质量不满足的订单 - 要求的发热量高，现有库存低
const orderQualityMismatch = {
  id: 'order-quality-001',
  orderNo: 'SO-2026-009',
  contractId: 'C009',
  contractNo: 'HT-2026-009',
  customerId: 'customer-009',
  customerName: '宝钢集团',
  productUsage: 'coking',
  productId: 'prod-coking-01',
  productName: '主焦精煤',
  coalType: 'coking',
  requiredQuantity: 5000,
  shippedQuantity: 0,
  requiredQuality: { calorificValue: 7500, ash: 9, sulfur: 0.5, totalMoisture: 10 },
  deliveryLocation: '曹妃甸港',
  deliveryDeadline: '2026-06-20T00:00:00Z',
  deliveryTerm: 'port_delivery',
  preferredTransportModes: ['rail'],
  transportModeStrategy: 'system_recommend',
  allowSplitDelivery: true,
  allowAlternativeProduct: true,
  allowQualityNegotiation: false,
  allowBlending: false,
  priority: 1,
  salespersonName: '王五',
  status: 'pending_match',
  createdAt: '2026-05-28T08:00:00Z',
  updatedAt: '2026-05-28T08:00:00Z'
};

// 4. 添加交期不满足的订单 - 已过期
const orderExpired = {
  id: 'order-expired-001',
  orderNo: 'SO-2026-010',
  contractId: 'C010',
  contractNo: 'HT-2026-010',
  customerId: 'customer-010',
  customerName: '国电电力',
  productUsage: 'power',
  productId: 'prod-power-02',
  productName: '洗混煤',
  coalType: 'power',
  requiredQuantity: 8000,
  shippedQuantity: 2000,
  requiredQuality: { calorificValue: 5000, ash: 15, sulfur: 1.0, totalMoisture: 18 },
  deliveryLocation: '黄骅港',
  deliveryDeadline: '2026-05-20T00:00:00Z',
  deliveryTerm: 'port_delivery',
  preferredTransportModes: ['rail', 'ship'],
  transportModeStrategy: 'system_recommend',
  allowSplitDelivery: true,
  allowAlternativeProduct: true,
  allowQualityNegotiation: true,
  allowBlending: true,
  priority: 3,
  salespersonName: '赵六',
  status: 'partial_shipped',
  createdAt: '2026-05-01T08:00:00Z',
  updatedAt: '2026-05-15T08:00:00Z'
};

// 5. 添加可配煤满足的订单
const orderBlendingOk = {
  id: 'order-blending-001',
  orderNo: 'SO-2026-011',
  contractId: 'C011',
  contractNo: 'HT-2026-011',
  customerId: 'customer-011',
  customerName: '华电能源',
  productUsage: 'power',
  productId: 'prod-power-01',
  productName: '动力煤',
  coalType: 'power',
  requiredQuantity: 6000,
  shippedQuantity: 0,
  requiredQuality: { calorificValue: 5300, ash: 14, sulfur: 0.9, totalMoisture: 16 },
  deliveryLocation: '京唐港',
  deliveryDeadline: '2026-06-25T00:00:00Z',
  deliveryTerm: 'port_delivery',
  preferredTransportModes: ['rail', 'ship'],
  transportModeStrategy: 'system_recommend',
  allowSplitDelivery: false,
  allowAlternativeProduct: false,
  allowQualityNegotiation: false,
  allowBlending: true,
  priority: 2,
  salespersonName: '孙七',
  status: 'pending_match',
  createdAt: '2026-05-29T08:00:00Z',
  updatedAt: '2026-05-29T08:00:00Z'
};

// 6. 添加可洗选满足的订单
const orderWashingOk = {
  id: 'order-washing-001',
  orderNo: 'SO-2026-012',
  contractId: 'C012',
  contractNo: 'HT-2026-012',
  customerId: 'customer-012',
  customerName: '大唐电力',
  productUsage: 'coking',
  productId: 'prod-coking-02',
  productName: '肥精煤',
  coalType: 'coking',
  requiredQuantity: 4000,
  shippedQuantity: 0,
  requiredQuality: { calorificValue: 7000, ash: 9.5, sulfur: 0.55, totalMoisture: 10 },
  deliveryLocation: '日照港',
  deliveryDeadline: '2026-07-01T00:00:00Z',
  deliveryTerm: 'port_delivery',
  preferredTransportModes: ['rail'],
  transportModeStrategy: 'system_recommend',
  allowSplitDelivery: true,
  allowAlternativeProduct: false,
  allowQualityNegotiation: false,
  allowBlending: false,
  priority: 3,
  salespersonName: '周八',
  status: 'pending_match',
  createdAt: '2026-05-30T08:00:00Z',
  updatedAt: '2026-05-30T08:00:00Z'
};

// 7. 添加全流程不可满足的订单 - 高质量要求 + 大数量 + 短交期
const orderInfeasible = {
  id: 'order-infeasible-001',
  orderNo: 'SO-2026-013',
  contractId: 'C013',
  contractNo: 'HT-2026-013',
  customerId: 'customer-013',
  customerName: '中石化',
  productUsage: 'coking',
  productId: 'prod-coking-01',
  productName: '主焦精煤',
  coalType: 'coking',
  requiredQuantity: 15000,
  shippedQuantity: 0,
  requiredQuality: { calorificValue: 8000, ash: 8, sulfur: 0.4, totalMoisture: 8 },
  deliveryLocation: '连云港',
  deliveryDeadline: '2026-06-02T00:00:00Z',
  deliveryTerm: 'port_delivery',
  preferredTransportModes: ['rail', 'ship'],
  transportModeStrategy: 'system_recommend',
  allowSplitDelivery: false,
  allowAlternativeProduct: false,
  allowQualityNegotiation: false,
  allowBlending: false,
  priority: 1,
  salespersonName: '吴九',
  status: 'pending_match',
  createdAt: '2026-05-31T08:00:00Z',
  updatedAt: '2026-05-31T08:00:00Z'
};

// 8. 添加分批交付场景
const orderSplitDelivery = {
  id: 'order-split-001',
  orderNo: 'SO-2026-014',
  contractId: 'C014',
  contractNo: 'HT-2026-014',
  customerId: 'customer-004',
  customerName: '华润电力',
  productUsage: 'power',
  productId: 'prod-power-01',
  productName: '动力煤',
  coalType: 'power',
  requiredQuantity: 10000,
  shippedQuantity: 3000,
  requiredQuality: { calorificValue: 5500, ash: 12, sulfur: 0.8, totalMoisture: 15 },
  deliveryLocation: '鲅鱼圈港',
  deliveryDeadline: '2026-06-12T00:00:00Z',
  deliveryTerm: 'port_delivery',
  preferredTransportModes: ['rail', 'ship'],
  transportModeStrategy: 'system_recommend',
  allowSplitDelivery: true,
  allowAlternativeProduct: true,
  allowQualityNegotiation: false,
  allowBlending: true,
  priority: 2,
  salespersonName: '郑十',
  status: 'partial_shipped',
  createdAt: '2026-05-20T08:00:00Z',
  updatedAt: '2026-05-28T08:00:00Z'
};

// 添加到 db.json
db.inventoryBatches.push(questionedInventory);
db.salesOrders.push(orderInsufficientStock, orderQualityMismatch, orderExpired, orderBlendingOk, orderWashingOk, orderInfeasible, orderSplitDelivery);

fs.writeFileSync('db.json', JSON.stringify(db, null, 2));
console.log('Added boundary data:');
console.log('- 1 questioned inventory');
console.log('- 7 new orders (insufficient, quality mismatch, expired, blending ok, washing ok, infeasible, split delivery)');
console.log('Total salesOrders:', db.salesOrders.length);
console.log('Total inventoryBatches:', db.inventoryBatches.length);