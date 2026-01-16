import { useState, useEffect } from 'react'
import {
  Card,
  Row,
  Col,
  Statistic,
  Table,
  DatePicker,
  Select,
  Button,
  Space,
  Tag,
} from 'antd'
import {
  DollarOutlined,
  ShoppingCartOutlined,
  CalendarOutlined,
} from '@ant-design/icons'
import dayjs, { Dayjs } from 'dayjs'
import {
  getFinanceSummary,
  getDailyStats,
  getMonthlyStats,
  getYearlyStats,
  getFinanceReport,
  FinanceSummary,
  FinanceStat,
  FinanceReport,
} from '../api/finance'

const { RangePicker } = DatePicker

type StatType = 'daily' | 'monthly' | 'yearly'

function Finance() {
  const [summary, setSummary] = useState<FinanceSummary | null>(null)
  const [stats, setStats] = useState<FinanceStat[]>([])
  const [report, setReport] = useState<FinanceReport[]>([])
  const [loading, setLoading] = useState(false)
  const [statType, setStatType] = useState<StatType>('daily')
  const [selectedYear, setSelectedYear] = useState<number>(dayjs().year())
  const [selectedMonth, setSelectedMonth] = useState<number>(dayjs().month() + 1)
  const [dateRange, setDateRange] = useState<[Dayjs, Dayjs] | null>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  useEffect(() => {
    loadSummary()
    loadStats()
    loadReport()
  }, [statType, selectedYear, selectedMonth, dateRange])

  const loadSummary = async () => {
    try {
      const res = await getFinanceSummary()
      setSummary(res.data)
    } catch (error) {
      console.error('加载财务汇总失败', error)
    }
  }

  const loadStats = async () => {
    setLoading(true)
    try {
      let res
      if (statType === 'daily') {
        res = await getDailyStats({ year: selectedYear, month: selectedMonth })
      } else if (statType === 'monthly') {
        res = await getMonthlyStats({ year: selectedYear })
      } else {
        res = await getYearlyStats()
      }
      setStats(res.data)
    } catch (error) {
      console.error('加载统计数据失败', error)
    } finally {
      setLoading(false)
    }
  }

  const loadReport = async () => {
    try {
      const params: any = {}
      if (dateRange) {
        params.start_date = dateRange[0].format('YYYY-MM-DD')
        params.end_date = dateRange[1].format('YYYY-MM-DD')
      }
      const res = await getFinanceReport(params)
      setReport(res.data)
    } catch (error) {
      console.error('加载财务报表失败', error)
    }
  }

  // 获取状态标签
  const getStatusTag = (status: string) => {
    const statusMap: Record<string, { color: string; text: string }> = {
      confirmed: { color: 'blue', text: '已确认' },
      checked_in: { color: 'green', text: '已入住' },
      checked_out: { color: 'default', text: '已退房' },
      cancelled: { color: 'red', text: '已取消' },
    }
    const config = statusMap[status] || { color: 'default', text: status }
    return <Tag color={config.color}>{config.text}</Tag>
  }

  // 获取支付方式文本
  const getPaymentMethodText = (method: string) => {
    const methodMap: Record<string, string> = {
      cash: '现金',
      card: '网上预订',
      alipay: '支付宝',
      wechat: '微信',
    }
    return methodMap[method] || method
  }

  // 统计表格列
  const statColumns = [
    {
      title: statType === 'daily' ? '日期' : statType === 'monthly' ? '月份' : '年份',
      dataIndex: statType === 'daily' ? 'date' : statType === 'monthly' ? 'month' : 'year',
      key: 'date',
    },
    {
      title: '收入金额',
      dataIndex: 'total_amount',
      key: 'total_amount',
      render: (amount: number) => `¥${amount.toFixed(2)}`,
    },
    {
      title: '订单数',
      dataIndex: 'order_count',
      key: 'order_count',
    },
  ]

  // 报表表格列
  const reportColumns = [
    {
      title: 'No',
      key: 'index',
      width: 80,
      align: 'center' as const,
      render: (_: any, __: FinanceReport, index: number) => {
        // 计算序号：考虑分页情况 (当前页-1) * 每页数量 + 当前行索引 + 1
        return (currentPage - 1) * pageSize + index + 1
      },
    },
    {
      title: '客户姓名',
      dataIndex: 'customer_name',
      key: 'customer_name',
    },
    {
      title: '客户电话',
      dataIndex: 'customer_phone',
      key: 'customer_phone',
    },
    {
      title: '房间号',
      dataIndex: 'room_number',
      key: 'room_number',
    },
    {
      title: '入住日期',
      dataIndex: 'check_in_date',
      key: 'check_in_date',
    },
    {
      title: '退房日期',
      dataIndex: 'check_out_date',
      key: 'check_out_date',
    },
    {
      title: '总金额',
      dataIndex: 'total_amount',
      key: 'total_amount',
      render: (amount: number) => `¥${amount.toFixed(2)}`,
    },
    {
      title: '已支付',
      key: 'paid_amount',
      render: (_: any, record: FinanceReport) => {
        // 已退房订单：已支付 = total_amount
        // 未退房订单：已支付 = deposit
        const paid = record.status === 'checked_out' 
          ? record.total_amount 
          : (record.deposit || 0)
        return `¥${paid.toFixed(2)}`
      },
    },
    {
      title: '押金',
      dataIndex: 'deposit',
      key: 'deposit',
      render: (amount: number) => `¥${amount.toFixed(2)}`,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => getStatusTag(status),
    },
    {
      title: '支付方式',
      dataIndex: 'payment_method',
      key: 'payment_method',
      render: (method: string) => getPaymentMethodText(method),
    },
    {
      title: '创建时间',
      dataIndex: 'created_at',
      key: 'created_at',
    },
  ]

  // 计算总金额和已支付金额
  // 已退房的订单：已支付 = total_amount（退房时已支付全部费用）
  // 未退房的订单：已支付 = deposit（押金）
  const totalAmount = report.reduce((sum, item) => sum + item.total_amount, 0)
  const totalPaid = report.reduce((sum, item) => {
    if (item.status === 'checked_out') {
      // 已退房订单，已支付全部费用
      return sum + item.total_amount
    } else {
      // 未退房订单，已支付押金
      return sum + (item.deposit || 0)
    }
  }, 0)

  return (
    <div>
      <h1 style={{ marginBottom: '24px' }}>财务管理</h1>

      {/* 财务概览 */}
      {summary && (
        <Row gutter={16} style={{ marginBottom: '24px' }}>
          <Col span={8}>
            <Card>
              <Statistic
                title="今日收入"
                value={summary.today.total}
                prefix="¥"
                precision={2}
                prefix={<DollarOutlined />}
              />
              <div style={{ marginTop: 8, fontSize: '12px', color: '#999' }}>
                订单数：{summary.today.count}
              </div>
            </Card>
          </Col>
          <Col span={8}>
            <Card>
              <Statistic
                title="本月收入"
                value={summary.month.total}
                prefix="¥"
                precision={2}
                prefix={<DollarOutlined />}
              />
              <div style={{ marginTop: 8, fontSize: '12px', color: '#999' }}>
                订单数：{summary.month.count}
              </div>
            </Card>
          </Col>
          <Col span={8}>
            <Card>
              <Statistic
                title="本年收入"
                value={summary.year.total}
                prefix="¥"
                precision={2}
                prefix={<DollarOutlined />}
              />
              <div style={{ marginTop: 8, fontSize: '12px', color: '#999' }}>
                订单数：{summary.year.count}
              </div>
            </Card>
          </Col>
        </Row>
      )}

      {/* 收入统计 */}
      <Card
        title="收入统计"
        style={{ marginBottom: '24px' }}
        extra={
          <Space>
            <Select
              value={statType}
              onChange={setStatType}
              style={{ width: 120 }}
            >
              <Select.Option value="daily">按日统计</Select.Option>
              <Select.Option value="monthly">按月统计</Select.Option>
              <Select.Option value="yearly">按年统计</Select.Option>
            </Select>
            {statType === 'daily' && (
              <>
                <Select
                  value={selectedYear}
                  onChange={setSelectedYear}
                  style={{ width: 100 }}
                >
                  {Array.from({ length: 5 }, (_, i) => dayjs().year() - 2 + i).map(
                    (year) => (
                      <Select.Option key={year} value={year}>
                        {year}年
                      </Select.Option>
                    )
                  )}
                </Select>
                <Select
                  value={selectedMonth}
                  onChange={setSelectedMonth}
                  style={{ width: 100 }}
                >
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((month) => (
                    <Select.Option key={month} value={month}>
                      {month}月
                    </Select.Option>
                  ))}
                </Select>
              </>
            )}
            {statType === 'monthly' && (
              <Select
                value={selectedYear}
                onChange={setSelectedYear}
                style={{ width: 100 }}
              >
                {Array.from({ length: 5 }, (_, i) => dayjs().year() - 2 + i).map(
                  (year) => (
                    <Select.Option key={year} value={year}>
                      {year}年
                    </Select.Option>
                  )
                )}
              </Select>
            )}
          </Space>
        }
      >
        <Table
          columns={statColumns}
          dataSource={stats}
          rowKey={statType === 'daily' ? 'date' : statType === 'monthly' ? 'month' : 'year'}
          loading={loading}
          pagination={{ pageSize: 10 }}
          summary={(pageData) => {
            const total = pageData.reduce((sum, item) => sum + item.total_amount, 0)
            const count = pageData.reduce((sum, item) => sum + item.order_count, 0)
            return (
              <Table.Summary fixed>
                <Table.Summary.Row>
                  <Table.Summary.Cell index={0}>合计</Table.Summary.Cell>
                  <Table.Summary.Cell index={1}>
                    <strong>¥{total.toFixed(2)}</strong>
                  </Table.Summary.Cell>
                  <Table.Summary.Cell index={2}>
                    <strong>{count}</strong>
                  </Table.Summary.Cell>
                </Table.Summary.Row>
              </Table.Summary>
            )
          }}
        />
      </Card>

      {/* 财务报表 */}
      <Card
        title="财务报表"
        extra={
          <Space>
            <RangePicker
              value={dateRange}
              onChange={(dates) => setDateRange(dates as [Dayjs, Dayjs] | null)}
              allowClear
            />
            <Button onClick={loadReport}>刷新</Button>
          </Space>
        }
      >
        <div style={{ marginBottom: 16 }}>
          <Space>
            <span>
              <strong>总金额：</strong>¥{totalAmount.toFixed(2)}
            </span>
            <span>
              <strong>已支付：</strong>¥{totalPaid.toFixed(2)}
            </span>
            <span>
              <strong>未支付：</strong>¥{(totalAmount - totalPaid).toFixed(2)}
            </span>
            <span>
              <strong>订单数：</strong>{report.length}
            </span>
          </Space>
        </div>
        <Table
          columns={reportColumns}
          dataSource={report}
          rowKey="id"
          pagination={{
            current: currentPage,
            pageSize: pageSize,
            total: report.length,
            showTotal: (total) => `共 ${total} 条`,
            onChange: (page, size) => {
              setCurrentPage(page)
              setPageSize(size)
            },
          }}
          scroll={{ x: 1200 }}
        />
      </Card>
    </div>
  )
}

export default Finance
