import { useState, useEffect, useCallback, useMemo } from 'react'
import { useDrag, useDrop } from 'react-dnd'
import {
  Button,
  message,
  Modal,
  Form,
  Input,
  InputNumber,
  Select,
  Dropdown,
} from 'antd'
import type { MenuProps } from 'antd'
import { LeftOutlined, RightOutlined, PlusOutlined } from '@ant-design/icons'
import dayjs, { Dayjs } from 'dayjs'
import { Order, Room } from '../../types'
import { updateOrder, createOrder } from '../../api/orders'
import { getRooms } from '../../api/rooms'
import './CalendarView.css'

interface CalendarViewProps {
  orders: Order[]
  onOrdersChange: () => void
}

function CalendarView({ orders, onOrdersChange }: CalendarViewProps) {
  const [currentDate, setCurrentDate] = useState<Dayjs>(dayjs())
  const [rooms, setRooms] = useState<Room[]>([])
  const [createModalVisible, setCreateModalVisible] = useState(false)
  const [createForm] = Form.useForm()
  const [selectedCell, setSelectedCell] = useState<{ date: Dayjs; action: 'reserve' | 'checkin' } | null>(null)
  const [editOrderModalVisible, setEditOrderModalVisible] = useState(false)
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)

  useEffect(() => {
    loadRooms()
  }, [])

  const loadRooms = async () => {
    try {
      const res = await getRooms()
      setRooms(res.data.filter((r) => r.status !== 'maintenance'))
    } catch (error) {
      message.error('加载房间列表失败')
    }
  }

  // 获取当月日期范围
  const getMonthDates = useCallback(() => {
    const start = currentDate.startOf('month').startOf('week')
    const end = currentDate.endOf('month').endOf('week')
    const dates: Dayjs[] = []
    let date = start
    while (date.isBefore(end) || date.isSame(end, 'day')) {
      dates.push(date)
      date = date.add(1, 'day')
    }
    // 按周分组（每7天一组）
    const weeks: Dayjs[][] = []
    for (let i = 0; i < dates.length; i += 7) {
      weeks.push(dates.slice(i, i + 7))
    }
    return weeks
  }, [currentDate])

  const weeks = useMemo(() => getMonthDates(), [getMonthDates])
  const weekDays = ['日', '一', '二', '三', '四', '五', '六']

  // 获取日期当天的订单，按状态分组（显示预定、入住和退房状态的订单）
  const getDateOrders = useCallback((date: Dayjs) => {
    try {
      const dateStr = date.format('YYYY-MM-DD')
      
      // 过滤出在该日期范围内的订单（显示预定、入住和退房状态）
      const dateOrders = orders.filter((order) => {
        // 基本验证
        if (!order || !order.check_in_date || !order.check_out_date) {
          return false
        }
        
        // 显示预定、入住和退房状态的订单
        if (order.status !== 'confirmed' && order.status !== 'checked_in' && order.status !== 'checked_out') {
          return false
        }
        
        try {
          const checkIn = dayjs(order.check_in_date)
          const checkOut = dayjs(order.check_out_date)
          
          if (!checkIn.isValid() || !checkOut.isValid()) {
            return false
          }
          
          const checkInStr = checkIn.format('YYYY-MM-DD')
          const checkOutStr = checkOut.format('YYYY-MM-DD')
          
          // 订单在入住日期到退房日期之间（包含入住日期，不包含退房日期）
          // 例如：入住2026-01-14，退房2026-01-15，则订单显示在2026-01-14
          return dateStr >= checkInStr && dateStr < checkOutStr
        } catch (e) {
          return false
        }
      })

      // 按状态分组
      const reserved = dateOrders.filter((o) => o.status === 'confirmed')
      const checkedIn = dateOrders.filter((o) => o.status === 'checked_in')
      const checkedOut = dateOrders.filter((o) => o.status === 'checked_out')

      return { reserved, checkedIn, checkedOut, cancelled: [] }
    } catch (error) {
      return { reserved: [], checkedIn: [], checkedOut: [], cancelled: [] }
    }
  }, [orders])

  // 获取房间信息
  const getRoomInfo = useCallback((roomId: number) => {
    const room = rooms.find((r) => r.id === roomId)
    return room?.room_number || `房间${roomId}`
  }, [rooms])


  // 订单标签组件（可拖拽、可点击修改状态）
  const OrderTag = ({ order, roomNumber }: { order: Order; roomNumber: string }) => {
    const [{ isDragging }, drag] = useDrag({
      type: 'order',
      item: { order },
      collect: (monitor) => ({
        isDragging: monitor.isDragging(),
      }),
    })

    const handleClick = (e: React.MouseEvent) => {
      e.stopPropagation()
      setSelectedOrder(order)
      setEditOrderModalVisible(true)
    }

    const getStatusColor = () => {
      switch (order.status) {
        case 'confirmed':
          return '#1890ff' // 蓝色 - 预定
        case 'checked_in':
          return '#52c41a' // 绿色 - 入住
        case 'checked_out':
          return '#d9d9d9' // 灰色 - 退房
        case 'cancelled':
          return '#ff4d4f' // 红色 - 取消
        default:
          return '#1890ff'
      }
    }

    // 退房订单不可拖拽
    const canDrag = order.status !== 'checked_out' && order.status !== 'cancelled'
    const dragRef = canDrag ? drag : null

    return (
      <span
        ref={dragRef}
        className="order-tag"
        style={{
          backgroundColor: getStatusColor(),
          opacity: isDragging ? 0.5 : 1,
          cursor: canDrag ? 'move' : 'default',
        }}
        onClick={handleClick}
        title={`${order.customer_name} - ${roomNumber}`}
      >
        {roomNumber}
      </span>
    )
  }

  // 日期单元格组件
  const DateCell = ({ date }: { date: Dayjs }) => {
    const handleDrop = useCallback(async (item: { order: Order }) => {
      const order = item.order
      const nights = dayjs(order.check_out_date).diff(dayjs(order.check_in_date), 'day')
      const newCheckIn = date.format('YYYY-MM-DD')
      const newCheckOut = dayjs(date).add(nights, 'day').format('YYYY-MM-DD')

      try {
        await updateOrder(order.id, {
          check_in_date: newCheckIn,
          check_out_date: newCheckOut,
        })
        message.success('订单已更新')
        onOrdersChange()
        loadRooms()
      } catch (error: any) {
        message.error(error.response?.data?.detail || '更新失败')
      }
    }, [date, onOrdersChange])

    const [{ isOver }, drop] = useDrop({
      accept: 'order',
      drop: handleDrop,
      collect: (monitor) => ({
        isOver: monitor.isOver(),
      }),
    })

    const { reserved, checkedIn, checkedOut, cancelled } = getDateOrders(date)
    const isToday = date.isSame(dayjs(), 'day')
    const isCurrentMonth = date.isSame(currentDate, 'month')

    // 日期菜单
    const dateMenuItems: MenuProps['items'] = [
      {
        key: 'reserve',
        label: '追加预定',
        icon: <PlusOutlined />,
      },
      {
        key: 'checkin',
        label: '追加入住',
        icon: <PlusOutlined />,
      },
    ]

    const handleMenuClick: MenuProps['onClick'] = ({ key }) => {
      if (key === 'reserve') {
        setSelectedCell({ date, action: 'reserve' })
        setCreateModalVisible(true)
      } else if (key === 'checkin') {
        setSelectedCell({ date, action: 'checkin' })
        setCreateModalVisible(true)
      }
    }

    return (
      <div
        ref={drop}
        className={`calendar-date-cell ${isToday ? 'today' : ''} ${!isCurrentMonth ? 'other-month' : ''}`}
        style={{
          backgroundColor: isOver ? '#e6f7ff' : isToday ? '#e6f7ff' : '#fff',
        }}
      >
        <div className="date-number">{date.date()}</div>
        <div className="date-orders">
          {reserved.length > 0 && (
            <div className="order-group">
              <span className="order-label">预定：</span>
              {reserved.map((order) => (
                <OrderTag
                  key={order.id}
                  order={order}
                  roomNumber={getRoomInfo(order.room_id)}
                />
              ))}
            </div>
          )}
          {checkedIn.length > 0 && (
            <div className="order-group">
              <span className="order-label">入住：</span>
              {checkedIn.map((order) => (
                <OrderTag
                  key={order.id}
                  order={order}
                  roomNumber={getRoomInfo(order.room_id)}
                />
              ))}
            </div>
          )}
          {checkedOut.length > 0 && (
            <div className="order-group">
              <span className="order-label">退房：</span>
              {checkedOut.map((order) => (
                <OrderTag
                  key={order.id}
                  order={order}
                  roomNumber={getRoomInfo(order.room_id)}
                />
              ))}
            </div>
          )}
        </div>
        <Dropdown
          menu={{ items: dateMenuItems, onClick: handleMenuClick }}
          trigger={['click']}
        >
          <Button
            type="text"
            icon={<PlusOutlined />}
            size="small"
            className="date-add-btn"
            onClick={(e) => e.stopPropagation()}
          />
        </Dropdown>
      </div>
    )
  }

  // 快速创建订单
  const handleQuickCreate = async () => {
    if (!selectedCell) return

    try {
      // 检查：如果是入住，入住日期必须是今天
      if (selectedCell.action === 'checkin') {
        if (!selectedCell.date.isSame(dayjs(), 'day')) {
          message.error('创建入住订单时，入住日期必须是今天')
          return
        }
      }

      const values = await createForm.validateFields()
      const room = rooms.find((r) => r.id === values.room_id)
      if (!room) return

      const checkOut = selectedCell.date.add(values.nights, 'day').format('YYYY-MM-DD')

      const res = await createOrder({
        customer_name: values.customer_name,
        customer_phone: values.customer_phone,
        room_id: values.room_id,
        check_in_date: selectedCell.date.format('YYYY-MM-DD'),
        check_out_date: checkOut,
        room_price: room.price,
        deposit: values.deposit || 0,
        payment_method: values.payment_method || 'cash',
      })

      // 如果是入住，创建后立即更新状态
      if (selectedCell.action === 'checkin') {
        await updateOrder(res.data.id, { status: 'checked_in' })
      }

      message.success('订单创建成功')
      setCreateModalVisible(false)
      createForm.resetFields()
      onOrdersChange()
      loadRooms()
    } catch (error: any) {
      if (error.errorFields) return
      message.error(error.response?.data?.detail || '创建失败')
    }
  }

  // 修改订单状态
  const handleUpdateOrderStatus = async (order: Order, newStatus: string) => {
    try {
      await updateOrder(order.id, { status: newStatus })

      message.success('订单状态已更新')
      setEditOrderModalVisible(false)
      setSelectedOrder(null)
      onOrdersChange()
      loadRooms()
    } catch (error: any) {
      message.error(error.response?.data?.detail || '更新失败')
    }
  }

  // 导航
  const handlePrevMonth = () => {
    setCurrentDate(currentDate.subtract(1, 'month'))
  }

  const handleNextMonth = () => {
    setCurrentDate(currentDate.add(1, 'month'))
  }

  const handleToday = () => {
    setCurrentDate(dayjs())
  }

  // 获取可用的状态选项
  const getAvailableStatuses = (currentStatus: string) => {
    const statusMap: Record<string, string[]> = {
      confirmed: ['checked_in', 'cancelled'], // 预定可以转为入住或取消
      checked_in: ['checked_out', 'confirmed'], // 入住可以转为退房或改回预定
      checked_out: [], // 已退房不能再改
      cancelled: ['confirmed'], // 已取消可以重新确认
    }
    return statusMap[currentStatus] || []
  }

  const getStatusText = (status: string) => {
    const statusMap: Record<string, string> = {
      confirmed: '预定',
      checked_in: '入住',
      checked_out: '退房',
      cancelled: '取消',
    }
    return statusMap[status] || status
  }

  return (
    <div className="calendar-view">
      <div className="calendar-header">
        <div className="calendar-controls">
          <Button icon={<LeftOutlined />} onClick={handlePrevMonth} />
          <Button onClick={handleToday}>今天</Button>
          <Button icon={<RightOutlined />} onClick={handleNextMonth} />
          <span className="calendar-date-title">
            {currentDate.format('YYYY年MM月')}
          </span>
        </div>
      </div>

      <div className="calendar-grid">
        <div className="calendar-weekdays">
          {weekDays.map((day) => (
            <div key={day} className="weekday-cell">
              {day}
            </div>
          ))}
        </div>

        {weeks.length > 0 ? (
          weeks.map((week, weekIndex) => (
            <div key={weekIndex} className="calendar-week">
              {week.map((date) => (
                <DateCell key={date.format('YYYY-MM-DD')} date={date} />
              ))}
            </div>
          ))
        ) : (
          <div style={{ padding: '20px', textAlign: 'center', color: '#999' }}>
            加载中...
          </div>
        )}
      </div>

      {/* 创建订单模态框 */}
      <Modal
        title={selectedCell?.action === 'checkin' ? '追加入住' : '追加预定'}
        open={createModalVisible}
        onOk={handleQuickCreate}
        onCancel={() => {
          setCreateModalVisible(false)
          createForm.resetFields()
        }}
        okText="创建"
        cancelText="取消"
      >
        <Form form={createForm} layout="vertical">
          <Form.Item label="日期">
            <Input
              value={selectedCell?.date.format('YYYY-MM-DD')}
              disabled
            />
          </Form.Item>
          <Form.Item
            name="room_id"
            label="房间"
            rules={[{ required: true, message: '请选择房间' }]}
          >
            <Select placeholder="请选择房间">
              {rooms.map((room) => (
                <Select.Option key={room.id} value={room.id}>
                  {room.room_number} (¥{room.price.toFixed(2)})
                </Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item
            name="customer_name"
            label="客户姓名"
            rules={[{ required: true, message: '请输入客户姓名' }]}
          >
            <Input placeholder="请输入客户姓名" />
          </Form.Item>
          <Form.Item
            name="customer_phone"
            label="客户电话"
            rules={[
              {
                validator: (_: any, value: string) => {
                  // 如果为空，不验证；如果有值，验证格式
                  if (!value || value.trim() === '') {
                    return Promise.resolve()
                  }
                  if (/^1[3-9]\d{9}$/.test(value)) {
                    return Promise.resolve()
                  }
                  return Promise.reject(new Error('请输入正确的手机号'))
                },
              },
            ]}
          >
            <Input placeholder="请输入客户电话（可选）" />
          </Form.Item>
          <Form.Item
            name="nights"
            label="入住天数"
            rules={[{ required: true, message: '请输入入住天数' }]}
            initialValue={1}
          >
            <InputNumber min={1} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="deposit" label="押金">
            <InputNumber min={0} precision={2} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="payment_method" label="支付方式" initialValue="cash">
            <Select>
              <Select.Option value="cash">现金</Select.Option>
              <Select.Option value="card">网上预订</Select.Option>
              <Select.Option value="alipay">支付宝</Select.Option>
              <Select.Option value="wechat">微信</Select.Option>
            </Select>
          </Form.Item>
        </Form>
      </Modal>

      {/* 修改订单状态模态框 */}
      <Modal
        title="修改订单状态"
        open={editOrderModalVisible}
        onCancel={() => {
          setEditOrderModalVisible(false)
          setSelectedOrder(null)
        }}
        footer={null}
      >
        {selectedOrder && (
          <div>
            <div style={{ marginBottom: 16 }}>
              <p><strong>订单号：</strong>{selectedOrder.order_number}</p>
              <p><strong>客户：</strong>{selectedOrder.customer_name} {selectedOrder.customer_phone && `(${selectedOrder.customer_phone})`}</p>
              <p><strong>房间：</strong>{getRoomInfo(selectedOrder.room_id)}</p>
              <p><strong>当前状态：</strong>{getStatusText(selectedOrder.status)}</p>
            </div>
            <div>
              <p><strong>修改状态：</strong></p>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {getAvailableStatuses(selectedOrder.status).map((status) => (
                  <Button
                    key={status}
                    type="primary"
                    onClick={() => handleUpdateOrderStatus(selectedOrder, status)}
                  >
                    改为{getStatusText(status)}
                  </Button>
                ))}
                {getAvailableStatuses(selectedOrder.status).length === 0 && (
                  <span style={{ color: '#999' }}>该状态无法修改</span>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}

export default CalendarView
