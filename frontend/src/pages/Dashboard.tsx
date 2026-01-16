import { useState, useEffect } from 'react'
import { Card, Row, Col, Statistic, Tag, Button, Space, Progress } from 'antd'
import {
  HomeOutlined,
  ShoppingCartOutlined,
  DollarOutlined,
  PlusOutlined,
  EyeOutlined,
} from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import { getDashboardStats, DashboardStats } from '../api/dashboard'
import dayjs from 'dayjs'

function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    loadStats()
  }, [])

  const loadStats = async () => {
    setLoading(true)
    try {
      const res = await getDashboardStats()
      setStats(res.data)
    } catch (error) {
      console.error('加载仪表盘数据失败', error)
    } finally {
      setLoading(false)
    }
  }

  // 计算总房间数
  const totalRooms = stats
    ? stats.room_status_summary.available +
      stats.room_status_summary.maintenance
    : 0

  // 计算收入趋势的最大值（用于图表比例）
  const maxIncome = stats
    ? Math.max(...stats.income_trend.map((item) => item.income), 1)
    : 1

  return (
    <div>
      <div style={{ marginBottom: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 style={{ margin: 0 }}>仪表盘</h1>
        <Space>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => navigate('/orders')}
          >
            新建订单
          </Button>
          <Button icon={<EyeOutlined />} onClick={() => navigate('/rooms')}>
            查看房间
          </Button>
        </Space>
      </div>

      {/* 今日数据概览 */}
      <Row gutter={16} style={{ marginBottom: '24px' }}>
        <Col span={8}>
          <Card loading={loading}>
            <Statistic
              title="今日入住率"
              value={stats?.today_occupancy_rate || 0}
              suffix="%"
              prefix={<HomeOutlined />}
              valueStyle={{ color: stats && stats.today_occupancy_rate > 80 ? '#cf1322' : '#3f8600' }}
            />
            <Progress
              percent={stats?.today_occupancy_rate || 0}
              showInfo={false}
              strokeColor={stats && stats.today_occupancy_rate > 80 ? '#cf1322' : '#3f8600'}
              style={{ marginTop: 8 }}
            />
          </Card>
        </Col>
        <Col span={8}>
          <Card loading={loading}>
            <Statistic
              title="今日订单数"
              value={stats?.today_order_count || 0}
              prefix={<ShoppingCartOutlined />}
            />
          </Card>
        </Col>
        <Col span={8}>
          <Card loading={loading}>
            <Statistic
              title="今日收入"
              value={stats?.today_income || 0}
              prefix={<DollarOutlined />}
              precision={2}
              valueStyle={{ color: '#3f8600' }}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={16}>
        {/* 房间状态总览 */}
        <Col span={12}>
          <Card title="房间状态总览" loading={loading}>
            <Row gutter={16}>
              <Col span={12}>
                <div style={{ marginBottom: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                    <span>正常</span>
                    <Tag color="green">{stats?.room_status_summary.available || 0}</Tag>
                  </div>
                  <Progress
                    percent={
                      totalRooms > 0
                        ? ((stats?.room_status_summary.available || 0) / totalRooms) * 100
                        : 0
                    }
                    showInfo={false}
                    strokeColor="#52c41a"
                  />
                </div>
              </Col>
              <Col span={12}>
                <div style={{ marginBottom: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                    <span>维修中</span>
                    <Tag color="orange">{stats?.room_status_summary.maintenance || 0}</Tag>
                  </div>
                  <Progress
                    percent={
                      totalRooms > 0
                        ? ((stats?.room_status_summary.maintenance || 0) / totalRooms) * 100
                        : 0
                    }
                    showInfo={false}
                    strokeColor="#fa8c16"
                  />
                </div>
              </Col>
            </Row>
            <div style={{ marginTop: 16, textAlign: 'center', color: '#999' }}>
              总房间数：<strong>{totalRooms}</strong>
            </div>
          </Card>
        </Col>

        {/* 收入趋势图表 */}
        <Col span={12}>
          <Card title="最近7天收入趋势" loading={loading}>
            <div style={{ height: '300px', display: 'flex', alignItems: 'flex-end', gap: '8px' }}>
              {stats?.income_trend.map((item, index) => {
                const height = (item.income / maxIncome) * 100
                const date = dayjs(item.date)
                return (
                  <div
                    key={index}
                    style={{
                      flex: 1,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      height: '100%',
                    }}
                  >
                    <div
                      style={{
                        width: '100%',
                        backgroundColor: '#1890ff',
                        height: `${height}%`,
                        minHeight: item.income > 0 ? '4px' : '0',
                        borderRadius: '4px 4px 0 0',
                        position: 'relative',
                        transition: 'all 0.3s',
                      }}
                      title={`${date.format('MM-DD')}: ¥${item.income.toFixed(2)}`}
                    >
                      {item.income > 0 && (
                        <div
                          style={{
                            position: 'absolute',
                            top: '-24px',
                            left: '50%',
                            transform: 'translateX(-50%)',
                            fontSize: '12px',
                            whiteSpace: 'nowrap',
                            color: '#666',
                          }}
                        >
                          ¥{item.income.toFixed(0)}
                        </div>
                      )}
                    </div>
                    <div
                      style={{
                        marginTop: '8px',
                        fontSize: '12px',
                        color: '#999',
                        writingMode: 'vertical-rl',
                        textOrientation: 'mixed',
                      }}
                    >
                      {date.format('MM/DD')}
                    </div>
                  </div>
                )
              })}
            </div>
            <div style={{ marginTop: 16, textAlign: 'center', color: '#999' }}>
              总收入：<strong>¥{stats?.income_trend.reduce((sum, item) => sum + item.income, 0).toFixed(2) || '0.00'}</strong>
            </div>
          </Card>
        </Col>
      </Row>
    </div>
  )
}

export default Dashboard
