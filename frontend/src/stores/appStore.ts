import { create } from 'zustand';
import { devtools } from 'zustand/middleware';

interface AppState {
  // 全局加载状态
  globalLoading: boolean;
  setGlobalLoading: (loading: boolean) => void;

  // 侧边栏状态
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebar: () => void;

  // 当前选中的菜单项
  selectedMenuKey: string;
  setSelectedMenuKey: (key: string) => void;

  // 用户信息
  currentUser: {
    name: string;
    role: string;
    avatar?: string;
  } | null;
  setCurrentUser: (user: AppState['currentUser']) => void;

  // 通知数量
  notificationCount: number;
  setNotificationCount: (count: number) => void;
  incrementNotificationCount: () => void;
  decrementNotificationCount: () => void;

  // 主题设置
  theme: 'light' | 'dark';
  setTheme: (theme: 'light' | 'dark') => void;
}

export const useAppStore = create<AppState>()(
  devtools(
    (set) => ({
      // 全局加载状态
      globalLoading: false,
      setGlobalLoading: (loading) => set({ globalLoading: loading }),

      // 侧边栏状态
      sidebarCollapsed: false,
      setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
      toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),

      // 当前选中的菜单项
      selectedMenuKey: '/dashboard',
      setSelectedMenuKey: (key) => set({ selectedMenuKey: key }),

      // 用户信息
      currentUser: {
        name: '管理员',
        role: '调度员',
        avatar: undefined,
      },
      setCurrentUser: (user) => set({ currentUser: user }),

      // 通知数量
      notificationCount: 0,
      setNotificationCount: (count) => set({ notificationCount: count }),
      incrementNotificationCount: () =>
        set((state) => ({ notificationCount: state.notificationCount + 1 })),
      decrementNotificationCount: () =>
        set((state) => ({
          notificationCount: Math.max(0, state.notificationCount - 1),
        })),

      // 主题设置
      theme: 'light',
      setTheme: (theme) => set({ theme }),
    }),
    {
      name: 'coal-dispatch-app-store',
    }
  )
);
