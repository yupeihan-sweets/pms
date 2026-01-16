import api from './index'

export interface DashboardStats {
  today_occupancy_rate: number
  today_order_count: number
  today_income: number
  room_status_summary: {
    available: number
    maintenance: number
  }
  income_trend: Array<{
    date: string
    income: number
  }>
}

export const getDashboardStats = () => api.get<DashboardStats>('/dashboard')
