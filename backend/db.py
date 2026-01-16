import sqlite3
import os
from typing import Optional, List, Dict, Any

# 数据库文件路径
DB_PATH = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'pms.db')


def get_connection():
    """获取数据库连接"""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row  # 返回字典格式的结果
    return conn


def execute_query(query: str, params: tuple = ()) -> List[Dict[str, Any]]:
    """执行查询，返回结果列表"""
    conn = get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(query, params)
        rows = cursor.fetchall()
        return [dict(row) for row in rows]
    finally:
        conn.close()


def execute_update(query: str, params: tuple = ()) -> int:
    """执行更新操作，返回受影响的行数"""
    conn = get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(query, params)
        conn.commit()
        return cursor.rowcount
    finally:
        conn.close()


def execute_insert(query: str, params: tuple = ()) -> int:
    """执行插入操作，返回插入的行ID"""
    conn = get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(query, params)
        conn.commit()
        return cursor.lastrowid
    finally:
        conn.close()
