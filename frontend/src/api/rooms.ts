import api from './index'
import { Room, RoomType } from '../types'

// 房型API
export const getRoomTypes = () => api.get<RoomType[]>('/rooms/types')
export const createRoomType = (data: { name: string; base_price: number }) =>
  api.post<RoomType>('/rooms/types', data)
export const updateRoomType = (id: number, data: { name: string; base_price: number }) =>
  api.put<RoomType>(`/rooms/types/${id}`, data)
export const deleteRoomType = (id: number) => api.delete(`/rooms/types/${id}`)

// 房间API
export const getRooms = () => api.get<Room[]>('/rooms')
export const getRoom = (id: number) => api.get<Room>(`/rooms/${id}`)
export const createRoom = (data: {
  room_number: string
  room_type_id: number
  price: number
  status?: string
}) => api.post<Room>('/rooms', data)
export const updateRoom = (id: number, data: {
  room_number: string
  room_type_id: number
  price: number
  status: string
}) => api.put<Room>(`/rooms/${id}`, data)
export const deleteRoom = (id: number) => api.delete(`/rooms/${id}`)
