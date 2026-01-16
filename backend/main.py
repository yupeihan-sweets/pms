from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from api import rooms, orders, finance, dashboard

app = FastAPI(title="酒店管理系统 API", version="1.0.0")

# 配置 CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],  # 前端开发服务器地址
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 注册路由
app.include_router(rooms.router, prefix="/api/rooms", tags=["房间"])
app.include_router(orders.router, prefix="/api/orders", tags=["订单"])
app.include_router(finance.router, prefix="/api/finance", tags=["财务"])
app.include_router(dashboard.router, prefix="/api/dashboard", tags=["仪表盘"])


@app.get("/")
def read_root():
    return {"message": "酒店管理系统 API"}


@app.get("/api/health")
def health_check():
    return {"status": "ok"}
