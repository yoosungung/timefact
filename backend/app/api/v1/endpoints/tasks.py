from typing import Any, List, Optional

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app import crud, models, schemas
from app.api import deps

router = APIRouter()


@router.get("/", response_model=List[schemas.task.Task])
async def read_tasks(
    db: AsyncSession = Depends(deps.get_db),
    skip: int = 0,
    limit: int = 100,
    project_id: Optional[int] = None,
    assigned_to_me: bool = False,
    status: Optional[str] = None,
    current_user: models.User = Depends(deps.get_current_active_user),
) -> Any:
    """
    Retrieve tasks.
    """
    if assigned_to_me:
        if project_id:
            all_tasks = await crud.task.get_multi_by_assignee(
                db, user_id=current_user.id, skip=0, limit=1000
            )
            tasks = [t for t in all_tasks if t.project_id == project_id]
        else:
            tasks = await crud.task.get_multi_by_assignee(
                db, user_id=current_user.id, skip=0, limit=1000
            )
    elif project_id:
        tasks = await crud.task.get_multi_by_project(
            db, project_id=project_id, skip=0, limit=1000
        )
    else:
        tasks = await crud.task.get_multi(db, skip=0, limit=1000)

    if status:
        tasks = [t for t in tasks if t.status == status]

    return tasks[skip : skip + limit]


@router.post("/", response_model=schemas.task.Task)
async def create_task(
    *,
    db: AsyncSession = Depends(deps.get_db),
    task_in: schemas.task.TaskCreate,
    current_user: models.User = Depends(deps.get_current_active_user),
) -> Any:
    """
    Create new task.
    """
    task = await crud.task.create(db, obj_in=task_in)
    return task


@router.put("/{task_id}", response_model=schemas.task.Task)
async def update_task(
    *,
    db: AsyncSession = Depends(deps.get_db),
    task_id: int,
    task_in: schemas.task.TaskUpdate,
    current_user: models.User = Depends(deps.get_current_active_user),
) -> Any:
    """
    Update a task.
    """
    task = await crud.task.get(db, id=task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    task = await crud.task.update(db, db_obj=task, obj_in=task_in)
    return task


@router.delete("/{task_id}", response_model=schemas.task.Task)
async def delete_task(
    *,
    db: AsyncSession = Depends(deps.get_db),
    task_id: int,
    current_user: models.User = Depends(deps.get_current_active_superuser),
) -> Any:
    """
    Delete a task.
    """
    task = await crud.task.get(db, id=task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    task = await crud.task.remove(db, id=task_id)
    return task
