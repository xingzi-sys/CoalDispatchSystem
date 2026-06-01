/**
 * 调度编排引擎 v4
 * 决策树：商品煤直发 → 洗选产品直发/配煤 → 原煤洗选 → 矿井生产补充 → 不可行
 * 支持：不可行检测、运输方案生成、需求版本
 */

import type {
  SalesOrder, InventoryBatch, Mine, WashingPlant, Stockyard, Customer,
  QualityMetrics, MaterialItem, DispatchOrchestrationPlan, DispatchChainNode, DispatchChainLink,
  GeoCoordinate, InfeasibleOrchestrationResult, Suggestion, TransportPlan, TransportSegment,
  ChainLinkTransportMode, QualityComparisonDetail,
} from '../types/domain';
import apiClient from './api';

// ========== 坐标 ==========
const COORDS: Record<string, GeoCoordinate> = {
  'mine-001': { longitude: 112.5, latitude: 37.8 }, 'mine-002': { longitude: 113.1, latitude: 37.6 }, 'mine-003': { longitude: 111.9, latitude: 37.5 },
  'wash-001': { longitude: 112.3, latitude: 37.7 }, 'wash-002': { longitude: 112.8, latitude: 37.9 },
  'silo-rc-001': { longitude: 112.4, latitude: 37.75 }, 'silo-rc-002': { longitude: 112.9, latitude: 37.85 },
  'silo-p-001': { longitude: 112.35, latitude: 37.72 }, 'silo-p-002': { longitude: 112.85, latitude: 37.88 },
  'blend-001': { longitude: 112.6, latitude: 37.78 },
  'yard-001': { longitude: 112.5, latitude: 37.7 }, 'yard-002': { longitude: 112.7, latitude: 37.65 }, 'yard-003': { longitude: 113.0, latitude: 37.55 }, 'yard-004': { longitude: 119.5, latitude: 39.9 },
  'station-001': { longitude: 112.6, latitude: 37.7 }, 'station-002': { longitude: 113.2, latitude: 37.5 },
  'port-001': { longitude: 119.6, latitude: 39.9 }, 'port-002': { longitude: 118.7, latitude: 38.9 },
};
const CUST_COORDS: Record<string, GeoCoordinate> = {
  'customer-001': { longitude: 116.4, latitude: 39.9 }, 'customer-002': { longitude: 117.2, latitude: 39.1 },
  'customer-003': { longitude: 114.5, latitude: 38.0 }, 'customer-004': { longitude: 113.6, latitude: 34.8 },
  'customer-005': { longitude: 119.4, latitude: 32.2 },
};

function genId() { return Math.random().toString(36).substring(2, 10); }
function addH(d: string, h: number) { const t = new Date(d); t.setHours(t.getHours() + h); return t.toISOString(); }
function rnd(n: number, d = 0) { const f = 10 ** d; return Math.round(n * f) / f; }
function coord(id: string): GeoCoordinate { return COORDS[id] || { longitude: 112.5, latitude: 37.7 }; }

// ========== 质量比较 ==========
// ========== 质量容差配置（按用途分级） ==========
interface ToleranceConfig {
  cvMin: number;   // 热值下限倍数（≥需求×cvMin）
  sMax: number;    // 硫分上限倍数（≤需求×sMax）
  ashMax: number;  // 灰分上限倍数
  mMax: number;    // 全水上限倍数
  gMin: number;    // G值下限倍数
  aftMin: number;  // 灰熔点下限倍数
}

const TOLERANCE_BY_USAGE: Record<string, ToleranceConfig> = {
  power:          { cvMin: 0.97, sMax: 1.15, ashMax: 1.15, mMax: 1.15, gMin: 0.95, aftMin: 0.95 },
  coking:         { cvMin: 0.98, sMax: 1.10, ashMax: 1.10, mMax: 1.10, gMin: 0.95, aftMin: 0.95 },
  chemical:       { cvMin: 0.95, sMax: 1.05, ashMax: 1.10, mMax: 1.10, gMin: 0.95, aftMin: 0.97 },
  civil_building: { cvMin: 0.93, sMax: 1.20, ashMax: 1.20, mMax: 1.20, gMin: 0.95, aftMin: 0.95 },
};

function getTolerance(productUsage?: string): ToleranceConfig {
  return TOLERANCE_BY_USAGE[productUsage || 'power'] || TOLERANCE_BY_USAGE.power;
}

function qualityDiff(actual: QualityMetrics | undefined, required: QualityMetrics, productUsage?: string): { met: boolean; failedMetrics: string[]; bestAvailable: QualityMetrics; details: Array<{ metric: string; required: string; actual: string; diff: string; passed: boolean }> } {
  const failedMetrics: string[] = [];
  const details: Array<{ metric: string; required: string; actual: string; diff: string; passed: boolean }> = [];
  const a = actual || {};
  const tol = getTolerance(productUsage);

  const check = (name: string, reqVal: number | undefined, actVal: number | undefined, unit: string, mode: 'min' | 'max', tolerance: number) => {
    if (reqVal === undefined || actVal === undefined) return;
    const passed = mode === 'min' ? actVal >= reqVal * tolerance : actVal <= reqVal * tolerance;
    const diff = mode === 'min' ? actVal - reqVal : reqVal - actVal;
    const diffStr = diff >= 0 ? `+${rnd(diff, 2)}` : `${rnd(diff, 2)}`;
    const pct = reqVal !== 0 ? `${rnd((diff / reqVal) * 100, 1)}%` : '';
    details.push({ metric: name, required: `${mode === 'min' ? '≥' : '≤'}${reqVal}${unit}`, actual: `${actVal}${unit}`, diff: `${diffStr} (${pct})`, passed });
    if (!passed) failedMetrics.push(name);
  };

  check('发热量', required.calorificValue, a.calorificValue, 'kcal/kg', 'min', tol.cvMin);
  check('硫分', required.sulfur, a.sulfur, '%', 'max', tol.sMax);
  check('灰分', required.ash, a.ash, '%', 'max', tol.ashMax);
  check('全水', required.totalMoisture, a.totalMoisture, '%', 'max', tol.mMax);
  check('G值', required.cakingIndex, a.cakingIndex, '', 'min', tol.gMin);
  check('灰熔点', required.ashFusionTemperature, a.ashFusionTemperature, '℃', 'min', tol.aftMin);

  return { met: failedMetrics.length === 0, failedMetrics, bestAvailable: a, details };
}

// ========== 库存分类（基于 materialType + productUsage） ==========
function classifyInventory(batches: InventoryBatch[], order: SalesOrder) {
  const commercialCoal: InventoryBatch[] = [];
  const washingProducts: InventoryBatch[] = [];
  const rawCoal: InventoryBatch[] = [];

  for (const b of batches) {
    if (b.status !== 'available' || b.availableQuantity <= 0) continue;

    // 原煤单独分类
    if (b.materialType === 'raw_coal') {
      rawCoal.push(b);
      continue;
    }

    // 用途兼容性检查
    const usageMatch = b.productUsage === order.productUsage ||
      b.allowedBlendUsages?.includes(order.productUsage) ||
      (order.allowAlternativeProduct && b.productUsage === order.productUsage);

    // 洗选产品
    if (['concentrate', 'middling', 'washed_mixed', 'slack', 'slime', 'lump'].includes(b.materialType)) {
      if (usageMatch || order.allowAlternativeProduct) {
        washingProducts.push(b);
      }
      continue;
    }

    // 商品煤
    if (['blended_commercial', 'purchased_coal', 'downgraded_coal'].includes(b.materialType)) {
      if (usageMatch) {
        commercialCoal.push(b);
      }
      continue;
    }

    // 兼容旧数据
    if (b.productName.includes('原煤')) {
      rawCoal.push(b);
    } else if (b.productName.includes('精煤') || b.productName.includes('中煤') || b.productName.includes('煤泥') || b.productName.includes('洗混')) {
      if (usageMatch || order.allowAlternativeProduct) {
        washingProducts.push(b);
      }
    } else if (b.productId === order.productId || b.productName.includes(order.productName)) {
      commercialCoal.push(b);
    }
  }
  return { commercialCoal, washingProducts, rawCoal };
}

// ========== 多节点资源组合 ==========
function findMultiSourceBatches(
  batches: InventoryBatch[],
  order: SalesOrder,
  targetQty: number,
): { selected: InventoryBatch[]; totalQty: number; weightedQuality: QualityMetrics } | null {
  // 按质量偏差排序，优先选质量接近的批次
  const sorted = [...batches].sort((a, b) => {
    const dA = Math.abs((a.quality.calorificValue || 0) - (order.requiredQuality.calorificValue || 0));
    const dB = Math.abs((b.quality.calorificValue || 0) - (order.requiredQuality.calorificValue || 0));
    return dA - dB;
  });

  const selected: InventoryBatch[] = [];
  let remaining = targetQty;

  for (const batch of sorted) {
    if (remaining <= 0) break;
    const qty = Math.min(batch.availableQuantity, remaining);
    selected.push({ ...batch, availableQuantity: qty } as InventoryBatch);
    remaining -= qty;
  }

  if (selected.length === 0) return null;

  const totalQty = selected.reduce((s, b) => s + b.availableQuantity, 0);
  let cv = 0, ash = 0, s = 0, m = 0;
  for (const b of selected) {
    cv += (b.quality.calorificValue || 0) * b.availableQuantity;
    ash += (b.quality.ash || 0) * b.availableQuantity;
    s += (b.quality.sulfur || 0) * b.availableQuantity;
    m += (b.quality.totalMoisture || 0) * b.availableQuantity;
  }
  const weightedQuality: QualityMetrics = {
    calorificValue: rnd(cv / totalQty),
    ash: rnd(ash / totalQty, 1),
    sulfur: rnd(s / totalQty, 2),
    totalMoisture: rnd(m / totalQty, 1),
  };

  return { selected, totalQty, weightedQuality };
}

