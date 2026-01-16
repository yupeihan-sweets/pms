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
  Tabs,
  Tag,
} from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons'
import { Room, RoomType } from '../types'
import {
  getRooms,
  createRoom,
  updateRoom,
  deleteRoom,
  getRoomTypes,
  createRoomType,
  updateRoomType,
  deleteRoomType,
} from '../api/rooms'

const { TabPane } = Tabs

function Rooms() {
  const [rooms, setRooms] = useState<Room[]>([])
  const [roomTypes, setRoomTypes] = useState<RoomType[]>([])
  const [loading, setLoading] = useState(false)
  const [roomModalVisible, setRoomModalVisible] = useState(false)
  const [typeModalVisible, setTypeModalVisible] = useState(false)
  const [editingRoom, setEditingRoom] = useState<Room | null>(null)
  const [editingType, setEditingType] = useState<RoomType | null>(null)
  const [roomForm] = Form.useForm()
  const [typeForm] = Form.useForm()
  const [searchText, setSearchText] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')

  // 加载数据
  const loadRooms = async () => {
    setLoading(true)
    try {
      const res = await getRooms()
      setRooms(res.data)
    } catch (error) {
      message.error('加载房间列表失败')
    } finally {
      setLoading(false)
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
    loadRooms()
    loadRoomTypes()
  }, [])

  // 房间状态标签
  const getStatusTag = (status: string) => {
    const statusMap: Record<string, { color: string; text: string }> = {
      available: { color: 'green', text: '正常' },
      maintenance: { color: 'orange', text: '维修中' },
    }
    const config = statusMap[status] || { color: 'default', text: status }
    return <Tag color={config.color}>{config.text}</Tag>
  }

  // 房间操作
  const handleCreateRoom = () => {
    setEditingRoom(null)
    roomForm.resetFields()
    setRoomModalVisible(true)
  }

  const handleEditRoom = (room: Room) => {
    setEditingRoom(room)
    roomForm.setFieldsValue({
      room_number: room.room_number,
      room_type_id: room.room_type_id,
      price: room.price,
      status: room.status,
    })
    setRoomModalVisible(true)
  }

  const handleRoomSubmit = async () => {
    try {
      const values = await roomForm.validateFields()
      if (editingRoom) {
        await updateRoom(editingRoom.id, values)
        message.success('房间更新成功')
      } else {
        await createRoom(values)
        message.success('房间创建成功')
      }
      setRoomModalVisible(false)
      loadRooms()
    } catch (error: any) {
      if (error.errorFields) {
        return
      }
      message.error(error.response?.data?.detail || '操作失败')
    }
  }

  const handleDeleteRoom = async (id: number) => {
    try {
      await deleteRoom(id)
      message.success('删除成功')
      loadRooms()
    } catch (error: any) {
      message.error(error.response?.data?.detail || '删除失败')
    }
  }

  // 房型操作
  const handleCreateType = () => {
    setEditingType(null)
    typeForm.resetFields()
    setTypeModalVisible(true)
  }

  const handleEditType = (type: RoomType) => {
    setEditingType(type)
    typeForm.setFieldsValue({
      name: type.name,
      base_price: type.base_price,
    })
    setTypeModalVisible(true)
  }

  const handleTypeSubmit = async () => {
    try {
      const values = await typeForm.validateFields()
      if (editingType) {
        await updateRoomType(editingType.id, values)
        message.success('房型更新成功')
      } else {
        await createRoomType(values)
        message.success('房型创建成功')
      }
      setTypeModalVisible(false)
      loadRoomTypes()
      loadRooms() // 刷新房间列表，因为可能影响房间显示
    } catch (error: any) {
      if (error.errorFields) {
        return
      }
      message.error(error.response?.data?.detail || '操作失败')
    }
  }

  const handleDeleteType = async (id: number) => {
    try {
      await deleteRoomType(id)
      message.success('删除成功')
      loadRoomTypes()
    } catch (error: any) {
      message.error(error.response?.data?.detail || '删除失败')
    }
  }

  // 过滤房间
  const filteredRooms = rooms.filter((room) => {
    const matchSearch = room.room_number.toLowerCase().includes(searchText.toLowerCase())
    const matchStatus = statusFilter === 'all' || room.status === statusFilter
    return matchSearch && matchStatus
  })

  // 房间表格列
  const roomColumns = [
    {
      title: '房间号',
      dataIndex: 'room_number',
      key: 'room_number',
    },
    {
      title: '房型',
      key: 'room_type',
      render: (_: any, record: Room) => {
        const type = roomTypes.find((t) => t.id === record.room_type_id)
        return type?.name || '-'
      },
    },
    {
      title: '价格',
      dataIndex: 'price',
      key: 'price',
      render: (price: number) => `¥${price.toFixed(2)}`,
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
      render: (_: any, record: Room) => (
        <Space>
          <Button
            type="link"
            icon={<EditOutlined />}
            onClick={() => handleEditRoom(record)}
          >
            编辑
          </Button>
          <Popconfirm
            title="确定要删除这个房间吗？"
            onConfirm={() => handleDeleteRoom(record.id)}
          >
            <Button type="link" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  // 房型表格列
  const typeColumns = [
    {
      title: '房型名称',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: '基础价格',
      dataIndex: 'base_price',
      key: 'base_price',
      render: (price: number) => `¥${price.toFixed(2)}`,
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: RoomType) => (
        <Space>
          <Button
            type="link"
            icon={<EditOutlined />}
            onClick={() => handleEditType(record)}
          >
            编辑
          </Button>
          <Popconfirm
            title="确定要删除这个房型吗？"
            onConfirm={() => handleDeleteType(record.id)}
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
      <Tabs defaultActiveKey="rooms">
        <TabPane tab="房间管理" key="rooms">
          <div style={{ marginBottom: 16 }}>
            <Space>
              <Input.Search
                placeholder="搜索房间号"
                style={{ width: 200 }}
                onSearch={setSearchText}
                onChange={(e) => setSearchText(e.target.value)}
                allowClear
              />
              <Select
                style={{ width: 120 }}
                value={statusFilter}
                onChange={setStatusFilter}
              >
                <Select.Option value="all">全部状态</Select.Option>
                <Select.Option value="available">正常</Select.Option>
                <Select.Option value="maintenance">维修中</Select.Option>
              </Select>
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={handleCreateRoom}
              >
                新建房间
              </Button>
            </Space>
          </div>
          <Table
            columns={roomColumns}
            dataSource={filteredRooms}
            rowKey="id"
            loading={loading}
            pagination={{ pageSize: 10 }}
          />
        </TabPane>
        <TabPane tab="房型管理" key="types">
          <div style={{ marginBottom: 16 }}>
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={handleCreateType}
            >
              新建房型
            </Button>
          </div>
          <Table
            columns={typeColumns}
            dataSource={roomTypes}
            rowKey="id"
            pagination={{ pageSize: 10 }}
          />
        </TabPane>
      </Tabs>

      {/* 房间编辑/创建模态框 */}
      <Modal
        title={editingRoom ? '编辑房间' : '新建房间'}
        open={roomModalVisible}
        onOk={handleRoomSubmit}
        onCancel={() => setRoomModalVisible(false)}
        okText="确定"
        cancelText="取消"
      >
        <Form form={roomForm} layout="vertical">
          <Form.Item
            name="room_number"
            label="房间号"
            rules={[{ required: true, message: '请输入房间号' }]}
          >
            <Input placeholder="例如：101" disabled={!!editingRoom} />
          </Form.Item>
          <Form.Item
            name="room_type_id"
            label="房型"
            rules={[{ required: true, message: '请选择房型' }]}
          >
            <Select placeholder="请选择房型">
              {roomTypes.map((type) => (
                <Select.Option key={type.id} value={type.id}>
                  {type.name} (¥{type.base_price.toFixed(2)})
                </Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item
            name="price"
            label="价格"
            rules={[{ required: true, message: '请输入价格' }]}
          >
            <InputNumber
              style={{ width: '100%' }}
              min={0}
              precision={2}
              placeholder="请输入价格"
            />
          </Form.Item>
          <Form.Item
            name="status"
            label="房间状态"
            rules={[{ required: true, message: '请选择房间状态' }]}
            initialValue="available"
          >
            <Select>
              <Select.Option value="available">正常</Select.Option>
              <Select.Option value="maintenance">维修中</Select.Option>
            </Select>
          </Form.Item>
        </Form>
      </Modal>

      {/* 房型编辑/创建模态框 */}
      <Modal
        title={editingType ? '编辑房型' : '新建房型'}
        open={typeModalVisible}
        onOk={handleTypeSubmit}
        onCancel={() => setTypeModalVisible(false)}
        okText="确定"
        cancelText="取消"
      >
        <Form form={typeForm} layout="vertical">
          <Form.Item
            name="name"
            label="房型名称"
            rules={[{ required: true, message: '请输入房型名称' }]}
          >
            <Input placeholder="例如：标准间" />
          </Form.Item>
          <Form.Item
            name="base_price"
            label="基础价格"
            rules={[{ required: true, message: '请输入基础价格' }]}
          >
            <InputNumber
              style={{ width: '100%' }}
              min={0}
              precision={2}
              placeholder="请输入基础价格"
            />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default Rooms
