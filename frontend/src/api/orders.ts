import api from './index'
import { Order } from '../types'

export const getOrders = (params?: {
  status?: string
  room_id?: number
  start_date?: string
  end_date?: string
}) => api.get<Order[]>('/orders', { params })

export const getOrder = (id: number) => api.get<Order>(`/orders/${id}`)

export const createOrder = (data: {
  customer_name: string
  customer_phone: string
  customer_notes?: string
  room_id: number
  check_in_date: string
  check_out_date: string
  room_price: number
  deposit?: number
  payment_method?: string
  notes?: string
}) => api.post<Order>('/orders', data)

export const updateOrder = (id: number, data: {
  customer_name?: string
  customer_phone?: string
  customer_notes?: string
  room_id?: number
  check_in_date?: string
  check_out_date?: string
  room_price?: number
  total_amount?: number
  paid_amount?: number
  deposit?: number
  status?: string
  payment_method?: string
  notes?: string
}) => api.put<Order>(`/orders/${id}`, data)

export const deleteOrder = (id: number) => api.delete(`/orders/${id}`)

export const getOrdersByPhone = (phone: string) =>
  api.get<Order[]>(`/orders/customer/${phone}`)

export const getOrdersByName = (name: string) =>
  api.get<Order[]>(`/orders/customer/name/${encodeURIComponent(name)}`)