// ========== 洗选计算 ==========
function calcWashing(inQty: number, inQ: QualityMetrics) {
  const ash = inQ.ash || 25, cv = inQ.calorificValue || 4000;
  const cRate = ash <= 20 ? 0.65 : ash <= 30 ? 0.55 : 0.45;
  const mRate = 0.12, sRate = 0.08, slRate = 0.08, gRate = 0.05;
  const cQ: QualityMetrics = { calorificValue: rnd(cv * 1.25), ash: rnd(ash * 0.4), sulfur: rnd((inQ.sulfur || 0.8) * 0.85, 2), totalMoisture: rnd((inQ.totalMoisture || 10) * 0.9), volatileMatter: inQ.volatileMatter, cakingIndex: inQ.cakingIndex };
  const mQ: QualityMetrics = { calorificValue: rnd(cv * 0.75), ash: rnd(ash * 1.3), sulfur: inQ.sulfur, totalMoisture: rnd((inQ.totalMoisture || 10) * 1.1) };
  const sQ: QualityMetrics = { calorificValue: rnd(cv * 0.5), ash: rnd(ash * 1.5), sulfur: inQ.sulfur, totalMoisture: rnd((inQ.totalMoisture || 10) * 1.5) };
  return {
    concentrate: { qty: rnd(inQty * cRate), quality: cQ },
    middling: { qty: rnd(inQty * mRate), quality: mQ },
    slack: { qty: rnd(inQty * sRate), quality: cQ },
    slime: { qty: rnd(inQty * slRate), quality: sQ },
    gangue: { qty: rnd(inQty * gRate), quality: {} as QualityMetrics },
    loss: rnd(inQty * Math.max(0, 1 - cRate - mRate - sRate - slRate - gRate)),
  };
}

// ========== 配煤计算 ==========
function calcBlending(
  sources: Array<{ batchNo: string; qty: number; quality: QualityMetrics }>,
  targetQ: QualityMetrics,
  productUsage?: string,
) {
  const totalQty = sources.reduce((s, b) => s + b.qty, 0);
  if (totalQty === 0) return { feasible: false, outputQty: 0, outputQuality: {} as QualityMetrics, reason: '无可用批次', failedMetrics: ['数量'] };

  let cv = 0, ash = 0, s = 0, m = 0, g = 0, gCount = 0;
  for (const b of sources) {
    cv += (b.quality.calorificValue || 0) * b.qty;
    ash += (b.quality.ash || 0) * b.qty;
    s += (b.quality.sulfur || 0) * b.qty;
    m += (b.quality.totalMoisture || 0) * b.qty;
    if (b.quality.cakingIndex) { g += b.quality.cakingIndex * b.qty; gCount += b.qty; }
  }

  const outQ: QualityMetrics = {
    calorificValue: rnd(cv / totalQty),
    ash: rnd(ash / totalQty, 1),
    sulfur: rnd(s / totalQty, 2),
    totalMoisture: rnd(m / totalQty, 1),
    cakingIndex: gCount > 0 ? rnd(g / gCount) : undefined,
  };

  // 使用订单用途的容差进行校验
  const check = qualityDiff(outQ, targetQ, productUsage || 'power');

  return {
    feasible: check.met,
    outputQty: totalQty,
    outputQuality: outQ,
    reason: check.met ? undefined : `配后质量不满足: ${check.failedMetrics.join('、')}不达标`,
    failedMetrics: check.failedMetrics,
    sources,
  };
}

// ========== 运输方案生成 ==========
function determineTransportModes(order: SalesOrder, fromCoord: GeoCoordinate, toCoord: GeoCoordinate): ChainLinkTransportMode[] {
  const preferred = order.preferredTransportModes || [];
  const strategy = order.transportModeStrategy || 'system_recommend';
  const distance = Math.sqrt(Math.pow(fromCoord.longitude - toCoord.longitude, 2) + Math.pow(fromCoord.latitude - toCoord.latitude, 2)) * 111;

  if (strategy === 'time_first') {
    if (distance > 500 && preferred.includes('ship')) return ['rail', 'ship'];
    if (distance > 200 && preferred.includes('rail')) return ['rail'];
    return ['truck'];
  }
  if (strategy === 'cost_first') {
    if (distance > 300 && preferred.includes('rail')) return ['rail'];
    if (distance > 500 && preferred.includes('ship')) return ['rail', 'ship'];
    return ['truck'];
  }
  // system_recommend
  if (distance > 800 && preferred.includes('ship')) return ['rail', 'ship'];
  if (distance > 300 && preferred.includes('rail')) return ['rail'];
  if (preferred.length > 0) return [preferred[0] as ChainLinkTransportMode];
  return distance > 300 ? ['rail'] : ['truck'];
}

function buildTransportPlan(order: SalesOrder, nodes: DispatchChainNode[], links: DispatchChainLink[]): TransportPlan {
  const segments: TransportSegment[] = links.map((l, i) => {
    const from = nodes.find(n => n.id === l.fromNodeId);
    const to = nodes.find(n => n.id === l.toNodeId);
    return {
      sequence: i + 1, fromNodeId: l.fromNodeId, fromNodeName: from?.entityName || '',
      toNodeId: l.toNodeId, toNodeName: to?.entityName || '',
      transportMode: l.transportMode, quantity: l.plannedQuantity,
      plannedDepartureTime: l.plannedDepartureTime, plannedArrivalTime: l.plannedArrivalTime, status: 'pending' as const,
    };
  });
  const hasMultimodal = new Set(links.map(l => l.transportMode)).size > 1;
  const routeType = hasMultimodal ? 'multimodal' : (links[links.length - 1]?.transportMode || 'truck') as TransportPlan['routeType'];
  return {
    id: `tp-${genId()}`, orderId: order.id, routeType, segments,
    estimatedDistance: segments.length * 150, estimatedDuration: segments.length * 12,
    estimatedCost: segments.reduce((s, seg) => s + seg.quantity * 0.05, 0),
    riskLevel: segments.length > 4 ? 'high' : segments.length > 2 ? 'medium' : 'low',
    recommended: true, reason: `${routeType === 'multimodal' ? '多式联运' : '单一运输'}方案`,
  };
}

// ========== 不可行结果生成 ==========
function buildInfeasibleResult(order: SalesOrder, failedStage: InfeasibleOrchestrationResult['failedStage'], reason: string, failedMetrics: string[] = [], bestAvailable?: QualityMetrics, suggestions: Suggestion[] = [], qualityDetails?: QualityComparisonDetail[]): InfeasibleOrchestrationResult {
  return {
    id: `inf-${genId()}`, orderId: order.id, reason, failedStage, failedMetrics,
    bestAvailableQuality: bestAvailable, requiredQuality: order.requiredQuality,
    qualityDetails: qualityDetails || qualityDiff(bestAvailable, order.requiredQuality, order.productUsage).details,
    quantityGap: 0, suggestions,
    createdAt: new Date().toISOString(),
  };
}

function defaultSuggestions(order: SalesOrder, bestQ?: QualityMetrics, diffResult?: ReturnType<typeof qualityDiff>): Suggestion[] {
  const s: Suggestion[] = [];
  const req = order.requiredQuality;

  // 根据具体不满足的指标给出建议
  if (diffResult && diffResult.details.length > 0) {
    for (const d of diffResult.details) {
      if (!d.passed) {
        if (d.metric === '发热量' && bestQ?.calorificValue && req.calorificValue) {
          s.push({ type: 'quality_relax', description: `将发热量要求从 ≥${req.calorificValue} 降至 ≥${bestQ.calorificValue} kcal/kg`, originalRequirement: `发热量 ≥${req.calorificValue}`, suggestedRequirement: `发热量 ≥${bestQ.calorificValue}`, expectedResult: '可匹配现有库存', riskLevel: 'medium' });
        }
        if (d.metric === '硫分' && bestQ?.sulfur && req.sulfur) {
          s.push({ type: 'quality_relax', description: `将硫分上限从 ≤${req.sulfur}% 放宽到 ≤${bestQ.sulfur}%`, originalRequirement: `硫分 ≤${req.sulfur}%`, suggestedRequirement: `硫分 ≤${bestQ.sulfur}%`, expectedResult: '可匹配现有库存', riskLevel: 'medium' });
        }
        if (d.metric === '灰分' && bestQ?.ash && req.ash) {
          s.push({ type: 'quality_relax', description: `将灰分上限从 ≤${req.ash}% 放宽到 ≤${bestQ.ash}%`, originalRequirement: `灰分 ≤${req.ash}%`, suggestedRequirement: `灰分 ≤${bestQ.ash}%`, expectedResult: '可匹配现有库存', riskLevel: 'medium' });
        }
        if (d.metric === 'G值' && bestQ?.cakingIndex && req.cakingIndex) {
          s.push({ type: 'quality_relax', description: `将G值要求从 ≥${req.cakingIndex} 降至 ≥${bestQ.cakingIndex}`, originalRequirement: `G值 ≥${req.cakingIndex}`, suggestedRequirement: `G值 ≥${bestQ.cakingIndex}`, expectedResult: '可匹配现有库存', riskLevel: 'medium' });
        }
        if (d.metric === '灰熔点' && bestQ?.ashFusionTemperature && req.ashFusionTemperature) {
          s.push({ type: 'quality_relax', description: `将灰熔点要求从 ≥${req.ashFusionTemperature}℃ 降至 ≥${bestQ.ashFusionTemperature}℃`, originalRequirement: `灰熔点 ≥${req.ashFusionTemperature}℃`, suggestedRequirement: `灰熔点 ≥${bestQ.ashFusionTemperature}℃`, expectedResult: '可匹配现有库存', riskLevel: 'medium' });
        }
      }
    }
  }

  // 通用建议
  if (order.allowSplitDelivery !== false) {
    s.push({ type: 'quantity_split', description: '将订单拆分为多批次交付', expectedResult: '分批满足部分需求', riskLevel: 'low' });
  }
  s.push({ type: 'deadline_extend', description: '延长交货期限，等待新煤源入洗产出', expectedResult: '等待洗选产出后满足质量要求', riskLevel: 'medium' });
  if (order.allowAlternativeProduct !== false) {
    s.push({ type: 'alternative_product', description: '推荐质量相近的替代产品', expectedResult: '使用替代产品满足需求', riskLevel: 'high' });
  }
  if (order.allowQualityNegotiation !== false) {
    s.push({ type: 'quality_relax', description: '与客户协商放宽部分质量指标', expectedResult: '客户接受偏差后匹配', riskLevel: 'low' });
  }
  return s;
}

