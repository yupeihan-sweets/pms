# 酒店后台管理系统 (PMS - Property Management System)

## 项目简介

这是一个功能完善的酒店后台管理系统，用于管理酒店的日常运营，包括房间管理、订单处理、客户管理、财务统计等核心功能。

## 项目文档

- [项目规划文档](./PROJECT_PLAN.md) - 详细的项目规划、功能模块、技术栈选择
- [数据库设计文档](./DATABASE_DESIGN.md) - 完整的数据库表结构设计

## 快速开始

### 前置要求

- Node.js >= 18.0.0
- Python >= 3.9
- npm/pnpm
- pip

### 安装步骤

```bash
# 克隆项目
git clone <repository-url>
cd pms

# 安装前端依赖
cd frontend
npm install  # 或 pnpm install

# 安装后端依赖
cd ../backend
pip install -r requirements.txt

# 初始化数据库（创建表结构）
python init_db.py
```

### 启动方式

**需要同时启动前端和后端服务（两个终端窗口）**

#### 方式一：手动启动（推荐）

**终端1：启动后端服务**
```bash
cd backend
uvicorn main:app --reload
```
后端服务将在 `http://localhost:8000` 启动

**终端2：启动前端服务**
```bash
cd frontend
npm run dev  # 或 pnpm dev
```
前端服务将在 `http://localhost:5173` 启动

#### 访问地址

- **前端界面**: http://localhost:5173
- **后端API文档**: http://localhost:8000/docs (Swagger UI)
- **后端健康检查**: http://localhost:8000/api/health

#### 注意事项

- 前端通过 Vite 代理访问后端 API（`/api` 路径会自动代理到 `http://localhost:8000/api`）
- 后端已配置 CORS，允许前端跨域访问
- 数据库文件 `pms.db` 位于项目根目录

## 项目结构

```
pms/
├── frontend/          # React + TypeScript 前端
├── backend/           # Python + FastAPI 后端
├── pms.db             # SQLite 数据库文件
├── docs/              # 项目文档
└── README.md          # 项目说明
```

## 核心功能

### 1. 仪表盘 (Dashboard)
- ✅ 今日数据概览（入住率、订单数、收入）
- ✅ 房间状态总览（正常、维修中）
- ✅ 收入趋势图表（最近7天）
- ✅ 快捷操作入口

### 2. 房间管理
- ✅ 房间信息管理（房间号、房型、价格）
- ✅ 房间状态管理（正常、维修中）
- ✅ 房型管理（标准间、豪华间、套房等）
- ✅ 房间列表展示（支持搜索、筛选）

### 3. 订单管理
- ✅ **日历视图** - 按月展示订单，支持拖拽调整日期
- ✅ 订单列表（支持状态筛选、日期范围筛选）
- ✅ 订单创建（手动创建预订/入住）
- ✅ 订单编辑（修改订单信息）
- ✅ 订单状态管理（已确认、已入住、已退房、已取消）
- ✅ 办理入住/退房（支持提前退房、续住、换房）
- ✅ 客户查询（按姓名模糊查询历史订单）
- ✅ 日期冲突检查（同一天同一房间不能重复预定）

### 4. 财务管理
- ✅ 财务概览（今日/本月/本年收入）
- ✅ 收入统计（按日/月/年统计，支持筛选）
- ✅ 财务报表（订单明细，按入住时间倒序）
- ✅ 支付状态统计（已支付/未支付）

### 5. 客户管理
- ✅ 客户信息记录（姓名、电话、备注）
- ✅ 按客户姓名查询历史订单（模糊查询）

> 注：这是一个简化版系统，适合自家使用，无需登录认证

## 技术栈

### 前端
- React 18 + TypeScript
- Ant Design
- React Context (状态管理)
- Vite
- react-dnd (拖拽功能)

### 后端
- Python + FastAPI
- SQLite (直接使用 Python 标准库 sqlite3)

## 开发计划

详见 [项目规划文档](./PROJECT_PLAN.md) 中的开发计划部分。

## 贡献指南

1. Fork 本项目
2. 创建特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 开启 Pull Request

## 许可证

MIT License

## 联系方式

如有问题或建议，请提交 Issue 或联系项目维护者。
