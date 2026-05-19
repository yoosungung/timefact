from typing import List, Any
from datetime import datetime, date

from sqlalchemy import select, and_
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import joinedload, selectinload

from app.crud.base import CRUDBase
from app.models.time_entry import TimeEntry
from app.models.task import Task
from app.schemas.time_entry import TimeEntryCreate, TimeEntryUpdate

class CRUDTimeEntry(CRUDBase[TimeEntry, TimeEntryCreate, TimeEntryUpdate]):
    async def get(self, db: AsyncSession, id: Any) -> TimeEntry:
        result = await db.execute(
            select(TimeEntry)
            .options(
                joinedload(TimeEntry.task).selectinload(Task.assignees),
                joinedload(TimeEntry.task).joinedload(Task.project)
            )
            .filter(TimeEntry.id == id)
        )
        return result.scalars().first()

    async def create_with_owner(
        self, db: AsyncSession, *, obj_in: TimeEntryCreate, user_id: int
    ) -> TimeEntry:
        obj_in_data = obj_in.model_dump()
        db_obj = TimeEntry(**obj_in_data, user_id=user_id)
        db.add(db_obj)
        await db.commit()
        await db.refresh(db_obj)
        # Reload with task relationship and its nested relationships
        result = await db.execute(
            select(TimeEntry)
            .options(
                joinedload(TimeEntry.task).selectinload(Task.assignees),
                joinedload(TimeEntry.task).joinedload(Task.project)
            )
            .filter(TimeEntry.id == db_obj.id)
        )
        return result.scalars().first()

    async def update(
        self,
        db: AsyncSession,
        *,
        db_obj: TimeEntry,
        obj_in: TimeEntryUpdate
    ) -> TimeEntry:
        updated_entry = await super().update(db, db_obj=db_obj, obj_in=obj_in)
        # Reload with task relationship
        result = await db.execute(
            select(TimeEntry)
            .options(
                joinedload(TimeEntry.task).selectinload(Task.assignees),
                joinedload(TimeEntry.task).joinedload(Task.project)
            )
            .filter(TimeEntry.id == updated_entry.id)
        )
        return result.scalars().first()

    async def get_multi_by_owner(
        self, db: AsyncSession, *, user_id: int, skip: int = 0, limit: int = 100, date: str = None, status: str = None
    ) -> List[TimeEntry]:
        query = select(TimeEntry).options(
            joinedload(TimeEntry.task).selectinload(Task.assignees),
            joinedload(TimeEntry.task).joinedload(Task.project)
        ).filter(TimeEntry.user_id == user_id)
        if date:
            # Parse date string and filter by date range (start of day to end of day)
            try:
                filter_date = datetime.fromisoformat(date.replace('Z', '+00:00')) if 'T' in date else datetime.combine(datetime.strptime(date, '%Y-%m-%d').date(), datetime.min.time())
                start_of_day = filter_date.replace(hour=0, minute=0, second=0, microsecond=0)
                end_of_day = filter_date.replace(hour=23, minute=59, second=59, microsecond=999999)
                query = query.filter(and_(TimeEntry.date >= start_of_day, TimeEntry.date <= end_of_day))
            except (ValueError, AttributeError):
                # If parsing fails, try to filter by date string directly
                filter_date = datetime.strptime(date, '%Y-%m-%d').date() if len(date) == 10 else None
                if filter_date:
                    start_of_day = datetime.combine(filter_date, datetime.min.time())
                    end_of_day = datetime.combine(filter_date, datetime.max.time())
                    query = query.filter(and_(TimeEntry.date >= start_of_day, TimeEntry.date <= end_of_day))
        if status:
            query = query.join(Task).filter(Task.status == status)
        result = await db.execute(
            query
            .offset(skip)
            .limit(limit)
        )
        return result.scalars().all()

    async def get_multi(
        self, db: AsyncSession, skip: int = 0, limit: int = 100, date: str = None, status: str = None
    ) -> List[TimeEntry]:
        query = select(TimeEntry).options(
            joinedload(TimeEntry.task).selectinload(Task.assignees),
            joinedload(TimeEntry.task).joinedload(Task.project)
        )
        if date:
            # Parse date string and filter by date range (start of day to end of day)
            try:
                filter_date = datetime.fromisoformat(date.replace('Z', '+00:00')) if 'T' in date else datetime.combine(datetime.strptime(date, '%Y-%m-%d').date(), datetime.min.time())
                start_of_day = filter_date.replace(hour=0, minute=0, second=0, microsecond=0)
                end_of_day = filter_date.replace(hour=23, minute=59, second=59, microsecond=999999)
                query = query.filter(and_(TimeEntry.date >= start_of_day, TimeEntry.date <= end_of_day))
            except (ValueError, AttributeError):
                # If parsing fails, try to filter by date string directly
                filter_date = datetime.strptime(date, '%Y-%m-%d').date() if len(date) == 10 else None
                if filter_date:
                    start_of_day = datetime.combine(filter_date, datetime.min.time())
                    end_of_day = datetime.combine(filter_date, datetime.max.time())
                    query = query.filter(and_(TimeEntry.date >= start_of_day, TimeEntry.date <= end_of_day))
        if status:
            query = query.join(Task).filter(Task.status == status)
        result = await db.execute(
            query
            .offset(skip)
            .limit(limit)
        )
        return result.scalars().all()

time_entry = CRUDTimeEntry(TimeEntry)
