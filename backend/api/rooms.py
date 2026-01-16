from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Optional
import db

router = APIRouter()


class RoomTypeCreate(BaseModel):
    name: str
    base_price: float


class RoomTypeResponse(BaseModel):
    id: int
    name: str
    base_price: float
    created_at: str


class RoomCreate(BaseModel):
    room_number: str
    room_type_id: int
    price: float
    status: str = 'available'


class RoomResponse(BaseModel):
    id: int
    room_number: str
    room_type_id: int
    price: float
    status: str
    created_at: str


@router.get("/types", response_model=List[RoomTypeResponse])
def get_room_types():
    """获取所有房型"""
    query = "SELECT * FROM room_types ORDER BY id"
    return db.execute_query(query)


@router.post("/types", response_model=RoomTypeResponse)
def create_room_type(room_type: RoomTypeCreate):
    """创建房型"""
    query = "INSERT INTO room_types (name, base_price) VALUES (?, ?)"
    room_id = db.execute_insert(query, (room_type.name, room_type.base_price))
    query = "SELECT * FROM room_types WHERE id = ?"
    result = db.execute_query(query, (room_id,))
    if not result:
        raise HTTPException(status_code=404, detail="房型创建失败")
    return result[0]


@router.put("/types/{type_id}", response_model=RoomTypeResponse)
def update_room_type(type_id: int, room_type: RoomTypeCreate):
    """更新房型"""
    query = "UPDATE room_types SET name = ?, base_price = ? WHERE id = ?"
    db.execute_update(query, (room_type.name, room_type.base_price, type_id))
    query = "SELECT * FROM room_types WHERE id = ?"
    result = db.execute_query(query, (type_id,))
    if not result:
        raise HTTPException(status_code=404, detail="房型不存在")
    return result[0]


@router.delete("/types/{type_id}")
def delete_room_type(type_id: int):
    """删除房型"""
    # 检查是否有房间使用此房型
    query = "SELECT COUNT(*) as count FROM rooms WHERE room_type_id = ?"
    result = db.execute_query(query, (type_id,))
    if result[0]['count'] > 0:
        raise HTTPException(status_code=400, detail="该房型下还有房间，无法删除")
    query = "DELETE FROM room_types WHERE id = ?"
    affected = db.execute_update(query, (type_id,))
    if affected == 0:
        raise HTTPException(status_code=404, detail="房型不存在")
    return {"message": "删除成功"}


@router.get("", response_model=List[RoomResponse])
def get_rooms():
    """获取所有房间"""
    query = "SELECT * FROM rooms ORDER BY room_number"
    return db.execute_query(query)


@router.post("", response_model=RoomResponse)
def create_room(room: RoomCreate):
    """创建房间"""
    query = "INSERT INTO rooms (room_number, room_type_id, price, status) VALUES (?, ?, ?, ?)"
    room_id = db.execute_insert(query, (room.room_number, room.room_type_id, room.price, room.status))
    query = "SELECT * FROM rooms WHERE id = ?"
    result = db.execute_query(query, (room_id,))
    if not result:
        raise HTTPException(status_code=404, detail="房间创建失败")
    return result[0]


@router.get("/{room_id}", response_model=RoomResponse)
def get_room(room_id: int):
    """获取单个房间"""
    query = "SELECT * FROM rooms WHERE id = ?"
    result = db.execute_query(query, (room_id,))
    if not result:
        raise HTTPException(status_code=404, detail="房间不存在")
    return result[0]


@router.put("/{room_id}", response_model=RoomResponse)
def update_room(room_id: int, room: RoomCreate):
    """更新房间"""
    query = "UPDATE rooms SET room_number = ?, room_type_id = ?, price = ?, status = ? WHERE id = ?"
    db.execute_update(query, (room.room_number, room.room_type_id, room.price, room.status, room_id))
    return get_room(room_id)


@router.delete("/{room_id}")
def delete_room(room_id: int):
    """删除房间"""
    query = "DELETE FROM rooms WHERE id = ?"
    affected = db.execute_update(query, (room_id,))
    if affected == 0:
        raise HTTPException(status_code=404, detail="房间不存在")
    return {"message": "删除成功"}
