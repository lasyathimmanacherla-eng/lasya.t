from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime


class ComplaintCreate(BaseModel):
    title: str = Field(..., min_length=5, max_length=200)
    description: str = Field(..., min_length=10, max_length=2000)
    category: str
    zone: str
    locality: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    reporter_name: str = Field(..., min_length=2, max_length=100)
    reporter_phone: str = Field(..., min_length=10, max_length=15)
    reporter_email: Optional[str] = None


class ComplaintStatusUpdate(BaseModel):
    status: str
    admin_remarks: Optional[str] = None
    priority: Optional[str] = None
    department: Optional[str] = None


class AdminLogin(BaseModel):
    password: str


class ComplaintResponse(BaseModel):
    id: int
    complaint_id: str
    title: str
    description: str
    category: str
    zone: str
    locality: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    image_path: Optional[str] = None
    reporter_name: str
    reporter_phone: str
    reporter_email: Optional[str] = None
    status: str
    department: Optional[str] = None
    priority: str
    admin_remarks: Optional[str] = None
    created_at: str
    updated_at: str

    class Config:
        from_attributes = True


class StatsResponse(BaseModel):
    total: int
    pending: int
    in_progress: int
    resolved: int
    rejected: int
    by_category: dict
    by_zone: dict


class StatusHistoryItem(BaseModel):
    old_status: Optional[str]
    new_status: str
    changed_by: str
    remarks: Optional[str]
    created_at: str
