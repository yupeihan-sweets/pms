# 数据库设计文档

## 一、数据库概述

- **数据库类型**: SQLite (轻量级，适合自家使用)
- **字符集**: UTF-8
- **命名规范**: 小写字母 + 下划线
- **数据库文件**: `pms.db` (存储在项目根目录或指定目录)

## 二、核心表结构设计（简化版）

### 2.1 房间模块

#### room_types (房型表)
```sql
- id: INTEGER PRIMARY KEY AUTOINCREMENT
- name: TEXT NOT NULL (标准间、豪华间、套房等)
- base_price: REAL (基础价格)
- created_at: TEXT
```

#### rooms (房间表)
```sql
- id: INTEGER PRIMARY KEY AUTOINCREMENT
- room_number: TEXT UNIQUE NOT NULL (房间号)
- room_type_id: INTEGER REFERENCES room_types(id)
- price: REAL (当前价格)
- status: TEXT (空闲、已入住、已预订、维护中)
- created_at: TEXT
```

### 2.2 订单模块（包含客户信息和入住退房信息）

#### orders (订单表)
```sql
- id: INTEGER PRIMARY KEY AUTOINCREMENT
- order_number: TEXT UNIQUE NOT NULL (订单号)
- customer_name: TEXT NOT NULL (客户姓名)
- customer_phone: TEXT (客户电话，可选)
- customer_notes: TEXT (客户备注)
- room_id: INTEGER REFERENCES rooms(id)
- check_in_date: TEXT NOT NULL (日期，格式: YYYY-MM-DD)
- check_out_date: TEXT NOT NULL (日期，格式: YYYY-MM-DD)
- room_price: REAL (房间单价)
- total_amount: REAL (订单总金额)
- paid_amount: REAL DEFAULT 0 (已支付金额)
- deposit: REAL DEFAULT 0 (押金)
- status: TEXT (已确认、已入住、已退房、已取消)
- payment_method: TEXT (现金、网上预订、支付宝、微信)
- actual_check_in_time: TEXT (实际入住时间，可选)
- actual_check_out_time: TEXT (实际退房时间，可选)
- notes: TEXT (订单备注)
- created_at: TEXT
- updated_at: TEXT
```

## 三、索引设计

### 3.1 主要索引
- `rooms.room_number` - UNIQUE INDEX
- `rooms.status` - INDEX
- `orders.order_number` - UNIQUE INDEX
- `orders.customer_phone` - INDEX (用于按电话查询)
- `orders.room_id` - INDEX
- `orders.status` - INDEX
- `orders.check_in_date` - INDEX
- `orders.check_out_date` - INDEX

## 四、数据关系图

```
room_types ── rooms ── orders
```

**说明**: 
- 订单表包含所有信息（客户信息、预订、入住、退房、支付）
- 无需单独的客户表、入住退房表和支付记录表

## 五、数据字典

### 5.1 订单状态 (orders.status)
- `confirmed` - 已确认（已预订）
- `checked_in` - 已入住
- `checked_out` - 已退房
- `cancelled` - 已取消

### 5.2 房间状态 (rooms.status)
- `available` - 空闲
- `occupied` - 已入住
- `reserved` - 已预订
- `maintenance` - 维护中

### 5.3 支付方式 (orders.payment_method)
- `cash` - 现金
- `card` - 网上预订
- `alipay` - 支付宝
- `wechat` - 微信

## 六、SQLite 使用说明

### 6.1 SQLite 特点
- 轻量级，无需单独服务器
- 单文件数据库，便于备份
- 适合小型应用和自家使用
- 支持大部分标准SQL语法

### 6.2 数据类型映射
- `INTEGER` - 整数
- `REAL` - 浮点数（对应 DECIMAL）
- `TEXT` - 文本（对应 VARCHAR/TEXT）
- `DATETIME` - 日期时间（存储为TEXT，ISO8601格式）
- `BOOLEAN` - 布尔值（存储为INTEGER，0或1）

### 6.3 备份策略
- 定期复制 `pms.db` 文件到备份目录
- 建议每日或每周备份一次
- 保留最近30天的备份文件

## 七、简化说明

### 7.1 简化内容
1. **合并表**: 
   - 客户信息直接记录在订单表中（customer_name, customer_phone, customer_notes）
   - 入住退房信息直接记录在订单表中，无需单独的 check_ins 和 check_outs 表
   - 支付信息直接记录在订单表中，无需单独的支付记录表
2. **简化字段**: 移除了不常用的字段（如房型的详细描述、图片、设施等）
3. **移除系统设置表**: 系统配置可以用配置文件或环境变量
4. **最终只有3个表**: room_types, rooms, orders

### 7.2 保留的核心功能
- 房间和房型管理
- 订单管理（包含客户信息、预订、入住、退房、支付全流程）

### 7.3 注意事项
- 客户信息存储在订单表中，同一客户多次预订会有重复记录
- 如需查询客户历史订单，可通过 customer_phone 或 customer_name 查询
- 适合自家使用的小型系统，无需复杂的客户管理功能
