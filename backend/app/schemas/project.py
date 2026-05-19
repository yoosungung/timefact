from typing import Optional
from datetime import date
from pydantic import BaseModel

from enum import Enum

class ProjectGroup(str, Enum):
    BigData = "BigData"
    Cloud = "Cloud"
    Else = "Else"

class ProjectBase(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    bm_no: Optional[str] = None
    group: Optional[ProjectGroup] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    is_active: Optional[bool] = True

class ProjectCreate(ProjectBase):
    name: str

class ProjectUpdate(ProjectBase):
    pass

class ProjectInDBBase(ProjectBase):
    id: int

    class Config:
        from_attributes = True

class Project(ProjectInDBBase):
    pass
