from fastapi import APIRouter
from pydantic import BaseModel
from typing import List
import db
from datetime import datetime, timedelta

router = APIRouter()


class FinanceStats(BaseModel):
    date: str
    total_amount: float
    order_count: int


@router.get("/stats")
def get_finance_stats(start_date: str = None, end_date: str = None):
    """获取财务统计"""
    if not start_date:
        start_date = datetime.now().strftime('%Y-%m-%d')
    if not end_date:
        end_date = datetime.now().strftime('%Y-%m-%d')
    
    query = """
        SELECT 
            DATE(created_at) as date,
            SUM(total_amount) as total_amount,
            COUNT(*) as order_count
        FROM orders
        WHERE status != 'cancelled'
        AND DATE(created_at) BETWEEN ? AND ?
        GROUP BY DATE(created_at)
        ORDER BY date
    """
    
    result = db.execute_query(query, (start_date, end_date))
    return result


@router.get("/summary")
def get_finance_summary():
    """获取财务汇总"""
    # 今日收入：只统计已退房订单的总金额（押金+补交=total_amount）
    # 因为押金在预定时就收了，退房时补交差额，所以总收入就是total_amount
    today = datetime.now().strftime('%Y-%m-%d')
    today_query = """
        SELECT 
            COALESCE(SUM(CASE WHEN status = 'checked_out' THEN total_amount ELSE 0 END), 0) as total,
            COUNT(*) as count
        FROM orders
        WHERE status != 'cancelled'
        AND DATE(created_at) = ?
    """
    today_result = db.execute_query(today_query, (today,))[0]
    
    # 本月收入：只统计已退房订单的总金额
    month_start = datetime.now().replace(day=1).strftime('%Y-%m-%d')
    month_query = """
        SELECT 
            COALESCE(SUM(CASE WHEN status = 'checked_out' THEN total_amount ELSE 0 END), 0) as total,
            COUNT(*) as count
        FROM orders
        WHERE status != 'cancelled'
        AND DATE(created_at) >= ?
    """
    month_result = db.execute_query(month_query, (month_start,))[0]
    
    # 本年收入：只统计已退房订单的总金额
    year_start = datetime.now().replace(month=1, day=1).strftime('%Y-%m-%d')
    year_query = """
        SELECT 
            COALESCE(SUM(CASE WHEN status = 'checked_out' THEN total_amount ELSE 0 END), 0) as total,
            COUNT(*) as count
        FROM orders
        WHERE status != 'cancelled'
        AND DATE(created_at) >= ?
    """
    year_result = db.execute_query(year_query, (year_start,))[0]
    
    return {
        "today": {
            "total": today_result["total"],
            "count": today_result["count"]
        },
        "month": {
            "total": month_result["total"],
            "count": month_result["count"]
        },
        "year": {
            "total": year_result["total"],
            "count": year_result["count"]
        }
    }


@router.get("/daily")
def get_daily_stats(year: int = None, month: int = None):
    """获取每日收入统计"""
    if not year:
        year = datetime.now().year
    if not month:
        month = datetime.now().month
    
    start_date = datetime(year, month, 1).strftime('%Y-%m-%d')
    if month == 12:
        end_date = datetime(year + 1, 1, 1).strftime('%Y-%m-%d')
    else:
        end_date = datetime(year, month + 1, 1).strftime('%Y-%m-%d')
    
    query = """
        SELECT 
            DATE(created_at) as date,
            COALESCE(SUM(CASE WHEN status = 'checked_out' THEN total_amount ELSE 0 END), 0) as total_amount,
            COUNT(*) as order_count
        FROM orders
        WHERE status != 'cancelled'
        AND DATE(created_at) >= ? AND DATE(created_at) < ?
        GROUP BY DATE(created_at)
        ORDER BY date
    """
    
    result = db.execute_query(query, (start_date, end_date))
    return result


@router.get("/monthly")
def get_monthly_stats(year: int = None):
    """获取每月收入统计"""
    if not year:
        year = datetime.now().year
    
    start_date = datetime(year, 1, 1).strftime('%Y-%m-%d')
    end_date = datetime(year + 1, 1, 1).strftime('%Y-%m-%d')
    
    query = """
        SELECT 
            strftime('%Y-%m', created_at) as month,
            COALESCE(SUM(CASE WHEN status = 'checked_out' THEN total_amount ELSE 0 END), 0) as total_amount,
            COUNT(*) as order_count
        FROM orders
        WHERE status != 'cancelled'
        AND DATE(created_at) >= ? AND DATE(created_at) < ?
        GROUP BY strftime('%Y-%m', created_at)
        ORDER BY month
    """
    
    result = db.execute_query(query, (start_date, end_date))
    return result


@router.get("/yearly")
def get_yearly_stats():
    """获取每年收入统计"""
    query = """
        SELECT 
            strftime('%Y', created_at) as year,
            COALESCE(SUM(CASE WHEN status = 'checked_out' THEN total_amount ELSE 0 END), 0) as total_amount,
            COUNT(*) as order_count
        FROM orders
        WHERE status != 'cancelled'
        GROUP BY strftime('%Y', created_at)
        ORDER BY year DESC
    """
    
    result = db.execute_query(query)
    return result


@router.get("/report")
def get_finance_report(start_date: str = None, end_date: str = None):
    """获取财务报表（订单明细）"""
    query = """
        SELECT 
            o.id,
            o.order_number,
            o.customer_name,
            o.customer_phone,
            r.room_number,
            o.check_in_date,
            o.check_out_date,
            o.total_amount,
            o.paid_amount,
            o.deposit,
            o.status,
            o.payment_method,
            o.created_at
        FROM orders o
        LEFT JOIN rooms r ON o.room_id = r.id
        WHERE o.status != 'cancelled'
    """
    params = []
    
    if start_date:
        query += " AND DATE(o.created_at) >= ?"
        params.append(start_date)
    if end_date:
        query += " AND DATE(o.created_at) <= ?"
        params.append(end_date)
    
    query += " ORDER BY o.check_in_date DESC"
    
    result = db.execute_query(query, tuple(params))
    return result