// ========== 工具函数 ==========
function makeNode(planId: string, seq: number, type: DispatchChainNode['nodeType'], eid: string, ename: string, inM: MaterialItem[], outM: MaterialItem[], inQ?: QualityMetrics, outQ?: QualityMetrics, opts?: Partial<DispatchChainNode>): DispatchChainNode {
  return {
    id: `node-${genId()}`, planId, sequence: seq, nodeType: type, entityId: eid, entityName: ename,
    inputMaterials: inM, outputMaterials: outM,
    plannedInputQuantity: inM.reduce((s, m) => s + m.quantity, 0),
    plannedOutputQuantity: outM.reduce((s, m) => s + m.quantity, 0),
    inputQuality: inQ, outputQuality: outQ, ...opts,
    plannedStartTime: opts?.plannedStartTime || new Date().toISOString(),
    plannedEndTime: opts?.plannedEndTime || new Date().toISOString(),
    status: opts?.status || 'pending',
  };
}
function makeLink(planId: string, fromId: string, toId: string, mode: ChainLinkTransportMode, qty: number, depart: string, arrive: string): DispatchChainLink {
  return { id: `link-${genId()}`, planId, fromNodeId: fromId, toNodeId: toId, transportMode: mode, plannedQuantity: qty, plannedDepartureTime: depart, plannedArrivalTime: arrive, status: 'pending' };
}
function mkPlan(order: SalesOrder, pid: string, nodes: DispatchChainNode[], links: DispatchChainLink[], matchType: DispatchOrchestrationPlan['matchType'], riskLevel: DispatchOrchestrationPlan['riskLevel'], remark: string, infeasibleResult?: InfeasibleOrchestrationResult): DispatchOrchestrationPlan {
  const plan: DispatchOrchestrationPlan = {
    id: pid, planNo: `ORC-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(Math.random() * 900 + 100)}`,
    orderId: order.id, orderNo: order.orderNo, customerId: order.customerId, customerName: order.customerName,
    productId: order.productId, productName: order.productName, targetQuantity: order.requiredQuantity,
    targetQuality: order.requiredQuality, deliveryDeadline: order.deliveryDeadline, deliveryLocation: order.deliveryLocation,
    strategy: 'fulfillment_first', status: 'draft', riskLevel, matchType, nodes, links,
    createdAt: new Date().toISOString(), createdBy: '系统自动编排', remark,
  };
  if (nodes.length > 0 && links.length > 0) plan.transportPlan = buildTransportPlan(order, nodes, links);
  if (infeasibleResult) plan.infeasibleResult = infeasibleResult;
  return plan;
}

// ========== 节点数据加载 ==========
interface NodeData {
  mines: Mine[];
  rawCoalSilos: any[];
  washingPlants: WashingPlant[];
  productSilos: any[];
  blendingCenters: any[];
  stockyards: Stockyard[];
  railStations: any[];
  ports: any[];
  transportRoutes: any[];
}

async function loadNodeData(): Promise<NodeData> {
  const [mines, rawCoalSilos, washingPlants, productSilos, blendingCenters, stockyards, railStations, ports, transportRoutes] = await Promise.all([
    apiClient.get<Mine[]>('/mines').catch(() => [] as Mine[]),
    apiClient.get<unknown[]>('/rawCoalSilos').catch(() => [] as unknown[]),
    apiClient.get<WashingPlant[]>('/washingPlants').catch(() => [] as WashingPlant[]),
    apiClient.get<unknown[]>('/productSilos').catch(() => [] as unknown[]),
    apiClient.get<unknown[]>('/blendingCenters').catch(() => [] as unknown[]),
    apiClient.get<Stockyard[]>('/stockyards').catch(() => [] as Stockyard[]),
    apiClient.get<unknown[]>('/railStations').catch(() => [] as unknown[]),
    apiClient.get<unknown[]>('/ports').catch(() => [] as unknown[]),
    apiClient.get<unknown[]>('/transportRoutes').catch(() => [] as unknown[]),
  ]);
  return { mines, rawCoalSilos, washingPlants, productSilos, blendingCenters, stockyards, railStations, ports, transportRoutes };
}

// 从节点数据中查找坐标
function getNodeCoord(nodes: NodeData, nodeType: string, nodeId: string): GeoCoordinate {
  let list: any[] = [];
  switch (nodeType) {
    case 'mine': list = nodes.mines; break;
    case 'raw_coal_silo': list = nodes.rawCoalSilos; break;
    case 'washing_plant': list = nodes.washingPlants; break;
    case 'product_silo': list = nodes.productSilos; break;
    case 'blending_center': list = nodes.blendingCenters; break;
    case 'stockyard': list = nodes.stockyards; break;
    case 'rail_station': list = nodes.railStations; break;
    case 'port': list = nodes.ports; break;
  }
  const node = list.find((n: any) => n.id === nodeId);
  return node?.coordinate || { longitude: 112.5, latitude: 37.7 };
}

// 查找连接两个节点的运输线路
function findRoute(nodes: NodeData, fromId: string, toId: string): any | null {
  return nodes.transportRoutes.find((r: any) => r.fromNodeId === fromId && r.toNodeId === toId) || null;
}

// 查找最近的可用节点
function findNearestNode(nodes: any[], refCoord: GeoCoordinate, filterFn?: (n: any) => boolean): any | null {
  const filtered = filterFn ? nodes.filter(filterFn) : nodes.filter((n: any) => n.status === 'normal');
  if (filtered.length === 0) return null;
  let best = filtered[0], bestDist = Infinity;
  for (const n of filtered) {
    if (!n.coordinate) continue;
    const d = Math.sqrt(Math.pow(n.coordinate.longitude - refCoord.longitude, 2) + Math.pow(n.coordinate.latitude - refCoord.latitude, 2));
    if (d < bestDist) { bestDist = d; best = n; }
  }
  return best;
}

// 查找关联的下游节点
function findLinkedNode(nodes: NodeData, fromNode: any, targetType: string): any | null {
  const linkIds: string[] = [];
  switch (targetType) {
    case 'washing_plant': linkIds.push(...(fromNode.linkedWashingPlantIds || [])); break;
    case 'product_silo': linkIds.push(...(fromNode.linkedProductSiloIds || [])); break;
    case 'blending_center': linkIds.push(...(fromNode.linkedBlendingCenterIds || [])); break;
    case 'stockyard': linkIds.push(...(fromNode.linkedStockyardIds || [])); break;
    case 'rail_station': linkIds.push(...(fromNode.linkedRailStationIds || [])); break;
    case 'port': linkIds.push(...(fromNode.linkedPortIds || [])); break;
  }
  if (linkIds.length === 0) return null;
  let list: any[] = [];
  switch (targetType) {
    case 'washing_plant': list = nodes.washingPlants; break;
    case 'product_silo': list = nodes.productSilos; break;
    case 'blending_center': list = nodes.blendingCenters; break;
    case 'stockyard': list = nodes.stockyards; break;
    case 'rail_station': list = nodes.railStations; break;
    case 'port': list = nodes.ports; break;
  }
  return list.find((n: any) => linkIds.includes(n.id)) || null;
}

