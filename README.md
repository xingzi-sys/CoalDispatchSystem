# 煤炭产品全流程调度系统 - 一期MVP

## 项目简介

煤炭产品全流程调度管理系统的一期MVP版本，实现从销售订单创建到资源匹配、库存锁定、发运计划、发运执行、到货确认的核心调度闭环。

## 技术栈

- **前端**: React 18 + TypeScript + Vite + Ant Design 5.x + ECharts
- **Mock服务**: json-server
- **包管理器**: npm

## 项目结构

```
CoalDispatchSystem/
├── frontend/                    # 前端项目
│   ├── src/
│   │   ├── app/                # 应用配置
│   │   ├── components/         # 公共组件
│   │   │   └── layout/        # 布局组件
│   │   ├── features/          # 业务模块
│   │   │   ├── dashboard/     # 调度驾驶舱
│   │   │   ├── sales/         # 销售订单
│   │   │   ├── inventory/     # 库存煤质
│   │   │   ├── matching/      # 资源匹配
│   │   │   ├── shipment/      # 发运调度
│   │   │   ├── exceptions/    # 异常预警
│   │   │   └── commands/      # 调度指令
│   │   ├── services/          # API服务
│   │   ├── types/             # TypeScript类型
│   │   └── utils/             # 工具函数
│   └── package.json
│
├── mock-server/                 # Mock后端服务
│   ├── db.json                 # 数据文件
│   └── package.json
│
└── README.md
```

## 快速开始

### 1. 安装依赖

```bash
# 安装前端依赖
cd frontend
npm install

# 安装Mock服务依赖
cd ../mock-server
npm install
```

### 2. 启动服务

```bash
# 启动Mock服务（端口3001）
cd mock-server
npm start

# 新开一个终端，启动前端服务（端口5173）
cd frontend
npm run dev
```

### 3. 访问应用

- 前端应用: http://localhost:5173
- Mock API: http://localhost:3001

## 功能模块

### 1. 调度驾驶舱
- 核心指标卡片（生产完成率、订单、库存、发运、异常）
- 生产完成率趋势图表（近7天）
- 订单状态分布图表
- 库存状态分布图表
- 发运状态分布图表
- 最近订单列表
- 紧急异常列表

### 1.5 全流程地图（新增）
- 中国地图展示煤炭全流程
- 矿井、选煤厂、煤场、客户节点标注
- 运输路线动画（汽运/铁运/水运）
- 节点详情交互（点击查看详情）
- 实时数据叠加显示
- 运输统计面板

### 2. 生产调度管理
- 生产计划列表（日/周/月计划）
- 实际产量记录（按班次统计）
- 生产完成率统计
- 煤质指标跟踪

### 3. 洗选加工调度
- 洗选计划列表
- 洗选产出记录（精煤、中煤、末煤、煤泥、矸石）
- 产出率统计
- 煤质指标跟踪

### 4. 库存煤质管理
- 库存批次列表
- 煤质指标展示
- 库存状态统计（可售、锁定、冻结）

### 5. 销售订单管理
- 订单列表（支持筛选、分页）
- 订单详情（基本信息、煤质要求、履约进度）
- 关联匹配方案和发运计划

### 6. 资源匹配
- 订单需求摘要
- 推荐库存列表
- 煤质偏差展示
- 匹配方案确认
- 库存锁定

### 7. 发运调度
- 发运计划列表
- 状态流转（已计划→装车中→在途→已到货→已完成）
- 运输方式筛选（汽运、铁运、水运）

### 8. 异常预警中心
- 异常列表
- 异常等级筛选（一级~四级）
- 新建异常
- 异常分派

### 9. 调度指令中心
- 指令列表
- 指令反馈
- 状态跟踪（草稿→已下发→处理中→已完成）

### 10. 调度日报
- 日报列表
- 日报详情（生产、库存、销售、发运、异常汇总）
- 今日要点、存在问题、建议措施

### 11. 基础数据管理
- 矿井管理
- 客户管理
- 煤炭产品管理
- 煤场管理

## 核心调度闭环流程

```
销售订单(待匹配)
    ↓
资源匹配 → 确认匹配方案 → 库存锁定
    ↓
订单状态更新为"已匹配"
    ↓
生成发运计划
    ↓
发运状态流转：已计划 → 装车中 → 在途 → 已到货 → 已完成
    ↓
订单状态同步更新
    ↓
订单完成
```

## Mock数据

Mock数据包含以下内容：
- 5个矿井
- 2个选煤厂
- 4个煤场
- 6类煤炭产品
- 10个客户
- 15个库存批次
- 15个销售订单
- 5个发运计划
- 6个异常事件
- 3条调度指令
- 10个生产计划
- 5个实际产量记录
- 5个洗选计划
- 5个洗选产出记录
- 2份调度日报

## API接口

### 生产相关
- `GET /productionPlans` - 获取生产计划列表
- `POST /productionPlans` - 创建生产计划
- `GET /productionActuals` - 获取实际产量记录
- `POST /productionActuals` - 上报实际产量

### 洗选相关
- `GET /washingPlans` - 获取洗选计划列表
- `POST /washingPlans` - 创建洗选计划
- `GET /washingOutputs` - 获取洗选产出记录
- `POST /washingOutputs` - 记录洗选产出

### 库存相关
- `GET /inventoryBatches` - 获取库存列表
- `PATCH /inventoryBatches/:id` - 更新库存

### 订单相关
- `GET /salesOrders` - 获取订单列表
- `GET /salesOrders/:id` - 获取订单详情
- `PATCH /salesOrders/:id` - 更新订单

### 匹配相关
- `GET /matchPlans` - 获取匹配方案
- `POST /matchPlans` - 创建匹配方案

### 发运相关
- `GET /shipmentPlans` - 获取发运计划
- `POST /shipmentPlans` - 创建发运计划
- `PATCH /shipmentPlans/:id` - 更新发运计划

### 异常相关
- `GET /exceptions` - 获取异常列表
- `POST /exceptions` - 创建异常

### 指令相关
- `GET /commands` - 获取指令列表
- `GET /commandFeedbacks` - 获取指令反馈
- `POST /commandFeedbacks` - 提交反馈

### 日报相关
- `GET /dispatchDailyReports` - 获取调度日报列表

### 基础数据相关
- `GET /mines` - 获取矿井列表
- `GET /customers` - 获取客户列表
- `GET /coalProducts` - 获取产品列表
- `GET /stockyards` - 获取煤场列表

## 后续扩展

二期扩展方向：
- 订单资源自动匹配规则
- 煤质匹配规则引擎
- 可售资源自动推荐
- 发运计划自动推荐
- 库存安全水位预警
- 订单履约风险预警
- 运力不足预警

三期扩展方向：
- 销售需求预测
- 产量预测
- 智能配煤优化
- 运力优化
- 多目标调度优化
- 异常自动重排
- 调度方案仿真
- 移动端适配

## 注意事项

1. 本项目使用Mock数据，不连接真实后端
2. 数据存储在 `mock-server/db.json` 文件中
3. 修改Mock数据后需要重启json-server
4. 前端默认端口5173，Mock服务默认端口3001
