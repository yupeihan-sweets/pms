import { useState, useEffect } from 'react'
import {
  Table,
  Button,
  Modal,
  Form,
  Input,
  InputNumber,
  Select,
  Space,
  Popconfirm,
  message,
  Tag,
  DatePicker,
  Descriptions,
  Tabs,
} from 'antd'
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  EyeOutlined,
  SearchOutlined,
  ClearOutlined,
} from '@ant-design/icons'
import dayjs, { Dayjs } from 'dayjs'
import { Order, Room, RoomType } from '../types'
import {
  getOrders,
  createOrder,
  updateOrder,
  deleteOrder,
  getOrdersByName,
} from '../api/orders'
import { getRooms, getRoomTypes } from '../api/rooms'
import CalendarView from '../components/Calendar/CalendarView'

const { RangePicker } = DatePicker
const { TabPane } = Tabs

function Orders() {
  const [orders, setOrders] = useState<Order[]>([])
  const [allOrders, setAllOrders] = useState<Order[]>([]) // 所有订单（用于日历视图）
  const [rooms, setRooms] = useState<Room[]>([])
  const [roomTypes, setRoomTypes] = useState<RoomType[]>([])
  const [loading, setLoading] = useState(false)
  const [orderModalVisible, setOrderModalVisible] = useState(false)
  const [detailModalVisible, setDetailModalVisible] = useState(false)
  const [checkoutModalVisible, setCheckoutModalVisible] = useState(false)
  const [extendModalVisible, setExtendModalVisible] = useState(false)
  const [changeRoomModalVisible, setChangeRoomModalVisible] = useState(false)
  const [editingOrder, setEditingOrder] = useState<Order | null>(null)
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)
  const [checkoutOrder, setCheckoutOrder] = useState<Order | null>(null)
  const [extendOrder, setExtendOrder] = useState<Order | null>(null)
  const [changeRoomOrder, setChangeRoomOrder] = useState<Order | null>(null)
  const [orderForm] = Form.useForm()
  const [checkoutForm] = Form.useForm()
  const [extendForm] = Form.useForm()
  const [changeRoomForm] = Form.useForm()
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [dateRange, setDateRange] = useState<[Dayjs, Dayjs] | null>(null)
  const [customerNameQuery, setCustomerNameQuery] = useState<string>('')
  const [isSearchingByName, setIsSearchingByName] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  // 加载所有订单（用于日历视图）
  const loadAllOrders = async () => {
    try {
      const res = await getOrders()
      setAllOrders(res.data)
    } catch (error) {
      console.error('加载所有订单失败', error)
    }
  }

  // 加载数据（用于列表视图，支持筛选）
  const loadOrders = async () => {
    setLoading(true)
    try {
      // 如果正在按姓名查询，使用姓名查询API
      if (isSearchingByName && customerNameQuery.trim()) {
        const res = await getOrdersByName(customerNameQuery.trim())
        setOrders(res.data)
      } else {
        // 否则使用正常的筛选查询
        const params: any = {}
        if (statusFilter !== 'all') {
          params.status = statusFilter
        }
        if (dateRange) {
          params.start_date = dateRange[0].format('YYYY-MM-DD')
          params.end_date = dateRange[1].format('YYYY-MM-DD')
        }
        const res = await getOrders(params)
        setOrders(res.data)
      }
      // 同时更新所有订单
      await loadAllOrders()
    } catch (error) {
      message.error('加载订单列表失败')
    } finally {
      setLoading(false)
    }
  }

  // 按姓名查询订单（模糊查询）
  const handleSearchByName = async () => {
    if (!customerNameQuery.trim()) {
      message.warning('请输入客户姓名')
      return
    }
    setLoading(true)
    setIsSearchingByName(true)
    try {
      const res = await getOrdersByName(customerNameQuery.trim())
      setOrders(res.data)
      await loadAllOrders()
      if (res.data.length === 0) {
        message.info('未找到该客户的订单')
      } else {
        message.success(`找到 ${res.data.length} 条订单`)
      }
    } catch (error: any) {
      message.error(error.response?.data?.detail || '查询失败')
    } finally {
      setLoading(false)
    }
  }

  // 清除姓名查询
  const handleClearNameQuery = () => {
    setCustomerNameQuery('')
    setIsSearchingByName(false)
    loadOrders()
  }

  const loadRooms = async () => {
    try {
      const res = await getRooms()
      setRooms(res.data)
    } catch (error) {
      message.error('加载房间列表失败')
    }
  }

  const loadRoomTypes = async () => {
    try {
      const res = await getRoomTypes()
      setRoomTypes(res.data)
    } catch (error) {
      message.error('加载房型列表失败')
    }
  }

  useEffect(() => {
    loadAllOrders() // 先加载所有订单用于日历视图
    // 只有在非查询模式下才重新加载筛选后的订单
    if (!isSearchingByName) {
      loadOrders() // 加载筛选后的订单用于列表视图
    }
    loadRooms()
    loadRoomTypes()
  }, [statusFilter, dateRange])

  // 订单状态标签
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

  // 支付方式标签
  const getPaymentMethodTag = (method: string) => {
    const methodMap: Record<string, string> = {
      cash: '现金',
      card: '网上预订',
      alipay: '支付宝',
      wechat: '微信',
    }
    return methodMap[method] || method
  }

  // 获取房间信息
  const getRoomInfo = (roomId: number) => {
    const room = rooms.find((r) => r.id === roomId)
    if (!room) return { room_number: '-', room_type: '-' }
    const roomType = roomTypes.find((t) => t.id === room.room_type_id)
    return {
      room_number: room.room_number,
      room_type: roomType?.name || '-',
    }
  }

  // 计算入住天数
  const calculateNights = (checkIn: string, checkOut: string) => {
    return dayjs(checkOut).diff(dayjs(checkIn), 'day')
  }

  // 订单操作
  const handleCreateOrder = () => {
    setEditingOrder(null)
    orderForm.resetFields()
    orderForm.setFieldsValue({
      payment_method: 'cash',
      deposit: 0,
      status: 'confirmed',
    })
    setOrderModalVisible(true)
  }

  const handleEditOrder = (order: Order) => {
    setEditingOrder(order)
    orderForm.setFieldsValue({
      customer_name: order.customer_name,
      customer_phone: order.customer_phone,
      customer_notes: order.customer_notes,
      room_id: order.room_id,
      check_in_date: dayjs(order.check_in_date),
      check_out_date: dayjs(order.check_out_date),
      room_price: order.room_price,
      deposit: order.deposit,
      payment_method: order.payment_method,
      notes: order.notes,
    })
    setOrderModalVisible(true)
  }

  const handleViewOrder = (order: Order) => {
    setSelectedOrder(order)
    setDetailModalVisible(true)
  }

  // 检查日期冲突（前端预检查）
  const checkDateConflict = (roomId: number, checkInDate: string, checkOutDate: string, excludeOrderId?: number) => {
    // 检查该房间在指定日期范围内是否有冲突订单
    const conflictingOrders = allOrders.filter((order) => {
      // 排除已取消和已退房的订单
      if (order.status === 'cancelled' || order.status === 'checked_out') {
        return false
      }
      // 排除当前编辑的订单
      if (excludeOrderId && order.id === excludeOrderId) {
        return false
      }
      // 必须是同一个房间
      if (order.room_id !== roomId) {
        return false
      }
      // 检查日期是否重叠
      // 冲突条件：新订单的入住日期 < 已有订单的退房日期 AND 新订单的退房日期 > 已有订单的入住日期
      // 注意：已有订单的退房日期当天可以入住新客人，所以使用 < 和 > 而不是 <= 和 >=
      // 例如：已有订单1/14～1/17退房，新订单1/17入住是允许的
      const orderCheckIn = dayjs(order.check_in_date)
      const orderCheckOut = dayjs(order.check_out_date)
      const newCheckIn = dayjs(checkInDate)
      const newCheckOut = dayjs(checkOutDate)
      
      return newCheckIn.isBefore(orderCheckOut, 'day') && newCheckOut.isAfter(orderCheckIn, 'day')
    })
    
    return conflictingOrders.length > 0 ? conflictingOrders[0] : null
  }

  const handleOrderSubmit = async () => {
    try {
      const values = await orderForm.validateFields()
      const checkInDate = values.check_in_date.format('YYYY-MM-DD')
      const checkOutDate = values.check_out_date.format('YYYY-MM-DD')
      
      // 检查：如果是创建入住订单，入住日期必须是今天
      const orderStatus = values.status || 'confirmed'
      if (!editingOrder && orderStatus === 'checked_in') {
        if (!dayjs(checkInDate).isSame(dayjs(), 'day')) {
          message.error('创建入住订单时，入住日期必须是今天')
          return
        }
      }
      
      // 检查日期冲突（前端预检查）
      const conflict = checkDateConflict(values.room_id, checkInDate, checkOutDate, editingOrder?.id)
      if (conflict) {
        const statusText = conflict.status === 'checked_in' ? '已入住' : '已预定'
        message.error(
          `该房间在 ${conflict.check_in_date} 至 ${conflict.check_out_date} 期间已有${statusText}订单（订单号：${conflict.order_number}），无法重复预定`
        )
        return
      }
      
      // 创建订单时，移除status字段（后端创建时默认为confirmed）
      const { status, ...orderDataWithoutStatus } = values
      const orderData = {
        ...orderDataWithoutStatus,
        check_in_date: checkInDate,
        check_out_date: checkOutDate,
      }

      if (editingOrder) {
        await updateOrder(editingOrder.id, orderData)
        message.success('订单更新成功')
      } else {
        const res = await createOrder(orderData)
        // 如果创建时状态是入住，需要更新状态
        if (orderStatus === 'checked_in') {
          await updateOrder(res.data.id, { status: 'checked_in' })
        }
        message.success('订单创建成功')
      }
      setOrderModalVisible(false)
      loadOrders()
      loadAllOrders() // 同时更新日历视图
      loadRooms() // 刷新房间列表，因为房间状态可能改变
    } catch (error: any) {
      if (error.errorFields) {
        return
      }
      message.error(error.response?.data?.detail || '操作失败')
    }
  }

  const handleDeleteOrder = async (id: number) => {
    try {
      await deleteOrder(id)
      message.success('删除成功')
      loadOrders()
      loadAllOrders() // 同时更新日历视图
      loadRooms() // 刷新房间列表
    } catch (error: any) {
      message.error(error.response?.data?.detail || '删除失败')
    }
  }

  const handleCancelOrder = async (order: Order) => {
    try {
      await updateOrder(order.id, { status: 'cancelled' })
      message.success('订单已取消')
      loadOrders()
      loadAllOrders() // 同时更新日历视图
      loadRooms()
    } catch (error: any) {
      message.error(error.response?.data?.detail || '取消失败')
    }
  }

  const handleCheckInOrder = async (order: Order) => {
    try {
      await updateOrder(order.id, { status: 'checked_in' })
      message.success('订单已办理入住')
      loadOrders()
      loadAllOrders() // 同时更新日历视图
      loadRooms()
    } catch (error: any) {
      message.error(error.response?.data?.detail || '办理入住失败')
    }
  }

  const handleCheckOutOrder = (order: Order) => {
    setCheckoutOrder(order)
    checkoutForm.resetFields()
    
    // 计算实际入住天数（从入住日期到今天）
    const actualNights = dayjs().diff(dayjs(order.check_in_date), 'day')
    const calculatedAmount = order.room_price * Math.max(1, actualNights) // 至少1晚
    
    checkoutForm.setFieldsValue({
      actual_check_out_date: dayjs(), // 实际退房日期默认为今天
      actual_amount: calculatedAmount, // 默认使用按实际天数计算的金额
    })
    setCheckoutModalVisible(true)
  }

  const handleCheckOutSubmit = async () => {
    if (!checkoutOrder) return

    try {
      const values = await checkoutForm.validateFields()
      const actualCheckOutDate = values.actual_check_out_date.format('YYYY-MM-DD')
      const actualAmount = values.actual_amount

      // 检查实际退房日期不能早于入住日期
      if (dayjs(actualCheckOutDate).isBefore(dayjs(checkoutOrder.check_in_date), 'day')) {
        message.error('实际退房日期不能早于入住日期')
        return
      }

      // 更新订单：设置实际退房日期、实际总金额和状态为已退房
      await updateOrder(checkoutOrder.id, {
        check_out_date: actualCheckOutDate, // 更新退房日期为实际退房日期
        total_amount: actualAmount, // 更新为实际房费
        status: 'checked_out',
      })

      message.success('订单已办理退房')
      setCheckoutModalVisible(false)
      setCheckoutOrder(null)
      loadOrders()
      loadAllOrders() // 同时更新日历视图
      loadRooms()
    } catch (error: any) {
      if (error.errorFields) {
        return
      }
      message.error(error.response?.data?.detail || '办理退房失败')
    }
  }

  // 续住：延长订单退房日期
  const handleExtendOrder = (order: Order) => {
    setExtendOrder(order)
    extendForm.resetFields()
    extendForm.setFieldsValue({
      new_check_out_date: dayjs(order.check_out_date), // 默认使用原退房日期
    })
    setExtendModalVisible(true)
  }

  const handleExtendSubmit = async () => {
    if (!extendOrder) return

    try {
      const values = await extendForm.validateFields()
      const newCheckOutDate = values.new_check_out_date.format('YYYY-MM-DD')

      // 检查新退房日期必须晚于原退房日期
      if (dayjs(newCheckOutDate).isBefore(dayjs(extendOrder.check_out_date), 'day') || 
          dayjs(newCheckOutDate).isSame(dayjs(extendOrder.check_out_date), 'day')) {
        message.error('续住日期必须晚于原退房日期')
        return
      }

      // 计算新的总金额（原总金额 + 续住天数 * 房间单价）
      const additionalNights = dayjs(newCheckOutDate).diff(dayjs(extendOrder.check_out_date), 'day')
      const additionalAmount = extendOrder.room_price * additionalNights
      const newTotalAmount = extendOrder.total_amount + additionalAmount

      // 更新订单：延长退房日期并重新计算总金额
      await updateOrder(extendOrder.id, {
        check_out_date: newCheckOutDate,
        total_amount: newTotalAmount,
      })

      message.success(`续住成功，延长${additionalNights}晚，增加费用¥${additionalAmount.toFixed(2)}`)
      setExtendModalVisible(false)
      setExtendOrder(null)
      loadOrders()
      loadAllOrders() // 同时更新日历视图
      loadRooms()
    } catch (error: any) {
      if (error.errorFields) {
        return
      }
      message.error(error.response?.data?.detail || '续住失败')
    }
  }

  // 换房：修改订单的房间
  const handleChangeRoom = (order: Order) => {
    setChangeRoomOrder(order)
    changeRoomForm.resetFields()
    changeRoomForm.setFieldsValue({
      new_room_id: order.room_id, // 默认使用原房间
    })
    setChangeRoomModalVisible(true)
  }

  const handleChangeRoomSubmit = async () => {
    if (!changeRoomOrder) return

    try {
      const values = await changeRoomForm.validateFields()
      const newRoomId = values.new_room_id

      // 检查是否选择了不同的房间
      if (newRoomId === changeRoomOrder.room_id) {
        message.error('请选择不同的房间')
        return
      }

      // 后端会自动检查新房间在订单日期范围内是否有冲突

      // 获取新房间信息，更新订单的房间和价格
      const newRoom = rooms.find((r) => r.id === newRoomId)
      if (!newRoom) {
        message.error('房间不存在')
        return
      }

      // 重新计算总金额（使用新房间的价格）
      const nights = dayjs(changeRoomOrder.check_out_date).diff(
        dayjs(changeRoomOrder.check_in_date),
        'day'
      )
      const newTotalAmount = newRoom.price * nights

      // 更新订单：更换房间、价格和总金额
      await updateOrder(changeRoomOrder.id, {
        room_id: newRoomId,
        room_price: newRoom.price,
        total_amount: newTotalAmount,
      })

      message.success(`换房成功，已更换到${newRoom.room_number}`)
      setChangeRoomModalVisible(false)
      setChangeRoomOrder(null)
      loadOrders()
      loadAllOrders() // 同时更新日历视图
      loadRooms()
    } catch (error: any) {
      if (error.errorFields) {
        return
      }
      message.error(error.response?.data?.detail || '换房失败')
    }
  }

  // 获取可用房间（排除维修状态的房间，编辑时包含当前订单的房间）
  const getAvailableRooms = () => {
    if (editingOrder) {
      // 编辑时，包含当前订单的房间（即使房间状态是维修中）
      return rooms.filter(
        (room) => room.status !== 'maintenance' || room.id === editingOrder.room_id
      )
    }
    // 新建时，排除维修状态的房间，其他状态都可以选择
    return rooms.filter((room) => room.status !== 'maintenance')
  }

  // 表格列
  const columns = [
    {
      title: 'No',
      key: 'index',
      width: 80,
      align: 'center' as const,
      render: (_: any, __: Order, index: number) => {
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
      title: '房间',
      key: 'room',
      render: (_: any, record: Order) => {
        const roomInfo = getRoomInfo(record.room_id)
        return `${roomInfo.room_number} (${roomInfo.room_type})`
      },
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
      title: '天数',
      key: 'nights',
      render: (_: any, record: Order) =>
        calculateNights(record.check_in_date, record.check_out_date),
    },
    {
      title: '总金额',
      dataIndex: 'total_amount',
      key: 'total_amount',
      render: (amount: number) => `¥${amount.toFixed(2)}`,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => getStatusTag(status),
    },
    {
      title: '操作',
      key: 'action',
      width: 200,
      render: (_: any, record: Order) => (
        <Space>
          <Button
            type="link"
            icon={<EyeOutlined />}
            onClick={() => handleViewOrder(record)}
          >
            详情
          </Button>
          {record.status !== 'cancelled' && record.status !== 'checked_out' && (
            <>
              <Button
                type="link"
                icon={<EditOutlined />}
                onClick={() => handleEditOrder(record)}
              >
                编辑
              </Button>
              {record.status === 'confirmed' && (
                <Popconfirm
                  title="确定要办理入住吗？"
                  onConfirm={() => handleCheckInOrder(record)}
                  disabled={!dayjs(record.check_in_date).isSame(dayjs(), 'day')}
                >
                  <Button 
                    type="link" 
                    style={{ color: '#52c41a' }}
                    disabled={!dayjs(record.check_in_date).isSame(dayjs(), 'day')}
                    title={!dayjs(record.check_in_date).isSame(dayjs(), 'day') ? '只能在预定当日办理入住' : ''}
                  >
                    办理入住
                  </Button>
                </Popconfirm>
              )}
              {record.status === 'checked_in' && (
                <>
                  <Button 
                    type="link" 
                    style={{ color: '#1890ff' }}
                    onClick={() => handleCheckOutOrder(record)}
                  >
                    办理退房
                  </Button>
                  <Button 
                    type="link" 
                    style={{ color: '#722ed1' }}
                    onClick={() => handleExtendOrder(record)}
                  >
                    续住
                  </Button>
                  <Button 
                    type="link" 
                    style={{ color: '#13c2c2' }}
                    onClick={() => handleChangeRoom(record)}
                  >
                    换房
                  </Button>
                </>
              )}
              {record.status === 'confirmed' && (
                <Popconfirm
                  title="确定要取消这个订单吗？"
                  onConfirm={() => handleCancelOrder(record)}
                >
                  <Button type="link" danger>
                    取消
                  </Button>
                </Popconfirm>
              )}
            </>
          )}
          <Popconfirm
            title="确定要删除这个订单吗？"
            onConfirm={() => handleDeleteOrder(record.id)}
          >
            <Button type="link" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <div>
      <Tabs defaultActiveKey="list">
        <TabPane tab="列表视图" key="list">
          <div style={{ marginBottom: 16 }}>
            <Space wrap>
              <Select
                style={{ width: 120 }}
                value={statusFilter}
                onChange={setStatusFilter}
                disabled={isSearchingByName}
              >
                <Select.Option value="all">全部状态</Select.Option>
                <Select.Option value="confirmed">已确认</Select.Option>
                <Select.Option value="checked_in">已入住</Select.Option>
                <Select.Option value="checked_out">已退房</Select.Option>
                <Select.Option value="cancelled">已取消</Select.Option>
              </Select>
              <RangePicker
                value={dateRange}
                onChange={(dates) => setDateRange(dates as [Dayjs, Dayjs] | null)}
                allowClear
                disabled={isSearchingByName}
              />
              <Input
                placeholder="输入客户姓名查询历史订单（支持模糊查询）"
                value={customerNameQuery}
                onChange={(e) => setCustomerNameQuery(e.target.value)}
                onPressEnter={handleSearchByName}
                style={{ width: 250 }}
                allowClear
              />
              <Button
                type="primary"
                icon={<SearchOutlined />}
                onClick={handleSearchByName}
              >
                查询
              </Button>
              {isSearchingByName && (
                <Button
                  icon={<ClearOutlined />}
                  onClick={handleClearNameQuery}
                >
                  清除查询
                </Button>
              )}
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={handleCreateOrder}
              >
                新建订单
              </Button>
            </Space>
            {isSearchingByName && (
              <div style={{ marginTop: 8, color: '#1890ff' }}>
                正在查询客户姓名包含"{customerNameQuery}"的历史订单（模糊查询）
              </div>
            )}
          </div>

          <Table
            columns={columns}
            dataSource={orders}
            rowKey="id"
            loading={loading}
            pagination={{
              current: currentPage,
              pageSize: pageSize,
              total: orders.length,
              showTotal: (total) => `共 ${total} 条`,
              onChange: (page, size) => {
                setCurrentPage(page)
                setPageSize(size)
              },
            }}
          />
        </TabPane>
        <TabPane tab="日历视图" key="calendar">
          <div style={{ minHeight: '600px', width: '100%' }}>
            <CalendarView orders={allOrders} onOrdersChange={() => {
              loadOrders()
              loadAllOrders()
            }} />
          </div>
        </TabPane>
      </Tabs>

      {/* 订单编辑/创建模态框 */}
      <Modal
        title={editingOrder ? '编辑订单' : '新建订单'}
        open={orderModalVisible}
        onOk={handleOrderSubmit}
        onCancel={() => setOrderModalVisible(false)}
        okText="确定"
        cancelText="取消"
        width={600}
      >
        <Form form={orderForm} layout="vertical">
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
          <Form.Item name="customer_notes" label="客户备注">
            <Input.TextArea rows={2} placeholder="客户备注（可选）" />
          </Form.Item>
          <Form.Item
            name="room_id"
            label="房间"
            rules={[{ required: true, message: '请选择房间' }]}
          >
            <Select placeholder="请选择房间">
              {getAvailableRooms().map((room) => {
                const roomType = roomTypes.find((t) => t.id === room.room_type_id)
                return (
                  <Select.Option key={room.id} value={room.id}>
                    {room.room_number} - {roomType?.name || '-'} (¥{room.price.toFixed(2)})
                  </Select.Option>
                )
              })}
            </Select>
          </Form.Item>
          <Form.Item
            name="check_in_date"
            label="入住日期"
            rules={[
              { required: true, message: '请选择入住日期' },
              {
                validator: (_: any, value: Dayjs) => {
                  if (!value) return Promise.resolve()
                  const status = orderForm.getFieldValue('status')
                  if (!editingOrder && status === 'checked_in') {
                    if (!dayjs(value).isSame(dayjs(), 'day')) {
                      return Promise.reject(new Error('创建入住订单时，入住日期必须是今天'))
                    }
                  }
                  return Promise.resolve()
                },
              },
            ]}
          >
            <DatePicker 
              style={{ width: '100%' }}
              onChange={() => {
                // 当入住日期改变时，重新验证状态字段
                const status = orderForm.getFieldValue('status')
                if (status === 'checked_in') {
                  orderForm.validateFields(['status'])
                }
              }}
            />
          </Form.Item>
          <Form.Item
            name="check_out_date"
            label="退房日期"
            rules={[{ required: true, message: '请选择退房日期' }]}
          >
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item
            name="room_price"
            label="房间单价"
            rules={[{ required: true, message: '请输入房间单价' }]}
          >
            <InputNumber
              style={{ width: '100%' }}
              min={0}
              precision={2}
              placeholder="请输入房间单价"
            />
          </Form.Item>
          <Form.Item name="deposit" label="押金">
            <InputNumber
              style={{ width: '100%' }}
              min={0}
              precision={2}
              placeholder="押金（可选）"
            />
          </Form.Item>
          <Form.Item name="payment_method" label="支付方式">
            <Select>
              <Select.Option value="cash">现金</Select.Option>
              <Select.Option value="card">网上预订</Select.Option>
              <Select.Option value="alipay">支付宝</Select.Option>
              <Select.Option value="wechat">微信</Select.Option>
            </Select>
          </Form.Item>
          {!editingOrder && (
            <Form.Item 
              name="status" 
              label="订单状态"
              initialValue="confirmed"
              rules={[
                {
                  validator: (_: any, value: string) => {
                    if (value === 'checked_in') {
                      const checkInDate = orderForm.getFieldValue('check_in_date')
                      if (checkInDate && !dayjs(checkInDate).isSame(dayjs(), 'day')) {
                        return Promise.reject(new Error('创建入住订单时，入住日期必须是今天'))
                      }
                    }
                    return Promise.resolve()
                  },
                },
              ]}
            >
              <Select
                onChange={() => {
                  // 当状态改变时，重新验证入住日期
                  const checkInDate = orderForm.getFieldValue('check_in_date')
                  if (checkInDate) {
                    orderForm.validateFields(['check_in_date'])
                  }
                }}
              >
                <Select.Option value="confirmed">预定</Select.Option>
                <Select.Option value="checked_in">入住</Select.Option>
              </Select>
            </Form.Item>
          )}
          <Form.Item name="notes" label="订单备注">
            <Input.TextArea rows={2} placeholder="订单备注（可选）" />
          </Form.Item>
        </Form>
      </Modal>

      {/* 订单详情模态框 */}
      <Modal
        title="订单详情"
        open={detailModalVisible}
        onCancel={() => setDetailModalVisible(false)}
        footer={[
          <Button key="close" onClick={() => setDetailModalVisible(false)}>
            关闭
          </Button>,
        ]}
        width={700}
      >
        {selectedOrder && (
          <Descriptions column={2} bordered>
            <Descriptions.Item label="订单号">
              {selectedOrder.order_number}
            </Descriptions.Item>
            <Descriptions.Item label="订单状态">
              {getStatusTag(selectedOrder.status)}
            </Descriptions.Item>
            <Descriptions.Item label="客户姓名">
              {selectedOrder.customer_name}
            </Descriptions.Item>
            <Descriptions.Item label="客户电话">
              {selectedOrder.customer_phone}
            </Descriptions.Item>
            {selectedOrder.customer_notes && (
              <Descriptions.Item label="客户备注" span={2}>
                {selectedOrder.customer_notes}
              </Descriptions.Item>
            )}
            <Descriptions.Item label="房间">
              {getRoomInfo(selectedOrder.room_id).room_number} (
              {getRoomInfo(selectedOrder.room_id).room_type})
            </Descriptions.Item>
            <Descriptions.Item label="房间单价">
              ¥{selectedOrder.room_price.toFixed(2)}
            </Descriptions.Item>
            <Descriptions.Item label="入住日期">
              {selectedOrder.check_in_date}
            </Descriptions.Item>
            <Descriptions.Item label="退房日期">
              {selectedOrder.check_out_date}
            </Descriptions.Item>
            <Descriptions.Item label="入住天数">
              {calculateNights(
                selectedOrder.check_in_date,
                selectedOrder.check_out_date
              )}{' '}
              晚
            </Descriptions.Item>
            <Descriptions.Item label="总金额">
              ¥{selectedOrder.total_amount.toFixed(2)}
            </Descriptions.Item>
            <Descriptions.Item label="已支付">
              ¥{selectedOrder.paid_amount.toFixed(2)}
            </Descriptions.Item>
            <Descriptions.Item label="押金">
              ¥{selectedOrder.deposit.toFixed(2)}
            </Descriptions.Item>
            <Descriptions.Item label="支付方式">
              {getPaymentMethodTag(selectedOrder.payment_method)}
            </Descriptions.Item>
            {selectedOrder.actual_check_in_time && (
              <Descriptions.Item label="实际入住时间">
                {selectedOrder.actual_check_in_time}
              </Descriptions.Item>
            )}
            {selectedOrder.actual_check_out_time && (
              <Descriptions.Item label="实际退房时间">
                {selectedOrder.actual_check_out_time}
              </Descriptions.Item>
            )}
            {selectedOrder.notes && (
              <Descriptions.Item label="订单备注" span={2}>
                {selectedOrder.notes}
              </Descriptions.Item>
            )}
            <Descriptions.Item label="创建时间">
              {selectedOrder.created_at}
            </Descriptions.Item>
            <Descriptions.Item label="更新时间">
              {selectedOrder.updated_at}
            </Descriptions.Item>
          </Descriptions>
        )}
      </Modal>

      {/* 办理退房模态框 */}
      <Modal
        title="办理退房"
        open={checkoutModalVisible}
        onOk={handleCheckOutSubmit}
        onCancel={() => {
          setCheckoutModalVisible(false)
          setCheckoutOrder(null)
        }}
        okText="确认退房"
        cancelText="取消"
        width={500}
      >
        {checkoutOrder && (
          <Form form={checkoutForm} layout="vertical">
            <Descriptions column={1} bordered size="small" style={{ marginBottom: 16 }}>
              <Descriptions.Item label="订单号">{checkoutOrder.order_number}</Descriptions.Item>
              <Descriptions.Item label="客户姓名">{checkoutOrder.customer_name}</Descriptions.Item>
              <Descriptions.Item label="房间">
                {getRoomInfo(checkoutOrder.room_id).room_number} ({getRoomInfo(checkoutOrder.room_id).room_type})
              </Descriptions.Item>
              <Descriptions.Item label="入住日期">{checkoutOrder.check_in_date}</Descriptions.Item>
              <Descriptions.Item label="原定退房日期">{checkoutOrder.check_out_date}</Descriptions.Item>
              <Descriptions.Item label="房间单价">
                ¥{checkoutOrder.room_price.toFixed(2)}/晚
              </Descriptions.Item>
              <Descriptions.Item label="原定总金额">
                ¥{checkoutOrder.total_amount.toFixed(2)}
              </Descriptions.Item>
              <Descriptions.Item label="已付定金">
                <span style={{ color: '#1890ff', fontWeight: 'bold' }}>
                  ¥{checkoutOrder.deposit.toFixed(2)}
                </span>
              </Descriptions.Item>
            </Descriptions>

            <Form.Item
              name="actual_check_out_date"
              label="实际退房日期"
              rules={[
                { required: true, message: '请选择实际退房日期' },
                {
                  validator: (_: any, value: Dayjs) => {
                    if (!value) return Promise.resolve()
                    if (dayjs(value).isBefore(dayjs(checkoutOrder.check_in_date), 'day')) {
                      return Promise.reject(new Error('实际退房日期不能早于入住日期'))
                    }
                    return Promise.resolve()
                  },
                },
              ]}
            >
              <DatePicker
                style={{ width: '100%' }}
                disabledDate={(current) => {
                  return current && current.isBefore(dayjs(checkoutOrder.check_in_date), 'day')
                }}
              />
            </Form.Item>

            <Form.Item
              name="actual_amount"
              label="实际房费"
              rules={[
                { required: true, message: '请输入实际房费' },
                { type: 'number', min: 0, message: '实际房费不能小于0' },
              ]}
            >
              <InputNumber
                style={{ width: '100%' }}
                min={0}
                precision={2}
                placeholder="请输入实际房费"
                prefix="¥"
              />
            </Form.Item>

            <Form.Item label="费用信息" shouldUpdate={(prevValues, currentValues) => 
              prevValues.actual_check_out_date !== currentValues.actual_check_out_date || 
              prevValues.actual_amount !== currentValues.actual_amount
            }>
              {({ getFieldValue }) => {
                const actualCheckOutDate = getFieldValue('actual_check_out_date')
                const actualAmount = getFieldValue('actual_amount')
                if (!actualCheckOutDate || actualAmount === undefined || actualAmount === null) {
                  return <div style={{ padding: '8px 12px', color: '#999' }}>请填写退房信息</div>
                }
                const actualNights = dayjs(actualCheckOutDate).diff(dayjs(checkoutOrder.check_in_date), 'day')
                const calculatedAmount = checkoutOrder.room_price * Math.max(1, actualNights)
                const isEarlyCheckout = dayjs(actualCheckOutDate).isBefore(dayjs(checkoutOrder.check_out_date), 'day')
                return (
                  <div style={{
                    padding: '8px 12px',
                    backgroundColor: '#f0f0f0',
                    borderRadius: 4,
                  }}>
                    <div style={{ marginBottom: 8 }}>
                      <span>实际入住天数：</span>
                      <strong>{actualNights}晚</strong>
                    </div>
                    <div style={{ marginBottom: 8 }}>
                      <span>按天数计算：</span>
                      <strong>¥{calculatedAmount.toFixed(2)}</strong>
                    </div>
                    {isEarlyCheckout && (
                      <div style={{ marginBottom: 8, color: '#fa8c16' }}>
                        <span>提前退房：</span>
                        <span>原定{dayjs(checkoutOrder.check_out_date).diff(dayjs(checkoutOrder.check_in_date), 'day')}晚，实际{actualNights}晚</span>
                      </div>
                    )}
                    {actualAmount !== calculatedAmount && (
                      <div style={{ color: '#1890ff' }}>
                        <span>实际房费已手动调整</span>
                      </div>
                    )}
                  </div>
                )
              }}
            </Form.Item>

            <Form.Item label="尾款（实际房费 - 定金）" shouldUpdate={(prevValues, currentValues) => prevValues.actual_amount !== currentValues.actual_amount}>
              {({ getFieldValue }) => {
                const actualAmount = getFieldValue('actual_amount')
                if (actualAmount === undefined || actualAmount === null) {
                  return <div style={{ padding: '8px 12px', color: '#999' }}>请输入实际房费</div>
                }
                const balance = actualAmount - checkoutOrder.deposit
                return (
                  <div style={{ 
                    padding: '8px 12px', 
                    backgroundColor: '#f0f0f0', 
                    borderRadius: 4,
                    fontSize: 16,
                    fontWeight: 'bold',
                    color: balance >= 0 ? '#52c41a' : '#ff4d4f'
                  }}>
                    ¥{balance.toFixed(2)}
                    {balance < 0 && (
                      <span style={{ marginLeft: 8, fontSize: 12, color: '#ff4d4f' }}>
                        (需退还定金)
                      </span>
                    )}
                    {balance > 0 && (
                      <span style={{ marginLeft: 8, fontSize: 12, color: '#52c41a' }}>
                        (需补交尾款)
                      </span>
                    )}
                    {balance === 0 && (
                      <span style={{ marginLeft: 8, fontSize: 12, color: '#999' }}>
                        (已结清)
                      </span>
                    )}
                  </div>
                )
              }}
            </Form.Item>
          </Form>
        )}
      </Modal>

      {/* 续住模态框 */}
      <Modal
        title="续住"
        open={extendModalVisible}
        onOk={handleExtendSubmit}
        onCancel={() => {
          setExtendModalVisible(false)
          setExtendOrder(null)
        }}
        okText="确认续住"
        cancelText="取消"
        width={500}
      >
        {extendOrder && (
          <Form form={extendForm} layout="vertical">
            <Descriptions column={1} bordered size="small" style={{ marginBottom: 16 }}>
              <Descriptions.Item label="订单号">{extendOrder.order_number}</Descriptions.Item>
              <Descriptions.Item label="客户姓名">{extendOrder.customer_name}</Descriptions.Item>
              <Descriptions.Item label="房间">
                {getRoomInfo(extendOrder.room_id).room_number} ({getRoomInfo(extendOrder.room_id).room_type})
              </Descriptions.Item>
              <Descriptions.Item label="入住日期">{extendOrder.check_in_date}</Descriptions.Item>
              <Descriptions.Item label="原退房日期">{extendOrder.check_out_date}</Descriptions.Item>
              <Descriptions.Item label="房间单价">
                ¥{extendOrder.room_price.toFixed(2)}/晚
              </Descriptions.Item>
              <Descriptions.Item label="原定总金额">
                ¥{extendOrder.total_amount.toFixed(2)}
              </Descriptions.Item>
            </Descriptions>

            <Form.Item
              name="new_check_out_date"
              label="新退房日期"
              rules={[
                { required: true, message: '请选择新退房日期' },
                {
                  validator: (_: any, value: Dayjs) => {
                    if (!value) return Promise.resolve()
                    if (dayjs(value).isBefore(dayjs(extendOrder.check_out_date), 'day') || 
                        dayjs(value).isSame(dayjs(extendOrder.check_out_date), 'day')) {
                      return Promise.reject(new Error('新退房日期必须晚于原退房日期'))
                    }
                    return Promise.resolve()
                  },
                },
              ]}
            >
              <DatePicker
                style={{ width: '100%' }}
                disabledDate={(current) => {
                  return current && (current.isBefore(dayjs(extendOrder.check_out_date), 'day') || 
                                    current.isSame(dayjs(extendOrder.check_out_date), 'day'))
                }}
              />
            </Form.Item>

            <Form.Item label="续住信息" shouldUpdate={(prevValues, currentValues) => prevValues.new_check_out_date !== currentValues.new_check_out_date}>
              {({ getFieldValue }) => {
                const newCheckOutDate = getFieldValue('new_check_out_date')
                if (!newCheckOutDate) {
                  return <div style={{ padding: '8px 12px', color: '#999' }}>请选择新退房日期</div>
                }
                const additionalNights = dayjs(newCheckOutDate).diff(dayjs(extendOrder.check_out_date), 'day')
                const additionalAmount = extendOrder.room_price * additionalNights
                const newTotalAmount = extendOrder.total_amount + additionalAmount
                return (
                  <div style={{
                    padding: '8px 12px',
                    backgroundColor: '#f0f0f0',
                    borderRadius: 4,
                  }}>
                    <div style={{ marginBottom: 8 }}>
                      <span>续住天数：</span>
                      <strong>{additionalNights}晚</strong>
                    </div>
                    <div style={{ marginBottom: 8 }}>
                      <span>增加费用：</span>
                      <strong style={{ color: '#1890ff' }}>¥{additionalAmount.toFixed(2)}</strong>
                    </div>
                    <div>
                      <span>新总金额：</span>
                      <strong style={{ color: '#52c41a' }}>¥{newTotalAmount.toFixed(2)}</strong>
                    </div>
                  </div>
                )
              }}
            </Form.Item>
          </Form>
        )}
      </Modal>

      {/* 换房模态框 */}
      <Modal
        title="换房"
        open={changeRoomModalVisible}
        onOk={handleChangeRoomSubmit}
        onCancel={() => {
          setChangeRoomModalVisible(false)
          setChangeRoomOrder(null)
        }}
        okText="确认换房"
        cancelText="取消"
        width={500}
      >
        {changeRoomOrder && (
          <Form form={changeRoomForm} layout="vertical">
            <Descriptions column={1} bordered size="small" style={{ marginBottom: 16 }}>
              <Descriptions.Item label="订单号">{changeRoomOrder.order_number}</Descriptions.Item>
              <Descriptions.Item label="客户姓名">{changeRoomOrder.customer_name}</Descriptions.Item>
              <Descriptions.Item label="原房间">
                {getRoomInfo(changeRoomOrder.room_id).room_number} ({getRoomInfo(changeRoomOrder.room_id).room_type})
              </Descriptions.Item>
              <Descriptions.Item label="入住日期">{changeRoomOrder.check_in_date}</Descriptions.Item>
              <Descriptions.Item label="退房日期">{changeRoomOrder.check_out_date}</Descriptions.Item>
              <Descriptions.Item label="原房间单价">
                ¥{changeRoomOrder.room_price.toFixed(2)}/晚
              </Descriptions.Item>
              <Descriptions.Item label="原定总金额">
                ¥{changeRoomOrder.total_amount.toFixed(2)}
              </Descriptions.Item>
            </Descriptions>

            <Form.Item
              name="new_room_id"
              label="新房间"
              rules={[{ required: true, message: '请选择新房间' }]}
            >
              <Select placeholder="请选择新房间">
                {rooms
                  .filter((room) => room.id !== changeRoomOrder.room_id)
                  .map((room) => {
                    const roomType = roomTypes.find((t) => t.id === room.room_type_id)
                    return (
                      <Select.Option key={room.id} value={room.id}>
                        {room.room_number} - {roomType?.name || '-'} (¥{room.price.toFixed(2)}/晚)
                        {room.status === 'maintenance' && ' [维修中]'}
                      </Select.Option>
                    )
                  })}
              </Select>
            </Form.Item>

            <Form.Item label="换房信息" shouldUpdate={(prevValues, currentValues) => prevValues.new_room_id !== currentValues.new_room_id}>
              {({ getFieldValue }) => {
                const newRoomId = getFieldValue('new_room_id')
                if (!newRoomId || newRoomId === changeRoomOrder.room_id) {
                  return <div style={{ padding: '8px 12px', color: '#999' }}>请选择新房间</div>
                }
                const newRoom = rooms.find((r) => r.id === newRoomId)
                if (!newRoom) {
                  return null
                }
                const roomType = roomTypes.find((t) => t.id === newRoom.room_type_id)
                const nights = dayjs(changeRoomOrder.check_out_date).diff(
                  dayjs(changeRoomOrder.check_in_date),
                  'day'
                )
                const newTotalAmount = newRoom.price * nights
                const amountDiff = newTotalAmount - changeRoomOrder.total_amount
                return (
                  <div style={{
                    padding: '8px 12px',
                    backgroundColor: '#f0f0f0',
                    borderRadius: 4,
                  }}>
                    <div style={{ marginBottom: 8 }}>
                      <span>新房间：</span>
                      <strong>{newRoom.room_number} ({roomType?.name || '-'})</strong>
                    </div>
                    <div style={{ marginBottom: 8 }}>
                      <span>新房间单价：</span>
                      <strong>¥{newRoom.price.toFixed(2)}/晚</strong>
                    </div>
                    <div style={{ marginBottom: 8 }}>
                      <span>新总金额：</span>
                      <strong style={{ color: '#52c41a' }}>¥{newTotalAmount.toFixed(2)}</strong>
                    </div>
                    {amountDiff !== 0 && (
                      <div>
                        <span>金额变化：</span>
                        <strong style={{ color: amountDiff > 0 ? '#ff4d4f' : '#52c41a' }}>
                          {amountDiff > 0 ? '+' : ''}¥{amountDiff.toFixed(2)}
                        </strong>
                      </div>
                    )}
                  </div>
                )
              }}
            </Form.Item>
          </Form>
        )}
      </Modal>
    </div>
  )
}

export default Orders