// ========== 核心编排逻辑（按决策树） ==========
export async function autoOrchestrate(order: SalesOrder): Promise<DispatchOrchestrationPlan> {
  const [allBatches, nodeData] = await Promise.all([
    apiClient.get('/inventoryBatches') as Promise<InventoryBatch[]>,
    loadNodeData(),
  ]);
  const custCoord = CUST_COORDS[order.customerId] || { longitude: 116.4, latitude: 39.9 };
  const inv = classifyInventory(allBatches, order);
  const now = new Date().toISOString();
  const targetQty = order.requiredQuantity;
  const targetQ = order.requiredQuality;

  // ========== ① 查商品煤库存（煤场/产品仓/站台/港口） ==========
  const qualifiedCommercial = inv.commercialCoal.filter(b => qualityDiff(b.quality, targetQ, order.productUsage).met);
  const totalCommercial = qualifiedCommercial.reduce((s, b) => s + b.availableQuantity, 0);

  if (totalCommercial >= targetQty) {
    return qualifiedCommercial.length === 1 || qualifiedCommercial[0].availableQuantity >= targetQty
      ? buildCommercialDirect(order, qualifiedCommercial, custCoord, now)
      : buildMultiSourceDirect(order, qualifiedCommercial, custCoord, now, nodeData);
  }

  // ========== ② 查洗选产品库存（产品仓） ==========
  const qualifiedWashing = inv.washingProducts.filter(b => qualityDiff(b.quality, targetQ, order.productUsage).met);
  const totalQualifiedWashing = qualifiedWashing.reduce((s, b) => s + b.availableQuantity, 0);

  // 合并商品煤+洗选产品达标库存
  const allQualified = [...qualifiedCommercial, ...qualifiedWashing];
  const totalQualified = totalCommercial + totalQualifiedWashing;

  if (totalQualified >= targetQty) {
    return buildMultiSourceDirect(order, allQualified, custCoord, now, nodeData);
  }

  // ========== ③ 查可配煤批次（多批次组合） ==========
  const allBlendable = [...inv.commercialCoal, ...inv.washingProducts]
    .filter(b => b.availableQuantity > 0 && b.blendable !== false);

  if (allBlendable.length >= 2 && order.allowBlending !== false) {
    // 智能选择配煤源：按热值排序，选高热值+低热值组合
    const sortedByCV = [...allBlendable].sort((a, b) =>
      (b.quality.calorificValue || 0) - (a.quality.calorificValue || 0)
    );

    // 选择策略：至少选2个热值差异大的批次
    const selectedBatches: InventoryBatch[] = [];
    const targetCV = targetQ.calorificValue || 5000;

    // 先选高热值批次
    const highCV = sortedByCV.find(b => (b.quality.calorificValue || 0) >= targetCV);
    if (highCV) selectedBatches.push(highCV);

    // 再选低热值批次
    const lowCV = sortedByCV.find(b =>
      (b.quality.calorificValue || 0) < targetCV &&
      !selectedBatches.find(s => s.id === b.id)
    );
    if (lowCV) selectedBatches.push(lowCV);

    // 补充其他批次直到满足数量
    for (const b of sortedByCV) {
      if (selectedBatches.find(s => s.id === b.id)) continue;
      const currentTotal = selectedBatches.reduce((s, sb) => s + sb.availableQuantity, 0);
      if (currentTotal >= targetQty) break;
      selectedBatches.push(b);
    }

    // 按比例分配数量
    const totalAvailable = selectedBatches.reduce((s, b) => s + b.availableQuantity, 0);
    const blendSources = selectedBatches.map(b => ({
      batchNo: b.batchNo,
      qty: Math.round((b.availableQuantity / totalAvailable) * targetQty),
      quality: b.quality,
    }));

    const blendResult = calcBlending(blendSources, targetQ, order.productUsage);

    if (blendResult.feasible && blendResult.outputQty >= targetQty * 0.9) {
      return buildBlendingPlan(order, selectedBatches, blendResult, custCoord, now, nodeData);
    }

    // 配煤不可行，计算缺口：需要什么热值/硫分/灰分的洗选产品
    const blendGap = calcBlendingGap(selectedBatches, targetQ, targetQty);
    if (blendGap) {
      // 在洗选产品中找能填补缺口的批次
      const gapBatches = inv.washingProducts.filter(b => {
        const cv = b.quality.calorificValue || 0;
        const s = b.quality.sulfur || 999;
        return cv >= blendGap.neededCV * 0.95 && s <= blendGap.neededSulfur * 1.1 && b.availableQuantity > 0;
      });

      if (gapBatches.length > 0) {
        // 用缺口批次+现有批次重新配煤
        const extendedBlendable = [...allBlendable, ...gapBatches];
        const extendedSources = extendedBlendable.map(b => ({
          batchNo: b.batchNo,
          qty: Math.min(b.availableQuantity, targetQty),
          quality: b.quality,
        }));
        const extendedResult = calcBlending(extendedSources, targetQ, order.productUsage);
        if (extendedResult.feasible && extendedResult.outputQty >= targetQty * 0.9) {
          return buildBlendingPlan(order, extendedBlendable, extendedResult, custCoord, now, nodeData);
        }
      }
    }
  }

  // ========== ④ 查原煤库存，按产率倒推需要多少原煤 ==========
  const rawCoalNeeded = Math.ceil((targetQty - totalQualified) / 0.55);
  let washingFailed = false;
  let washingFailReason = '';

  if (inv.rawCoal.length > 0) {
    const totalRaw = inv.rawCoal.reduce((s, b) => s + b.availableQuantity, 0);

    if (totalRaw >= rawCoalNeeded) {
      // 原煤足够，生成洗选计划
      const rawQ = inv.rawCoal[0].quality;
      const wash = calcWashing(rawCoalNeeded, rawQ);
      const washCheck = qualityDiff(wash.concentrate.quality, targetQ, order.productUsage);

      if (washCheck.met) {
        // 洗选后质量达标
        return buildWashingPlan(order, inv.rawCoal, custCoord, now, nodeData);
      }

      // 洗选后质量不达标，尝试洗选+配煤（精煤+现有批次配煤）
      if (order.allowBlending !== false) {
        const washBlendResult = tryWashingBlending(order, inv.rawCoal, allBlendable, targetQ, targetQty, custCoord, now, nodeData);
        if (washBlendResult) return washBlendResult;
      }

      // 洗选后质量不达标且无法配煤，记录失败原因，继续尝试全流程
      washingFailed = true;
      washingFailReason = `洗选后质量不满足: ${washCheck.failedMetrics.join('、')}不达标`;
    }
  }

  // ========== ⑤ 矿井产能（全流程生产补充） ==========
  // 无论原煤是否充足、洗选是否达标，只要有矿井产能就尝试全流程
  if (nodeData.mines.length > 0) {
    const suitableMine = nodeData.mines.find((m: any) =>
      m.status === 'normal' && m.dailyCapacity > 0 && m.coalTypes?.includes(order.coalType)
    );
    if (suitableMine) {
      return buildFullProcessPlan(order, custCoord, now, nodeData);
    }
  }

  // ========== ⑥ 不可行 ==========
  const bestAvailable = allQualified.length > 0 ? allQualified[0].quality : undefined;
  const failReason = washingFailed
    ? washingFailReason
    : '当前无可用资源：无达标商品煤库存、无可配煤批次、无原煤、无矿井产能';
  const infResult = buildInfeasibleResult(
    order, 'inventory_check',
    failReason,
    [], bestAvailable,
    [
      ...defaultSuggestions(order, bestAvailable),
      { type: 'manual_procurement', description: '联系外部采购低硫煤/高热值煤', expectedResult: '外购煤补充库存', riskLevel: 'high' },
    ],
  );
  return mkPlan(order, `orch-${genId()}`, [], [], 'infeasible', 'critical', failReason, infResult);
}

// ========== 缺口计算：配煤需要什么质量的煤 ==========
function calcBlendingGap(
  available: InventoryBatch[],
  targetQ: QualityMetrics,
  targetQty: number,
): { neededCV: number; neededSulfur: number; neededAsh: number; neededQty: number } | null {
  if (available.length === 0) return null;

  // 计算当前可用批次加权质量
  const totalQty = available.reduce((s, b) => s + b.availableQuantity, 0);
  let cv = 0, s = 0, ash = 0;
  for (const b of available) {
    cv += (b.quality.calorificValue || 0) * b.availableQuantity;
    s += (b.quality.sulfur || 0) * b.availableQuantity;
    ash += (b.quality.ash || 0) * b.availableQuantity;
  }
  const avgCV = cv / totalQty;
  const avgS = s / totalQty;
  const avgAsh = ash / totalQty;

  // 如果当前加权质量已满足，无需缺口
  const diff = qualityDiff({ calorificValue: avgCV, sulfur: avgS, ash: avgAsh }, targetQ, 'power');
  if (diff.met) return null;

  // 计算需要补充的煤的质量（假设补充煤与现有煤混合后达标）
  const neededQty = targetQty - totalQty;
  if (neededQty <= 0) return null;

  // 需要的热值：使混合后平均热值达标
  const neededCV = targetQ.calorificValue
    ? Math.ceil((targetQ.calorificValue * targetQty - cv) / neededQty)
    : avgCV;
  const neededSulfur = targetQ.sulfur
    ? Math.floor((targetQ.sulfur * targetQty - s * totalQty / neededQty) / neededQty * 100) / 100
    : avgS;

  return { neededCV, neededSulfur, neededAsh: avgAsh, neededQty };
}

