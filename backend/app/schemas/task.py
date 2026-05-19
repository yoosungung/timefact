from typing import Optional, List
from pydantic import BaseModel
from app.schemas.user import User
from app.schemas.project import Project
from enum import Enum
from datetime import date

class TaskStatus(str, Enum):
    Planed = "Planed"
    Doing = "Doing"
    Finish = "Finish"

class TaskBase(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    estimated_hours: Optional[float] = None
    story_point: Optional[int] = 1
    project_id: Optional[int] = None
    status: Optional[TaskStatus] = TaskStatus.Planed
    start_date: Optional[date] = None
    end_date: Optional[date] = None

class TaskCreate(TaskBase):
    name: str
    project_id: int
    assignee_ids: Optional[List[int]] = None

class TaskUpdate(TaskBase):
    assignee_ids: Optional[List[int]] = None

class TaskInDBBase(TaskBase):
    id: int

    class Config:
        from_attributes = True

class Task(TaskInDBBase):
    assignees: List[User] = []
    project: Optional[Project] = None