from typing import List, Any, Dict, Union
from datetime import date

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload, joinedload

from app.crud.base import CRUDBase
from app.models.task import Task
from app.models.user import User
from app.schemas.task import TaskCreate, TaskUpdate


class CRUDTask(CRUDBase[Task, TaskCreate, TaskUpdate]):
    async def get(self, db: AsyncSession, id: Any) -> Task:
        result = await db.execute(
            select(Task)
            .options(selectinload(Task.assignees), joinedload(Task.project))
            .filter(Task.id == id)
        )
        return result.scalars().first()

    async def get_multi(
        self, db: AsyncSession, skip: int = 0, limit: int = 100
    ) -> List[Task]:
        result = await db.execute(
            select(Task)
            .options(selectinload(Task.assignees), joinedload(Task.project))
            .order_by(Task.start_date.asc().nullslast())
            .offset(skip)
            .limit(limit)
        )
        return result.scalars().all()

    async def create(self, db: AsyncSession, *, obj_in: TaskCreate) -> Task:
        obj_in_data = obj_in.model_dump(exclude_unset=True)
        assignee_ids = obj_in_data.pop("assignee_ids", [])
        db_obj = Task(**obj_in_data)
        if assignee_ids:
            result = await db.execute(select(User).where(User.id.in_(assignee_ids)))
            users = result.scalars().all()
            db_obj.assignees = list(users)

        db.add(db_obj)
        await db.commit()
        await db.refresh(db_obj, attribute_names=["assignees"])
        # Reload with assignees and project
        result = await db.execute(
            select(Task)
            .options(selectinload(Task.assignees), joinedload(Task.project))
            .filter(Task.id == db_obj.id)
        )
        return result.scalars().first()

    async def update(
        self,
        db: AsyncSession,
        *,
        db_obj: Task,
        obj_in: Union[TaskUpdate, Dict[str, Any]],
    ) -> Task:
        if isinstance(obj_in, dict):
            update_data = obj_in
        else:
            update_data = obj_in.model_dump(exclude_unset=True)

        assignee_ids = update_data.pop("assignee_ids", None)

        if assignee_ids is not None:
            result = await db.execute(select(User).where(User.id.in_(assignee_ids)))
            users = result.scalars().all()
            db_obj.assignees = list(users)

        # Auto-set start_date when status changes from Planed to Doing
        # Auto-set end_date when status changes from Doing to Finish
        if "status" in update_data:
            new_status = update_data["status"]
            old_status = db_obj.status
            # If status is changing from Planed to Doing and start_date is not set
            if (
                old_status == "Planed"
                and new_status == "Doing"
                and db_obj.start_date is None
            ):
                update_data["start_date"] = date.today()
            # If status is changing from Doing to Finish and end_date is not set
            if (
                old_status == "Doing"
                and new_status == "Finish"
                and db_obj.end_date is None
            ):
                update_data["end_date"] = date.today()

        updated_task = await super().update(db, db_obj=db_obj, obj_in=update_data)
        # Reload with assignees and project
        result = await db.execute(
            select(Task)
            .options(selectinload(Task.assignees), joinedload(Task.project))
            .filter(Task.id == updated_task.id)
        )
        return result.scalars().first()

    async def get_multi_by_project(
        self, db: AsyncSession, *, project_id: int, skip: int = 0, limit: int = 100
    ) -> List[Task]:
        result = await db.execute(
            select(Task)
            .options(selectinload(Task.assignees), joinedload(Task.project))
            .filter(Task.project_id == project_id)
            .order_by(Task.start_date.asc().nullslast())
            .offset(skip)
            .limit(limit)
        )
        return result.scalars().all()

    async def get_multi_by_assignee(
        self, db: AsyncSession, *, user_id: int, skip: int = 0, limit: int = 100
    ) -> List[Task]:
        from app.models.task import task_assignees

        result = await db.execute(
            select(Task)
            .join(task_assignees)
            .options(selectinload(Task.assignees), joinedload(Task.project))
            .filter(task_assignees.c.user_id == user_id)
            .order_by(Task.start_date.asc().nullslast())
            .offset(skip)
            .limit(limit)
        )
        return result.scalars().all()


task = CRUDTask(Task)