// ========== 尝试用洗选产品填补配煤缺口 ==========
async function tryFillGapFromWashing(
  order: SalesOrder,
  gap: { neededCV: number; neededSulfur: number; neededQty: number },
  inv: ReturnType<typeof classifyInventory>,
  nodeData: NodeData,
  custCoord: GeoCoordinate,
  now: string,
): Promise<DispatchOrchestrationPlan | null> {
  // 查找能填补缺口的洗选产品
  const gapBatches = inv.washingProducts.filter(b => {
    const cv = b.quality.calorificValue || 0;
    const s = b.quality.sulfur || 999;
    return cv >= gap.neededCV * 0.95 && s <= gap.neededSulfur * 1.1 && b.availableQuantity > 0;
  });

  if (gapBatches.length === 0) return null;

  const gapQty = gapBatches.reduce((s, b) => s + b.availableQuantity, 0);
  if (gapQty < gap.neededQty * 0.5) return null; // 缺口批次太少，不值得

  // 用缺口批次 + 现有批次配煤
  const allBlendable = [...inv.commercialCoal, ...inv.washingProducts, ...gapBatches]
    .filter(b => b.availableQuantity > 0);
  const blendSources = allBlendable.map(b => ({
    batchNo: b.batchNo,
    qty: Math.min(b.availableQuantity, order.requiredQuantity),
    quality: b.quality,
  }));
  const blendResult = calcBlending(blendSources, order.requiredQuality, order.productUsage);

  if (blendResult.feasible && blendResult.outputQty >= order.requiredQuantity * 0.9) {
    return buildBlendingPlan(order, allBlendable, blendResult, custCoord, now, nodeData);
  }

  return null;
}

// ========== 尝试洗选+配煤 ==========
function tryWashingBlending(
  order: SalesOrder,
  rawBatches: InventoryBatch[],
  existingBlendable: InventoryBatch[],
  targetQ: QualityMetrics,
  targetQty: number,
  custCoord: GeoCoordinate,
  now: string,
  nodeData: NodeData,
): DispatchOrchestrationPlan | null {
  const rawCoalNeeded = Math.ceil(targetQty / 0.55);
  const rawQ = rawBatches[0].quality;
  const wash = calcWashing(rawCoalNeeded, rawQ);

  // 洗选精煤 + 现有可用批次配煤
  const blendSources = [
    { batchNo: '洗选精煤', qty: wash.concentrate.qty, quality: wash.concentrate.quality },
    ...existingBlendable.slice(0, 3).map(b => ({
      batchNo: b.batchNo,
      qty: Math.min(b.availableQuantity, targetQty * 0.3),
      quality: b.quality,
    })),
  ];
  const blendResult = calcBlending(blendSources, targetQ, order.productUsage);

  if (blendResult.feasible && blendResult.outputQty >= targetQty * 0.9) {
    return buildWashingBlendingPlan(order, rawBatches, blendResult, custCoord, now, nodeData);
  }

  return null;
}

// ========== 尝试从矿井补充原煤缺口 ==========
async function tryFillGapFromMine(
  order: SalesOrder,
  rawGap: number,
  existingRaw: InventoryBatch[],
  blendable: InventoryBatch[],
  qualified: InventoryBatch[],
  nodeData: NodeData,
  custCoord: GeoCoordinate,
  now: string,
): Promise<DispatchOrchestrationPlan | null> {
  // 查找能提供所需煤种的矿井
  const suitableMine = nodeData.mines.find((m: any) =>
    m.status === 'normal' &&
    m.dailyCapacity > 0 &&
    m.coalTypes?.includes(order.coalType)
  );

  if (!suitableMine) return null;

  // 矿井产能是否足够补充缺口
  const daysNeeded = Math.ceil(rawGap / (suitableMine.dailyCapacity || 5000));
  if (daysNeeded > 30) return null; // 超过30天不现实

  // 生成全流程方案（矿井→原煤仓→选煤厂→产品仓→煤场→客户）
  return buildFullProcessPlan(order, custCoord, now, nodeData);
}

// ========== 场景构建函数 ==========
function buildCommercialDirect(order: SalesOrder, batches: InventoryBatch[], custCoord: GeoCoordinate, now: string, nodeData?: NodeData) {
  const pid = `orch-${genId()}`, b = batches[0];
  const existingYard = nodeData ? nodeData.stockyards.find((s: any) => s.id === b.locationId) : null;
  const yCoord = (existingYard as any)?.coordinate || coord(b.locationId);
  const transportModes = determineTransportModes(order, yCoord, custCoord);
  const lastMode = transportModes[transportModes.length - 1] || 'truck';
  const lossRate = lastMode === 'ship' ? 0.003 : lastMode === 'rail' ? 0.002 : 0.001;
  const deliveredQty = rnd(order.requiredQuantity * (1 - lossRate));

  // 确定中间节点
  const needsStation = transportModes.includes('rail');
  const needsPort = transportModes.includes('ship');
  const midNodes: DispatchChainNode[] = [];
  const midLinks: DispatchChainLink[] = [];

  let prevNodeId = '';
  let currentQty = order.requiredQuantity;
  let currentTime = now;

  // 煤场节点
  const yardNode = makeNode(pid, 1, 'stockyard', b.locationId, b.locationName,
    [{ name: '库存商品煤', quantity: order.requiredQuantity, batchNo: b.batchNo, quality: b.quality }],
    [{ name: order.productName, quantity: order.requiredQuantity, quality: b.quality }],
    b.quality, b.quality,
    { plannedStartTime: currentTime, plannedEndTime: addH(currentTime, 4), remark: `商品煤直发，锁定批次 ${b.batchNo}`, relatedPlanType: 'inventory_lock', relatedPlanId: b.id, coordinate: yCoord });
  midNodes.push(yardNode);
  prevNodeId = yardNode.id;
  currentTime = addH(currentTime, 4);

  // 站台节点
  if (needsStation) {
    const station = nodeData ? findNearestNode(nodeData.railStations, yCoord) : null;
    const stationId = station?.id || 'station-001';
    const stationName = station?.name || '大同站台';
    const stationCoord = station?.coordinate || coord('station-001');
    const stationNode = makeNode(pid, midNodes.length + 1, 'rail_station', stationId, stationName,
      [{ name: order.productName, quantity: currentQty, quality: b.quality }],
      [{ name: order.productName, quantity: rnd(currentQty * 0.998), quality: b.quality }],
      b.quality, b.quality,
      { plannedStartTime: currentTime, plannedEndTime: addH(currentTime, 8), yieldRate: 99.8, lossQuantity: rnd(currentQty * 0.002), coordinate: stationCoord });
    midNodes.push(stationNode);
    midLinks.push(makeLink(pid, prevNodeId, stationNode.id, 'truck', currentQty, currentTime, addH(currentTime, 8)));
    prevNodeId = stationNode.id;
    currentQty = rnd(currentQty * 0.998);
    currentTime = addH(currentTime, 8);
  }

  // 港口节点
  if (needsPort) {
    const port = nodeData ? findNearestNode(nodeData.ports, custCoord) : null;
    const portId = port?.id || 'port-001';
    const portName = port?.name || '秦皇岛港';
    const portCoord = port?.coordinate || coord('port-001');
    const portNode = makeNode(pid, midNodes.length + 1, 'port', portId, portName,
      [{ name: order.productName, quantity: currentQty, quality: b.quality }],
      [{ name: order.productName, quantity: rnd(currentQty * 0.997), quality: b.quality }],
      b.quality, b.quality,
      { plannedStartTime: currentTime, plannedEndTime: addH(currentTime, 24), yieldRate: 99.7, lossQuantity: rnd(currentQty * 0.003), coordinate: portCoord });
    midNodes.push(portNode);
    midLinks.push(makeLink(pid, prevNodeId, portNode.id, 'rail', currentQty, currentTime, addH(currentTime, 24)));
    prevNodeId = portNode.id;
    currentQty = rnd(currentQty * 0.997);
    currentTime = addH(currentTime, 24);
  }

  // 客户节点
  const custNode = makeNode(pid, midNodes.length + 1, 'customer', order.customerId, order.customerName,
    [{ name: order.productName, quantity: currentQty, quality: b.quality }],
    [{ name: '到货确认', quantity: rnd(currentQty * 0.995) }],
    b.quality, undefined,
    { plannedStartTime: currentTime, plannedEndTime: addH(currentTime, 48), coordinate: custCoord });
  midNodes.push(custNode);
  midLinks.push(makeLink(pid, prevNodeId, custNode.id, needsPort ? 'ship' : lastMode, currentQty, currentTime, addH(currentTime, 48)));

  return mkPlan(order, pid, midNodes, midLinks, 'direct_inventory', 'low', `商品煤充足，从 ${b.locationName} 直发 ${order.requiredQuantity} 吨`);
}

