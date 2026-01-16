import sqlite3
import os

# 数据库文件路径
DB_PATH = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'pms.db')


def init_database():
    """初始化数据库，创建所有表"""
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    # 创建房型表
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS room_types (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            base_price REAL,
            created_at TEXT DEFAULT (datetime('now', 'localtime'))
        )
    ''')

    # 创建房间表
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS rooms (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            room_number TEXT UNIQUE NOT NULL,
            room_type_id INTEGER REFERENCES room_types(id),
            price REAL,
            status TEXT DEFAULT 'available',
            created_at TEXT DEFAULT (datetime('now', 'localtime'))
        )
    ''')

    # 创建订单表
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS orders (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            order_number TEXT UNIQUE NOT NULL,
            customer_name TEXT NOT NULL,
            customer_phone TEXT,
            customer_notes TEXT,
            room_id INTEGER REFERENCES rooms(id),
            check_in_date TEXT NOT NULL,
            check_out_date TEXT NOT NULL,
            room_price REAL,
            total_amount REAL,
            paid_amount REAL DEFAULT 0,
            deposit REAL DEFAULT 0,
            status TEXT DEFAULT 'confirmed',
            payment_method TEXT,
            actual_check_in_time TEXT,
            actual_check_out_time TEXT,
            notes TEXT,
            created_at TEXT DEFAULT (datetime('now', 'localtime')),
            updated_at TEXT DEFAULT (datetime('now', 'localtime'))
        )
    ''')

    # 创建索引
    cursor.execute('CREATE INDEX IF NOT EXISTS idx_rooms_status ON rooms(status)')
    cursor.execute('CREATE INDEX IF NOT EXISTS idx_orders_room_id ON orders(room_id)')
    cursor.execute('CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status)')
    cursor.execute('CREATE INDEX IF NOT EXISTS idx_orders_check_in_date ON orders(check_in_date)')
    cursor.execute('CREATE INDEX IF NOT EXISTS idx_orders_check_out_date ON orders(check_out_date)')
    cursor.execute('CREATE INDEX IF NOT EXISTS idx_orders_customer_phone ON orders(customer_phone)')

    conn.commit()
    conn.close()
    print(f"数据库初始化完成！数据库文件: {DB_PATH}")


if __name__ == '__main__':
    init_database()
