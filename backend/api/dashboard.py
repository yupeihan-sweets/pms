from fastapi import APIRouter
from pydantic import BaseModel
from typing import List
import db
from datetime import datetime

router = APIRouter()


class DashboardStats(BaseModel):
    # 今日数据
    today_occupancy_rate: float  # 今日入住率
    today_order_count: int  # 今日订单数
    today_income: float  # 今日收入（已退房订单的实际收入）
    
    # 房间状态总览
    room_status_summary: dict  # {available: 10, occupied: 5, reserved: 3, maintenance: 1}
    
    # 收入趋势（最近7天）
    income_trend: List[dict]  # [{date: '2026-01-13', income: 1234.56}, ...]


@router.get("", response_model=DashboardStats)
def get_dashboard_stats():
    """获取仪表盘统计数据"""
    today = datetime.now().strftime('%Y-%m-%d')
    
    # 1. 计算今日入住率
    # 入住率 = 已入住房间数 / 总房间数 * 100（只统计真正入住的订单，不包括预定）
    total_rooms_query = "SELECT COUNT(*) as total FROM rooms"
    total_rooms = db.execute_query(total_rooms_query)[0]['total']
    
    # 计算今日已入住的房间数（只统计checked_in状态的订单）
    occupied_rooms_query = """
        SELECT COUNT(DISTINCT room_id) as count
        FROM orders
        WHERE status = 'checked_in'
        AND check_in_date <= ?
        AND check_out_date > ?
    """
    occupied_rooms_result = db.execute_query(occupied_rooms_query, (today, today))
    occupied_rooms = occupied_rooms_result[0]['count'] if occupied_rooms_result else 0
    
    occupancy_rate = (occupied_rooms / total_rooms * 100) if total_rooms > 0 else 0
    
    # 2. 今日订单数（今日创建的订单）
    today_order_query = """
        SELECT COUNT(*) as count
        FROM orders
        WHERE DATE(created_at) = ?
        AND status != 'cancelled'
    """
    today_order_count = db.execute_query(today_order_query, (today,))[0]['count']
    
    # 3. 今日收入（今日退房订单的总金额，押金+补交=total_amount）
    today_income_query = """
        SELECT COALESCE(SUM(total_amount), 0) as income
        FROM orders
        WHERE status = 'checked_out'
        AND DATE(actual_check_out_time) = ?
    """
    today_income = db.execute_query(today_income_query, (today,))[0]['income']
    
    # 4. 房间状态总览（只统计正常和维修中）
    room_status_query = """
        SELECT status, COUNT(*) as count
        FROM rooms
        GROUP BY status
    """
    room_status_results = db.execute_query(room_status_query)
    room_status_summary = {
        'available': 0,
        'maintenance': 0
    }
    for row in room_status_results:
        status = row['status']
        # 只统计正常和维修中两种状态，其他状态（如旧的 occupied、reserved）都归为正常
        if status == 'maintenance':
            room_status_summary['maintenance'] = row['count']
        else:
            # 其他状态都视为正常
            room_status_summary['available'] += row['count']
    
    # 5. 收入趋势（最近7天）
    income_trend_query = """
        SELECT 
            DATE(actual_check_out_time) as date,
            COALESCE(SUM(total_amount), 0) as income
        FROM orders
        WHERE status = 'checked_out'
        AND DATE(actual_check_out_time) >= date('now', '-6 days')
        AND DATE(actual_check_out_time) <= date('now')
        GROUP BY DATE(actual_check_out_time)
        ORDER BY date
    """
    income_trend_results = db.execute_query(income_trend_query)
    
    # 确保最近7天都有数据（没有数据的日期填充0）
    income_trend = []
    for i in range(7):
        date = datetime.now().replace(hour=0, minute=0, second=0, microsecond=0)
        date = date.replace(day=date.day - (6 - i))
        date_str = date.strftime('%Y-%m-%d')
        
        # 查找是否有该日期的数据
        found = False
        for row in income_trend_results:
            if row['date'] == date_str:
                income_trend.append({
                    'date': date_str,
                    'income': row['income']
                })
                found = True
                break
        
        if not found:
            income_trend.append({
                'date': date_str,
                'income': 0
            })
    
    return {
        "today_occupancy_rate": round(occupancy_rate, 2),
        "today_order_count": today_order_count,
        "today_income": today_income,
        "room_status_summary": room_status_summary,
        "income_trend": income_trend
    }