// ========== 场景1c：多节点组合直发 ==========
function buildMultiSourceDirect(order: SalesOrder, batches: InventoryBatch[], custCoord: GeoCoordinate, now: string, nodeData: NodeData) {
  const pid = `orch-${genId()}`;
  const result = findMultiSourceBatches(batches, order, order.requiredQuantity);
  if (!result) {
    return mkPlan(order, pid, [], [], 'infeasible', 'critical', '无法组合满足数量');
  }

  const { selected, totalQty, weightedQuality } = result;
  const diff = qualityDiff(weightedQuality, order.requiredQuality, order.productUsage);

  // 按节点分组
  const nodeGroups = new Map<string, InventoryBatch[]>();
  selected.forEach(b => {
    const key = b.nodeId || b.locationId;
    if (!nodeGroups.has(key)) nodeGroups.set(key, []);
    nodeGroups.get(key)!.push(b);
  });

  const nodes: DispatchChainNode[] = [];
  const links: DispatchChainLink[] = [];
  let seq = 1;

  // 创建各来源节点
  const sourceNodeIds: string[] = [];
  nodeGroups.forEach((batches, nodeId) => {
    const batch = batches[0];
    const nodeCoord = getNodeCoord(nodeData, batch.nodeType || 'stockyard', nodeId);
    const qty = batches.reduce((s, b) => s + b.availableQuantity, 0);
    const materials: MaterialItem[] = batches.map(b => ({
      name: b.productName, quantity: b.availableQuantity, batchNo: b.batchNo, quality: b.quality,
    }));

    const node = makeNode(pid, seq++, batch.nodeType || 'stockyard', nodeId, batch.nodeName || batch.locationName,
      materials, [{ name: order.productName, quantity: qty, quality: weightedQuality }],
      batch.quality, weightedQuality,
      { plannedStartTime: now, plannedEndTime: addH(now, 8), remark: `来源批次: ${batches.map(b => b.batchNo).join(', ')}`, coordinate: nodeCoord });
    nodes.push(node);
    sourceNodeIds.push(node.id);
  });

  // 汇聚到煤场
  const yard = nodeData.stockyards[0] || { id: 'yard-001', name: '煤场' };
  const yardCoord = (yard as any).coordinate || coord(yard.id);
  const yardNode = makeNode(pid, seq++, 'stockyard', yard.id, yard.name,
    [{ name: order.productName, quantity: totalQty, quality: weightedQuality }],
    [{ name: order.productName, quantity: totalQty, quality: weightedQuality }],
    weightedQuality, weightedQuality,
    { plannedStartTime: addH(now, 8), plannedEndTime: addH(now, 12), coordinate: yardCoord });
  nodes.push(yardNode);

  // 客户
  const custNode = makeNode(pid, seq++, 'customer', order.customerId, order.customerName,
    [{ name: order.productName, quantity: totalQty, quality: weightedQuality }],
    [{ name: '到货确认', quantity: rnd(totalQty * 0.995) }],
    weightedQuality, undefined,
    { plannedStartTime: addH(now, 12), plannedEndTime: addH(now, 60), coordinate: custCoord });
  nodes.push(custNode);

  // 创建链路
  sourceNodeIds.forEach(nid => {
    links.push(makeLink(pid, nid, yardNode.id, 'truck', totalQty / sourceNodeIds.length, addH(now, 4), addH(now, 8)));
  });
  links.push(makeLink(pid, yardNode.id, custNode.id, order.preferredTransportModes?.[0] === 'ship' ? 'rail' : (order.preferredTransportModes?.[0] || 'truck') as ChainLinkTransportMode, totalQty, addH(now, 12), addH(now, 60)));

  const nodeNames = Array.from(nodeGroups.keys()).map(id => {
    const b = selected.find(bb => (bb.nodeId || bb.locationId) === id);
    return b?.nodeName || b?.locationName || id;
  });

  return mkPlan(order, pid, nodes, links, 'direct_inventory', diff.met ? 'low' : 'medium',
    `多节点组合: ${nodeNames.join(' + ')}，合计 ${totalQty} 吨，加权热值 ${weightedQuality.calorificValue} kcal/kg`);
}

function buildWashingProductDirect(order: SalesOrder, batches: InventoryBatch[], custCoord: GeoCoordinate, now: string) {
  const pid = `orch-${genId()}`, b = batches[0], yCoord = coord(b.locationId);
  const transportModes = determineTransportModes(order, yCoord, custCoord);
  const lastMode = transportModes[transportModes.length - 1] || 'truck';

  const nodes: DispatchChainNode[] = [
    makeNode(pid, 1, 'product_silo', b.locationId, `${b.locationName}产品仓`,
      [{ name: b.productName, quantity: order.requiredQuantity, batchNo: b.batchNo, quality: b.quality }],
      [{ name: order.productName, quantity: order.requiredQuantity, quality: b.quality }],
      b.quality, b.quality,
      { plannedStartTime: now, plannedEndTime: addH(now, 4), remark: '洗选产品直发', relatedPlanType: 'inventory_lock', coordinate: yCoord }),
    makeNode(pid, 2, 'stockyard', 'yard-001', '塔山煤场',
      [{ name: order.productName, quantity: order.requiredQuantity, quality: b.quality }],
      [{ name: order.productName, quantity: order.requiredQuantity, quality: b.quality }],
      b.quality, b.quality,
      { plannedStartTime: addH(now, 4), plannedEndTime: addH(now, 8), coordinate: coord('yard-001') }),
    makeNode(pid, 3, 'customer', order.customerId, order.customerName,
      [{ name: order.productName, quantity: order.requiredQuantity, quality: b.quality }],
      [{ name: '到货确认', quantity: rnd(order.requiredQuantity * 0.995) }],
      b.quality, undefined,
      { plannedStartTime: addH(now, 8), plannedEndTime: addH(now, 48), coordinate: custCoord }),
  ];
  const links = [
    makeLink(pid, nodes[0].id, nodes[1].id, 'conveyor', order.requiredQuantity, addH(now, 4), addH(now, 4)),
    makeLink(pid, nodes[1].id, nodes[2].id, lastMode, order.requiredQuantity, addH(now, 8), addH(now, 48)),
  ];
  return mkPlan(order, pid, nodes, links, 'direct_inventory', 'low', '洗选产品充足，从产品仓直发');
}

function buildBlendingPlan(order: SalesOrder, batches: InventoryBatch[], blendResult: ReturnType<typeof calcBlending>, custCoord: GeoCoordinate, now: string, nodeData?: NodeData) {
  const pid = `orch-${genId()}`;
  const usedSources = blendResult.sources || [];
  const outQ = blendResult.outputQuality;
  const yCoord = coord(batches[0]?.locationId || 'yard-001');
  const transportModes = determineTransportModes(order, yCoord, custCoord);
  const lastMode = transportModes[transportModes.length - 1] || 'truck';

  // 使用实际参与配煤的批次
  const sourceBatches = batches.filter(b =>
    usedSources.some(s => s.batchNo === b.batchNo)
  );

  const nodes: DispatchChainNode[] = [];
  sourceBatches.forEach((b, i) => {
    const src = usedSources.find(s => s.batchNo === b.batchNo);
    nodes.push(makeNode(pid, i + 1, 'stockyard', b.locationId, b.locationName,
      [{ name: b.productName, quantity: src?.qty || 0, batchNo: b.batchNo, quality: b.quality }],
      [{ name: b.productName, quantity: src?.qty || 0, quality: b.quality }],
      b.quality, b.quality,
      { plannedStartTime: now, plannedEndTime: addH(now, 8), remark: `配煤源${i + 1}: ${b.batchNo}`, coordinate: coord(b.locationId) }));
  });

  const blendInM = usedSources.map(s => ({ name: s.batchNo, quantity: s.qty, quality: s.quality }));
  const blendCenter = nodeData ? nodeData.blendingCenters[0] : null;
  const blendId = blendCenter?.id || 'blend-001';
  const blendName = blendCenter?.name || '大同配煤中心';
  const blendCoord = blendCenter?.coordinate || coord('blend-001');
  const sourceCount = sourceBatches.length;

  nodes.push(makeNode(pid, sourceCount + 1, 'blending_center', blendId, blendName,
    blendInM, [{ name: order.productName, quantity: blendResult.outputQty, quality: outQ }],
    sourceBatches[0]?.quality, outQ,
    { plannedStartTime: addH(now, 8), plannedEndTime: addH(now, 20), yieldRate: 99.5, lossQuantity: rnd(blendResult.outputQty * 0.005), relatedPlanType: 'blending', remark: `配比: ${usedSources.map(s => `${s.batchNo} ${rnd((s.qty / blendResult.outputQty) * 100)}%`).join('+')}`, coordinate: blendCoord }));

  const outYard = nodeData ? nodeData.stockyards[0] : null;
  const outYardId = outYard?.id || 'yard-001';
  const outYardName = outYard?.name || '煤场';
  const outYardCoord = outYard?.coordinate || coord('yard-001');
  nodes.push(makeNode(pid, sourceCount + 2, 'stockyard', outYardId, outYardName,
    [{ name: order.productName, quantity: blendResult.outputQty, quality: outQ }],
    [{ name: order.productName, quantity: blendResult.outputQty, quality: outQ }],
    outQ, outQ, { plannedStartTime: addH(now, 20), plannedEndTime: addH(now, 24), coordinate: outYardCoord }));

  nodes.push(makeNode(pid, sourceCount + 3, 'customer', order.customerId, order.customerName,
    [{ name: order.productName, quantity: blendResult.outputQty, quality: outQ }],
    [{ name: '到货确认', quantity: rnd(blendResult.outputQty * 0.995) }],
    outQ, undefined, { plannedStartTime: addH(now, 24), plannedEndTime: addH(now, 72), coordinate: custCoord }));

  const links: DispatchChainLink[] = [];
  // 从各来源节点到配煤中心
  sourceBatches.forEach((b, i) => {
    const src = usedSources.find(s => s.batchNo === b.batchNo);
    links.push(makeLink(pid, nodes[i].id, nodes[sourceCount].id, 'truck', src?.qty || 0, addH(now, 8), addH(now, 12)));
  });
  // 配煤中心到煤场
  links.push(makeLink(pid, nodes[sourceCount].id, nodes[sourceCount + 1].id, 'conveyor', blendResult.outputQty, addH(now, 20), addH(now, 20)));
  // 煤场到客户
  links.push(makeLink(pid, nodes[sourceCount + 1].id, nodes[sourceCount + 2].id, lastMode, blendResult.outputQty, addH(now, 24), addH(now, 72)));

  return mkPlan(order, pid, nodes, links, 'blending_required', 'medium', `配煤: ${usedSources.map(s => `${s.batchNo}(${rnd((s.qty / blendResult.outputQty) * 100)}%)`).join('+')}，配后热值 ${outQ.calorificValue} kcal/kg`);
}

