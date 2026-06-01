import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import apiClient from '../services/api';
import type {
  SalesOrder,
  InventoryBatch,
  ShipmentPlan,
  ExceptionEvent,
  ProductionPlan,
} from '../types/domain';

interface DashboardState {
  salesOrders: SalesOrder[];
  inventoryBatches: InventoryBatch[];
  shipmentPlans: ShipmentPlan[];
  exceptions: ExceptionEvent[];
  productionPlans: ProductionPlan[];

  loading: boolean;
  error: string | null;

  stats: {
    productionCompletionRate: number;
    totalOrders: number;
    availableInventory: number;
    inTransitShipments: number;
    unprocessedExceptions: number;
    orderFulfillmentRate: number;
    inventoryAvailabilityRate: number;
    exceptionProcessingRate: number;
  };

  setSalesOrders: (orders: SalesOrder[]) => void;
  setInventoryBatches: (batches: InventoryBatch[]) => void;
  setShipmentPlans: (plans: ShipmentPlan[]) => void;
  setExceptions: (exceptions: ExceptionEvent[]) => void;
  setProductionPlans: (plans: ProductionPlan[]) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  updateStats: () => void;
  fetchDashboardData: () => Promise<void>;
}

export const useDashboardStore = create<DashboardState>()(
  devtools(
    (set, get) => ({
      salesOrders: [],
      inventoryBatches: [],
      shipmentPlans: [],
      exceptions: [],
      productionPlans: [],
      loading: false,
      error: null,
      stats: {
        productionCompletionRate: 0,
        totalOrders: 0,
        availableInventory: 0,
        inTransitShipments: 0,
        unprocessedExceptions: 0,
        orderFulfillmentRate: 0,
        inventoryAvailabilityRate: 0,
        exceptionProcessingRate: 0,
      },

      setSalesOrders: (orders) => set({ salesOrders: orders }),
      setInventoryBatches: (batches) => set({ inventoryBatches: batches }),
      setShipmentPlans: (plans) => set({ shipmentPlans: plans }),
      setExceptions: (exceptions) => set({ exceptions }),
      setProductionPlans: (plans) => set({ productionPlans: plans }),
      setLoading: (loading) => set({ loading }),
      setError: (error) => set({ error }),

      updateStats: () => {
        const state = get();
        const { salesOrders, inventoryBatches, shipmentPlans, exceptions, productionPlans } = state;

        const totalPlanned = productionPlans.reduce((sum, p) => sum + p.plannedQuantity, 0);
        const totalActual = productionPlans.reduce((sum, p) => sum + p.actualQuantity, 0);
        const productionCompletionRate = totalPlanned > 0 ? (totalActual / totalPlanned) * 100 : 0;

        const totalOrders = salesOrders.length;
        const completedOrders = salesOrders.filter((o) => o.status === 'completed').length;
        const orderFulfillmentRate = totalOrders > 0 ? (completedOrders / totalOrders) * 100 : 0;

        const availableBatches = inventoryBatches.filter((b) => b.status === 'available');
        const availableInventory = availableBatches.reduce((sum, b) => sum + b.availableQuantity, 0);
        const totalInventory = inventoryBatches.reduce((sum, b) => sum + b.quantity, 0);
        const inventoryAvailabilityRate =
          totalInventory > 0 ? (availableInventory / totalInventory) * 100 : 0;

        const inTransitShipments = shipmentPlans.filter((s) => s.status === 'in_transit').length;

        const unprocessedExceptions = exceptions.filter(
          (e) => e.status === 'new' || e.status === 'assigned' || e.status === 'processing'
        ).length;
        const totalExceptions = exceptions.length;
        const resolvedExceptions = exceptions.filter(
          (e) => e.status === 'resolved' || e.status === 'closed'
        ).length;
        const exceptionProcessingRate =
          totalExceptions > 0 ? (resolvedExceptions / totalExceptions) * 100 : 0;

        set({
          stats: {
            productionCompletionRate,
            totalOrders,
            availableInventory,
            inTransitShipments,
            unprocessedExceptions,
            orderFulfillmentRate,
            inventoryAvailabilityRate,
            exceptionProcessingRate,
          },
        });
      },

      fetchDashboardData: async () => {
        set({ loading: true, error: null });
        try {
          const [salesOrders, inventoryBatches, shipmentPlans, exceptions, productionPlans] =
            await Promise.all([
              apiClient.get<SalesOrder[]>('/salesOrders'),
              apiClient.get<InventoryBatch[]>('/inventoryBatches'),
              apiClient.get<ShipmentPlan[]>('/shipmentPlans'),
              apiClient.get<ExceptionEvent[]>('/exceptions'),
              apiClient.get<ProductionPlan[]>('/productionPlans'),
            ]);

          set({
            salesOrders,
            inventoryBatches,
            shipmentPlans,
            exceptions,
            productionPlans,
            loading: false,
          });

          get().updateStats();
        } catch (error) {
          set({
            error: error instanceof Error ? error.message : '获取数据失败',
            loading: false,
          });
        }
      },
    }),
    {
      name: 'coal-dispatch-dashboard-store',
    }
  )
);