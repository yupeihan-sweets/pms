// 房型
export interface RoomType {
  id: number
  name: string
  base_price: number
  created_at: string
}

// 房间
export interface Room {
  id: number
  room_number: string
  room_type_id: number
  price: number
  status: 'available' | 'maintenance'
  created_at: string
}

// 订单
export interface Order {
  id: number
  order_number: string
  customer_name: string
  customer_phone: string
  customer_notes?: string
  room_id: number
  check_in_date: string
  check_out_date: string
  room_price: number
  total_amount: number
  paid_amount: number
  deposit: number
  status: 'confirmed' | 'checked_in' | 'checked_out' | 'cancelled'
  payment_method: 'cash' | 'card' | 'alipay' | 'wechat'
  actual_check_in_time?: string
  actual_check_out_time?: string
  notes?: string
  created_at: string
  updated_at: string
}