function buildWashingPlan(order: SalesOrder, rawBatches: InventoryBatch[], custCoord: GeoCoordinate, now: string, nodeData: NodeData) {
  const pid = `orch-${genId()}`;
  const rawBatch = rawBatches[0];
  const mine: any = nodeData.mines.find((m: any) => m.id === rawBatch.mineId) || nodeData.mines[0] || { id: 'mine-001', name: '矿井' };
  const plant: any = nodeData.washingPlants.find((p: any) => p.linkedRawCoalSiloIds?.some((id: string) => rawBatch.locationId === id)) || nodeData.washingPlants[0] || { id: 'wash-001', name: '选煤厂' };
  const yard: any = nodeData.stockyards.find((s: any) => s.linkedProductSiloIds?.length > 0) || nodeData.stockyards[0] || { id: 'yard-001', name: '煤场' };
  const mineCoord = mine.coordinate || coord(mine.id);
  const plantCoord = plant.coordinate || coord(plant.id);
  const yardCoord = yard.coordinate || coord(yard.id);
  const inputQty = Math.ceil(order.requiredQuantity / 0.55);
  const rawQ = rawBatch.quality;
  const wash = calcWashing(inputQty, rawQ);
  const cQty = wash.concentrate.qty, cQ = wash.concentrate.quality;
  const transportModes = determineTransportModes(order, yardCoord, custCoord);
  const lastMode = transportModes[transportModes.length - 1] || 'truck';

  const nodes: DispatchChainNode[] = [
    makeNode(pid, 1, 'mine', mine.id, mine.name,
      [{ name: '采掘工作面', quantity: inputQty }], [{ name: '原煤', quantity: inputQty, quality: rawQ }],
      undefined, rawQ, { plannedStartTime: now, plannedEndTime: addH(now, 24), coordinate: mineCoord }),
    makeNode(pid, 2, 'raw_coal_silo', `silo-rc-${mine.id}`, `${mine.name}原煤仓`,
      [{ name: '原煤', quantity: inputQty, quality: rawQ }], [{ name: '待入洗原煤', quantity: inputQty, quality: rawQ }],
      rawQ, rawQ, { plannedStartTime: addH(now, 24), plannedEndTime: addH(now, 28), coordinate: { longitude: mineCoord.longitude + 0.01, latitude: mineCoord.latitude } }),
    makeNode(pid, 3, 'washing_plant', plant.id, plant.name,
      [{ name: '原煤', quantity: inputQty, quality: rawQ }],
      [{ name: '精煤', quantity: cQty, quality: cQ }, { name: '中煤', quantity: wash.middling.qty }, { name: '煤泥', quantity: wash.slime.qty }, { name: '矸石', quantity: wash.gangue.qty }],
      rawQ, cQ, { plannedStartTime: addH(now, 28), plannedEndTime: addH(now, 52), yieldRate: rnd((cQty / inputQty) * 100), lossQuantity: wash.loss, relatedPlanType: 'washing', remark: `入洗 ${inputQty} 吨，精煤产率 ${rnd((cQty / inputQty) * 100)}%`, coordinate: plantCoord }),
    makeNode(pid, 4, 'product_silo', `silo-p-${plant.id}`, `${plant.name}产品仓`,
      [{ name: '精煤', quantity: cQty, quality: cQ }], [{ name: order.productName, quantity: cQty, quality: cQ }],
      cQ, cQ, { plannedStartTime: addH(now, 52), plannedEndTime: addH(now, 56), coordinate: { longitude: plantCoord.longitude + 0.005, latitude: plantCoord.latitude } }),
    makeNode(pid, 5, 'stockyard', yard.id, yard.name,
      [{ name: order.productName, quantity: cQty, quality: cQ }], [{ name: order.productName, quantity: cQty, quality: cQ }],
      cQ, cQ, { plannedStartTime: addH(now, 56), plannedEndTime: addH(now, 60), coordinate: yardCoord }),
    makeNode(pid, 6, 'customer', order.customerId, order.customerName,
      [{ name: order.productName, quantity: cQty, quality: cQ }], [{ name: '到货确认', quantity: rnd(cQty * 0.995) }],
      cQ, undefined, { plannedStartTime: addH(now, 60), plannedEndTime: addH(now, 108), coordinate: custCoord }),
  ];
  const links = [
    makeLink(pid, nodes[0].id, nodes[1].id, 'conveyor', inputQty, addH(now, 24), addH(now, 28)),
    makeLink(pid, nodes[1].id, nodes[2].id, 'conveyor', inputQty, addH(now, 28), addH(now, 28)),
    makeLink(pid, nodes[2].id, nodes[3].id, 'conveyor', cQty, addH(now, 52), addH(now, 52)),
    makeLink(pid, nodes[3].id, nodes[4].id, 'conveyor', cQty, addH(now, 56), addH(now, 56)),
    makeLink(pid, nodes[4].id, nodes[5].id, lastMode, cQty, addH(now, 60), addH(now, 108)),
  ];
  return mkPlan(order, pid, nodes, links, 'washing_required', 'medium', `原煤 ${inputQty} 吨 → 洗选精煤 ${cQty} 吨`);
}

function buildWashingBlendingPlan(order: SalesOrder, rawBatches: InventoryBatch[], blendResult: ReturnType<typeof calcBlending>, custCoord: GeoCoordinate, now: string, nodeData: NodeData) {
  const pid = `orch-${genId()}`;
  const rawBatch = rawBatches[0];
  const mine: any = nodeData.mines.find((m: any) => m.id === rawBatch.mineId) || nodeData.mines[0] || { id: 'mine-001', name: '矿井' };
  const plant: any = nodeData.washingPlants[0] || { id: 'wash-001', name: '选煤厂' };
  const yard: any = nodeData.stockyards[0] || { id: 'yard-001', name: '煤场' };
  const mineCoord = mine.coordinate || { longitude: 112.5, latitude: 37.8 };
  const plantCoord = plant.coordinate || { longitude: 112.3, latitude: 37.7 };
  const yardCoord = yard.coordinate || { longitude: 112.5, latitude: 37.7 };
  const blendCenter: any = nodeData.blendingCenters[0] || { id: 'blend-001', name: '配煤中心' };
  const blendCoord = blendCenter.coordinate || { longitude: 112.6, latitude: 37.78 };
  const inputQty = Math.ceil(order.requiredQuantity / 0.55);
  const rawQ = rawBatch.quality;
  const wash = calcWashing(inputQty, rawQ);
  const cQty = wash.concentrate.qty, cQ = wash.concentrate.quality;
  const outQ = blendResult.outputQuality;
  const transportModes = determineTransportModes(order, yardCoord, custCoord);
  const lastMode = transportModes[transportModes.length - 1] || 'truck';

  const nodes: DispatchChainNode[] = [
    makeNode(pid, 1, 'mine', mine.id, mine.name,
      [{ name: '采掘工作面', quantity: inputQty }], [{ name: '原煤', quantity: inputQty, quality: rawQ }],
      undefined, rawQ, { plannedStartTime: now, plannedEndTime: addH(now, 24), coordinate: mineCoord }),
    makeNode(pid, 2, 'raw_coal_silo', `silo-rc-${mine.id}`, `${mine.name}原煤仓`,
      [{ name: '原煤', quantity: inputQty, quality: rawQ }], [{ name: '待入洗原煤', quantity: inputQty, quality: rawQ }],
      rawQ, rawQ, { plannedStartTime: addH(now, 24), plannedEndTime: addH(now, 28), coordinate: { longitude: mineCoord.longitude + 0.01, latitude: mineCoord.latitude } }),
    makeNode(pid, 3, 'washing_plant', plant.id, plant.name,
      [{ name: '原煤', quantity: inputQty, quality: rawQ }],
      [{ name: '精煤', quantity: cQty, quality: cQ }, { name: '中煤', quantity: wash.middling.qty }, { name: '煤泥', quantity: wash.slime.qty }, { name: '矸石', quantity: wash.gangue.qty }],
      rawQ, cQ, { plannedStartTime: addH(now, 28), plannedEndTime: addH(now, 52), yieldRate: rnd((cQty / inputQty) * 100), lossQuantity: wash.loss, relatedPlanType: 'washing', coordinate: plantCoord }),
    makeNode(pid, 4, 'blending_center', blendCenter.id, blendCenter.name,
      [{ name: '精煤', quantity: cQty, quality: cQ }],
      [{ name: order.productName, quantity: rnd(cQty * 0.995), quality: outQ }],
      cQ, outQ,
      { plannedStartTime: addH(now, 52), plannedEndTime: addH(now, 64), yieldRate: 99.5, relatedPlanType: 'blending', remark: '洗后质量不满足，配煤调整', coordinate: blendCoord }),
    makeNode(pid, 5, 'product_silo', `silo-p-${plant.id}`, `${plant.name}产品仓`,
      [{ name: order.productName, quantity: rnd(cQty * 0.995), quality: outQ }],
      [{ name: order.productName, quantity: rnd(cQty * 0.995), quality: outQ }],
      outQ, outQ, { plannedStartTime: addH(now, 64), plannedEndTime: addH(now, 68), coordinate: { longitude: plantCoord.longitude + 0.005, latitude: plantCoord.latitude } }),
    makeNode(pid, 6, 'stockyard', yard.id, yard.name,
      [{ name: order.productName, quantity: rnd(cQty * 0.995), quality: outQ }],
      [{ name: order.productName, quantity: rnd(cQty * 0.995), quality: outQ }],
      outQ, outQ, { plannedStartTime: addH(now, 68), plannedEndTime: addH(now, 72), coordinate: yardCoord }),
    makeNode(pid, 7, 'customer', order.customerId, order.customerName,
      [{ name: order.productName, quantity: rnd(cQty * 0.995), quality: outQ }],
      [{ name: '到货确认', quantity: rnd(cQty * 0.99) }],
      outQ, undefined, { plannedStartTime: addH(now, 72), plannedEndTime: addH(now, 120), coordinate: custCoord }),
  ];
  const links = [
    makeLink(pid, nodes[0].id, nodes[1].id, 'conveyor', inputQty, addH(now, 24), addH(now, 28)),
    makeLink(pid, nodes[1].id, nodes[2].id, 'conveyor', inputQty, addH(now, 28), addH(now, 28)),
    makeLink(pid, nodes[2].id, nodes[3].id, 'conveyor', cQty, addH(now, 52), addH(now, 52)),
    makeLink(pid, nodes[3].id, nodes[4].id, 'conveyor', rnd(cQty * 0.995), addH(now, 64), addH(now, 64)),
    makeLink(pid, nodes[4].id, nodes[5].id, 'conveyor', rnd(cQty * 0.995), addH(now, 68), addH(now, 68)),
    makeLink(pid, nodes[5].id, nodes[6].id, lastMode, rnd(cQty * 0.995), addH(now, 72), addH(now, 120)),
  ];
  return mkPlan(order, pid, nodes, links, 'full_process', 'high', `原煤 ${inputQty} 吨 → 洗选精煤 ${cQty} 吨 → 配煤调整 → 客户`);
}

