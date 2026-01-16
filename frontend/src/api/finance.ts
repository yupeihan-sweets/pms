import api from './index'

export interface FinanceSummary {
  today: { total: number; count: number }
  month: { total: number; count: number }
  year: { total: number; count: number }
}

export interface FinanceStat {
  date?: string
  month?: string
  year?: string
  total_amount: number
  order_count: number
}

export interface FinanceReport {
  id: number
  order_number: string
  customer_name: string
  customer_phone: string
  room_number: string
  check_in_date: string
  check_out_date: string
  total_amount: number
  paid_amount: number
  deposit: number
  status: string
  payment_method: string
  created_at: string
}

export const getFinanceSummary = () => api.get<FinanceSummary>('/finance/summary')

export const getFinanceStats = (params?: {
  start_date?: string
  end_date?: string
}) => api.get<FinanceStat[]>('/finance/stats', { params })

export const getDailyStats = (params?: {
  year?: number
  month?: number
}) => api.get<FinanceStat[]>('/finance/daily', { params })

export const getMonthlyStats = (params?: { year?: number }) =>
  api.get<FinanceStat[]>('/finance/monthly', { params })

export const getYearlyStats = () => api.get<FinanceStat[]>('/finance/yearly')

export const getFinanceReport = (params?: {
  start_date?: string
  end_date?: string
}) => api.get<FinanceReport[]>('/finance/report', { params })
