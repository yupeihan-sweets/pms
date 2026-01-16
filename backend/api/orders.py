from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Optional
import db
import uuid
from datetime import datetime

router = APIRouter()


class OrderCreate(BaseModel):
    customer_name: str
    customer_phone: Optional[str] = None
    customer_notes: Optional[str] = None
    room_id: int
    check_in_date: str
    check_out_date: str
    room_price: float
    deposit: float = 0
    payment_method: str = 'cash'
    notes: Optional[str] = None


class OrderUpdate(BaseModel):
    customer_name: Optional[str] = None
    customer_phone: Optional[str] = None
    customer_notes: Optional[str] = None
    room_id: Optional[int] = None
    check_in_date: Optional[str] = None
    check_out_date: Optional[str] = None
    room_price: Optional[float] = None
    total_amount: Optional[float] = None
    deposit: Optional[float] = None
    status: Optional[str] = None
    payment_method: Optional[str] = None
    notes: Optional[str] = None


class OrderResponse(BaseModel):
    id: int
    order_number: str
    customer_name: str
    customer_phone: Optional[str]
    customer_notes: Optional[str]
    room_id: int
    check_in_date: str
    check_out_date: str
    room_price: float
    total_amount: float
    paid_amount: float
    deposit: float
    status: str
    payment_method: str
    actual_check_in_time: Optional[str]
    actual_check_out_time: Optional[str]
    notes: Optional[str]
    created_at: str
    updated_at: str


def generate_order_number() -> str:
    """生成订单号"""
    return f"ORD{datetime.now().strftime('%Y%m%d%H%M%S')}{uuid.uuid4().hex[:6].upper()}"


def calculate_total_amount(room_price: float, check_in_date: str, check_out_date: str) -> float:
    """计算订单总金额"""
    from datetime import datetime
    check_in = datetime.strptime(check_in_date, '%Y-%m-%d')
    check_out = datetime.strptime(check_out_date, '%Y-%m-%d')
    nights = (check_out - check_in).days
    return room_price * nights


def check_date_conflict(room_id: int, check_in_date: str, check_out_date: str, exclude_order_id: Optional[int] = None) -> Optional[dict]:
    """检查房间在指定日期范围内是否有冲突订单
    原则：同一天同一房间不能被定1次以上
    但退房日当天可以入住新客人（例如：1/14～1/17退房，1/17可以入住新客人）
    返回冲突的订单信息，如果没有冲突则返回None
    """
    # 查询该房间在指定日期范围内已有订单（只检查预定和入住状态的订单）
    # 冲突条件：新订单的入住日期 < 已有订单的退房日期 AND 新订单的退房日期 > 已有订单的入住日期
    # 注意：已有订单的退房日期当天可以入住新客人，所以使用 < 而不是 <=
    query = """SELECT * FROM orders 
               WHERE room_id = ? 
               AND status IN ('confirmed', 'checked_in')
               AND check_in_date < ? 
               AND check_out_date > ?"""
    params = [room_id, check_out_date, check_in_date]
    
    if exclude_order_id:
        query += " AND id != ?"
        params.append(exclude_order_id)
    
    conflicting_orders = db.execute_query(query, tuple(params))
    
    if conflicting_orders:
        # 返回第一个冲突的订单信息
        conflict_order = conflicting_orders[0]
        return {
            'order_number': conflict_order['order_number'],
            'check_in_date': conflict_order['check_in_date'],
            'check_out_date': conflict_order['check_out_date'],
            'status': conflict_order['status']
        }
    return None


@router.get("", response_model=List[OrderResponse])
def get_orders(
    status: Optional[str] = None,
    room_id: Optional[int] = None,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None
):
    """获取订单列表"""
    query = "SELECT * FROM orders WHERE 1=1"
    params = []
    
    if status:
        query += " AND status = ?"
        params.append(status)
    if room_id:
        query += " AND room_id = ?"
        params.append(room_id)
    if start_date:
        query += " AND check_in_date >= ?"
        params.append(start_date)
    if end_date:
        query += " AND check_out_date <= ?"
        params.append(end_date)
    
    query += " ORDER BY created_at DESC"
    return db.execute_query(query, tuple(params))


@router.get("/{order_id}", response_model=OrderResponse)
def get_order(order_id: int):
    """获取单个订单"""
    query = "SELECT * FROM orders WHERE id = ?"
    result = db.execute_query(query, (order_id,))
    if not result:
        raise HTTPException(status_code=404, detail="订单不存在")
    return result[0]


@router.post("", response_model=OrderResponse)
def create_order(order: OrderCreate):
    """创建订单"""
    # 检查日期冲突
    conflict = check_date_conflict(order.room_id, order.check_in_date, order.check_out_date)
    if conflict:
        status_text = '已入住' if conflict['status'] == 'checked_in' else '已预定'
        raise HTTPException(
            status_code=400,
            detail=f"该房间在 {conflict['check_in_date']} 至 {conflict['check_out_date']} 期间已有{status_text}订单（订单号：{conflict['order_number']}），无法重复预定"
        )
    
    order_number = generate_order_number()
    total_amount = calculate_total_amount(order.room_price, order.check_in_date, order.check_out_date)
    
    query = """INSERT INTO orders 
               (order_number, customer_name, customer_phone, customer_notes, room_id,
                check_in_date, check_out_date, room_price, total_amount, deposit,
                payment_method, notes, status)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'confirmed')"""
    
    params = (
        order_number, order.customer_name, order.customer_phone, order.customer_notes,
        order.room_id, order.check_in_date, order.check_out_date, order.room_price,
        total_amount, order.deposit, order.payment_method, order.notes
    )
    
    order_id = db.execute_insert(query, params)
    
    return get_order(order_id)


