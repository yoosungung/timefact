from typing import Optional, TYPE_CHECKING
from datetime import datetime
from pydantic import BaseModel

if TYPE_CHECKING:
    from app.schemas.task import Task

class TimeEntryBase(BaseModel):
    description: Optional[str] = None
    hours: Optional[float] = None
    task_id: Optional[int] = None

class TimeEntryCreate(TimeEntryBase):
    hours: float
    date: datetime
    task_id: int

class TimeEntryUpdate(TimeEntryBase):
    date: Optional[datetime] = None

class TimeEntryInDBBase(TimeEntryBase):
    id: int
    user_id: int
    date: datetime

    class Config:
        from_attributes = True

class TimeEntry(TimeEntryInDBBase):
    task: Optional["Task"] = None

# Rebuild model to resolve forward references after Task is imported
def _rebuild_time_entry_model():
    try:
        from app.schemas.task import Task
        TimeEntry.model_rebuild()
    except ImportError:
        pass  # Task might not be imported yet, will be rebuilt when needed

_rebuild_time_entry_model()