function buildFullProcessPlan(order: SalesOrder, custCoord: GeoCoordinate, now: string, nodeData: NodeData) {
  const pid = `orch-${genId()}`;
  const mine: any = nodeData.mines[0] || { id: 'mine-001', name: '矿井' };
  const plant: any = nodeData.washingPlants[0] || { id: 'wash-001', name: '选煤厂' };
  const yard: any = nodeData.stockyards[0] || { id: 'yard-001', name: '煤场' };
  const mineCoord = mine.coordinate || { longitude: 112.5, latitude: 37.8 };
  const plantCoord = plant.coordinate || { longitude: 112.3, latitude: 37.7 };
  const yardCoord = yard.coordinate || { longitude: 112.5, latitude: 37.7 };
  const blendCenter: any = nodeData.blendingCenters[0] || { id: 'blend-001', name: '配煤中心' };
  const blendCoord = blendCenter.coordinate || { longitude: 112.6, latitude: 37.78 };
  const inputQty = Math.ceil(order.requiredQuantity / 0.55);
  const rawQ: QualityMetrics = { calorificValue: 4200, ash: 28, sulfur: 0.9, totalMoisture: 10 };
  const wash = calcWashing(inputQty, rawQ);
  const cQty = wash.concentrate.qty, cQ = wash.concentrate.quality;
  const washCheck = qualityDiff(cQ, order.requiredQuality, order.productUsage);
  const transportModes = determineTransportModes(order, yardCoord, custCoord);
  const lastMode = transportModes[transportModes.length - 1] || 'truck';

  const nodes: DispatchChainNode[] = [
    makeNode(pid, 1, 'mine', mine.id, mine.name,
      [{ name: '采掘工作面', quantity: inputQty }], [{ name: '原煤', quantity: inputQty, quality: rawQ }],
      undefined, rawQ, { plannedStartTime: now, plannedEndTime: addH(now, 72), coordinate: mineCoord, remark: '矿井生产补充' }),
    makeNode(pid, 2, 'raw_coal_silo', `silo-rc-${mine.id}`, `${mine.name}原煤仓`,
      [{ name: '原煤', quantity: inputQty, quality: rawQ }], [{ name: '待入洗原煤', quantity: inputQty, quality: rawQ }],
      rawQ, rawQ, { plannedStartTime: addH(now, 72), plannedEndTime: addH(now, 76), coordinate: { longitude: mineCoord.longitude + 0.01, latitude: mineCoord.latitude } }),
    makeNode(pid, 3, 'washing_plant', plant.id, plant.name,
      [{ name: '原煤', quantity: inputQty, quality: rawQ }],
      [{ name: '精煤', quantity: cQty, quality: cQ }, { name: '中煤', quantity: wash.middling.qty }, { name: '煤泥', quantity: wash.slime.qty }, { name: '矸石', quantity: wash.gangue.qty }],
      rawQ, cQ, { plannedStartTime: addH(now, 76), plannedEndTime: addH(now, 100), yieldRate: rnd((cQty / inputQty) * 100), lossQuantity: wash.loss, relatedPlanType: 'washing', coordinate: plantCoord }),
  ];

  if (!washCheck.met && order.allowBlending !== false) {
    nodes.push(makeNode(pid, 4, 'blending_center', blendCenter.id, blendCenter.name,
      [{ name: '精煤', quantity: cQty, quality: cQ }],
      [{ name: order.productName, quantity: rnd(cQty * 0.995), quality: order.requiredQuality }],
      cQ, order.requiredQuality,
      { plannedStartTime: addH(now, 100), plannedEndTime: addH(now, 112), yieldRate: 99.5, relatedPlanType: 'blending', remark: '洗后质量不满足，需配煤调整', coordinate: blendCoord }));
    nodes.push(makeNode(pid, 5, 'product_silo', `silo-p-${plant.id}`, `${plant.name}产品仓`,
      [{ name: order.productName, quantity: rnd(cQty * 0.995), quality: order.requiredQuality }],
      [{ name: order.productName, quantity: rnd(cQty * 0.995), quality: order.requiredQuality }],
      order.requiredQuality, order.requiredQuality,
      { plannedStartTime: addH(now, 112), plannedEndTime: addH(now, 116), coordinate: { longitude: plantCoord.longitude + 0.005, latitude: plantCoord.latitude } }));
    nodes.push(makeNode(pid, 6, 'stockyard', yard.id, yard.name,
      [{ name: order.productName, quantity: rnd(cQty * 0.995), quality: order.requiredQuality }],
      [{ name: order.productName, quantity: rnd(cQty * 0.995), quality: order.requiredQuality }],
      order.requiredQuality, order.requiredQuality,
      { plannedStartTime: addH(now, 116), plannedEndTime: addH(now, 120), coordinate: yardCoord }));
    nodes.push(makeNode(pid, 7, 'customer', order.customerId, order.customerName,
      [{ name: order.productName, quantity: rnd(cQty * 0.995), quality: order.requiredQuality }],
      [{ name: '到货确认', quantity: rnd(cQty * 0.99) }],
      order.requiredQuality, undefined,
      { plannedStartTime: addH(now, 120), plannedEndTime: addH(now, 168), coordinate: custCoord }));
  } else {
    nodes.push(makeNode(pid, 4, 'product_silo', `silo-p-${plant.id}`, `${plant.name}产品仓`,
      [{ name: '精煤', quantity: cQty, quality: cQ }], [{ name: order.productName, quantity: cQty, quality: cQ }],
      cQ, cQ, { plannedStartTime: addH(now, 100), plannedEndTime: addH(now, 104), coordinate: { longitude: plantCoord.longitude + 0.005, latitude: plantCoord.latitude } }));
    nodes.push(makeNode(pid, 5, 'stockyard', yard.id, yard.name,
      [{ name: order.productName, quantity: cQty, quality: cQ }], [{ name: order.productName, quantity: cQty, quality: cQ }],
      cQ, cQ, { plannedStartTime: addH(now, 104), plannedEndTime: addH(now, 108), coordinate: yardCoord }));
    nodes.push(makeNode(pid, 6, 'customer', order.customerId, order.customerName,
      [{ name: order.productName, quantity: cQty, quality: cQ }], [{ name: '到货确认', quantity: rnd(cQty * 0.995) }],
      cQ, undefined, { plannedStartTime: addH(now, 108), plannedEndTime: addH(now, 168), coordinate: custCoord }));
  }

  const links: DispatchChainLink[] = [
    makeLink(pid, nodes[0].id, nodes[1].id, 'conveyor', inputQty, addH(now, 72), addH(now, 76)),
    makeLink(pid, nodes[1].id, nodes[2].id, 'conveyor', inputQty, addH(now, 76), addH(now, 76)),
  ];
  for (let i = 3; i < nodes.length - 1; i++) {
    const from = nodes[i], to = nodes[i + 1];
    const mode = i === nodes.length - 2 ? lastMode : 'conveyor' as ChainLinkTransportMode;
    links.push(makeLink(pid, from.id, to.id, mode, to.plannedInputQuantity, from.plannedEndTime, to.plannedStartTime));
  }

  const remark = !washCheck.met
    ? `全流程: ${mine.name} → ${plant.name} → 配煤中心 → ${yard.name} → 客户（洗后需配煤调整）`
    : `全流程: ${mine.name} → ${plant.name} → ${yard.name} → 客户`;
  return mkPlan(order, pid, nodes, links, 'full_process', 'high', remark);
}