@router.put("/{order_id}", response_model=OrderResponse)
def update_order(order_id: int, order: OrderUpdate):
    """更新订单"""
    # 获取原订单信息
    old_order = get_order(order_id)
    old_room_id = old_order['room_id']
    
    # 构建更新语句
    updates = []
    params = []
    
    if order.customer_name is not None:
        updates.append("customer_name = ?")
        params.append(order.customer_name)
    if order.customer_phone is not None:
        updates.append("customer_phone = ?")
        params.append(order.customer_phone)
    if order.customer_notes is not None:
        updates.append("customer_notes = ?")
        params.append(order.customer_notes)
    
    # 如果换房
    if order.room_id is not None and order.room_id != old_room_id:
        updates.append("room_id = ?")
        params.append(order.room_id)
    elif order.room_id is not None:
        updates.append("room_id = ?")
        params.append(order.room_id)
    
    check_in_date = order.check_in_date if order.check_in_date else old_order['check_in_date']
    check_out_date = order.check_out_date if order.check_out_date else old_order['check_out_date']
    room_price = order.room_price if order.room_price is not None else old_order['room_price']
    
    # 确定要检查的房间ID（如果换房则用新房间，否则用原房间）
    check_room_id = order.room_id if order.room_id is not None else old_room_id
    
    # 如果房间或日期有变化，需要检查日期冲突
    if (order.room_id is not None and order.room_id != old_room_id) or \
       order.check_in_date is not None or order.check_out_date is not None:
        conflict = check_date_conflict(check_room_id, check_in_date, check_out_date, exclude_order_id=order_id)
        if conflict:
            status_text = '已入住' if conflict['status'] == 'checked_in' else '已预定'
            raise HTTPException(
                status_code=400,
                detail=f"该房间在 {conflict['check_in_date']} 至 {conflict['check_out_date']} 期间已有{status_text}订单（订单号：{conflict['order_number']}），无法重复预定"
            )
    
    if order.check_in_date is not None:
        updates.append("check_in_date = ?")
        params.append(order.check_in_date)
    if order.check_out_date is not None:
        updates.append("check_out_date = ?")
        params.append(order.check_out_date)
    if order.room_price is not None:
        updates.append("room_price = ?")
        params.append(order.room_price)
    
    # 如果直接指定了总金额，使用指定的总金额
    if order.total_amount is not None:
        updates.append("total_amount = ?")
        params.append(order.total_amount)
    # 如果日期或价格改变且没有指定总金额，重新计算总金额
    elif order.check_in_date or order.check_out_date or order.room_price is not None:
        total_amount = calculate_total_amount(room_price, check_in_date, check_out_date)
        updates.append("total_amount = ?")
        params.append(total_amount)
    
    if order.deposit is not None:
        updates.append("deposit = ?")
        params.append(order.deposit)
    # 注意：paid_amount 字段不再更新，已支付金额通过订单状态判断（已退房=total_amount，未退房=deposit）
    if order.status is not None:
        updates.append("status = ?")
        params.append(order.status)
        # 如果状态改为已入住，设置实际入住时间
        if order.status == 'checked_in':
            if not old_order.get('actual_check_in_time'):
                updates.append("actual_check_in_time = datetime('now', 'localtime')")
        # 如果状态改为已退房，设置实际退房时间
        elif order.status == 'checked_out':
            if not old_order.get('actual_check_out_time'):
                updates.append("actual_check_out_time = datetime('now', 'localtime')")
    if order.payment_method is not None:
        updates.append("payment_method = ?")
        params.append(order.payment_method)
    if order.notes is not None:
        updates.append("notes = ?")
        params.append(order.notes)
    
    if not updates:
        return get_order(order_id)
    
    updates.append("updated_at = datetime('now', 'localtime')")
    params.append(order_id)
    
    query = f"UPDATE orders SET {', '.join(updates)} WHERE id = ?"
    db.execute_update(query, tuple(params))
    
    return get_order(order_id)


@router.delete("/{order_id}")
def delete_order(order_id: int):
    """删除订单"""
    query = "DELETE FROM orders WHERE id = ?"
    affected = db.execute_update(query, (order_id,))
    
    if affected == 0:
        raise HTTPException(status_code=404, detail="订单不存在")
    
    return {"message": "删除成功"}


@router.get("/customer/{phone}", response_model=List[OrderResponse])
def get_orders_by_phone(phone: str):
    """根据客户电话查询订单"""
    query = "SELECT * FROM orders WHERE customer_phone = ? ORDER BY created_at DESC"
    return db.execute_query(query, (phone,))


@router.get("/customer/name/{name}", response_model=List[OrderResponse])
def get_orders_by_name(name: str):
    """根据客户姓名模糊查询订单"""
    query = "SELECT * FROM orders WHERE customer_name LIKE ? ORDER BY created_at DESC"
    # 使用 % 进行模糊匹配
    search_pattern = f"%{name}%"
    return db.execute_query(query, (search_pattern,))
