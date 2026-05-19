from typing import List, Optional
from pydantic import BaseModel
from datetime import date


class TaskWeeklyData(BaseModel):
    task_id: int
    task_name: str
    status: str
    estimated_hours: Optional[float]
    logged_hours: float
    ratio: float
    start_date: Optional[date] = None
    end_date: Optional[date] = None


class ProjectWeeklyData(BaseModel):
    project_id: int
    project_name: str
    tasks: List[TaskWeeklyData]


class UserWeeklySummary(BaseModel):
    user_id: int
    user_email: str
    user_full_name: Optional[str]
    story_rate: float
    total_estimated_hours: float
    total_logged_hours: float
    daily_logged_hours: float
    ratio_40h: float
    ratio_story_rate: float
    projects: List[ProjectWeeklyData]


class DashboardWeeklyResponse(BaseModel):
    week_start: date
    week_end: date
    selected_date: Optional[date] = None  # 선택한 날짜 (일시간합계 계산용)
    data: List[ProjectWeeklyData]  # 일반 User용
    user_data: Optional[List[UserWeeklySummary]] = None  # Superuser용
    daily_logged_hours: Optional[float] = None  # 일반 User용 일시간합계
    total_logged_hours: Optional[float] = None  # 일반 User용 주시간합계
    total_estimated_hours: Optional[float] = None
    story_rate: Optional[float] = None
    ratio_40h: Optional[float] = None
    ratio_story_rate: Optional[float] = None
