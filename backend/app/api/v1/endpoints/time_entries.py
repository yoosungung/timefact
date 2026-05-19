from typing import Any, List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import joinedload, selectinload

from app import crud, models, schemas
from app.api import deps
from app.models.time_entry import TimeEntry
from app.models.task import Task

router = APIRouter()

@router.get("/", response_model=List[schemas.time_entry.TimeEntry])
async def read_time_entries(
    db: AsyncSession = Depends(deps.get_db),
    skip: int = 0,
    limit: int = 100,
    date: str = None,
    status: str = None,
    own_entries: bool = False,
    current_user: models.User = Depends(deps.get_current_active_user),
) -> Any:
    """
    Retrieve time entries (own entries only unless superuser).
    """
    if current_user.is_superuser and not own_entries:
        time_entries = await crud.time_entry.get_multi(db, skip=skip, limit=limit, date=date, status=status)
    else:
        time_entries = await crud.time_entry.get_multi_by_owner(
            db, user_id=current_user.id, skip=skip, limit=limit, date=date, status=status
        )
    return time_entries

@router.post("/", response_model=schemas.time_entry.TimeEntry)
async def create_time_entry(
    *,
    db: AsyncSession = Depends(deps.get_db),
    time_entry_in: schemas.time_entry.TimeEntryCreate,
    current_user: models.User = Depends(deps.get_current_active_user),
) -> Any:
    """
    Create new time entry.
    """
    # Check task status and update if needed
    task = await crud.task.get(db, id=time_entry_in.task_id)
    if task and task.status == "Planed":
        task_update = schemas.task.TaskUpdate(
            status="Doing",
            start_date=time_entry_in.date.date()
        )
        await crud.task.update(db, db_obj=task, obj_in=task_update)

    time_entry = await crud.time_entry.create_with_owner(
        db, obj_in=time_entry_in, user_id=current_user.id
    )
    return time_entry

@router.put("/{time_entry_id}", response_model=schemas.time_entry.TimeEntry)
async def update_time_entry(
    *,
    db: AsyncSession = Depends(deps.get_db),
    time_entry_id: int,
    time_entry_in: schemas.time_entry.TimeEntryUpdate,
    current_user: models.User = Depends(deps.get_current_active_user),
) -> Any:
    """
    Update a time entry (own entries only unless superuser).
    """
    time_entry = await crud.time_entry.get(db, id=time_entry_id)
    if not time_entry:
        raise HTTPException(status_code=404, detail="Time entry not found")
    
    # Check if user owns the entry or is superuser
    if not current_user.is_superuser and time_entry.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not enough permissions")
    
    updated_entry = await crud.time_entry.update(db, db_obj=time_entry, obj_in=time_entry_in)
    return updated_entry

@router.delete("/{time_entry_id}", response_model=schemas.time_entry.TimeEntry)
async def delete_time_entry(
    *,
    db: AsyncSession = Depends(deps.get_db),
    time_entry_id: int,
    current_user: models.User = Depends(deps.get_current_active_user),
) -> Any:
    """
    Delete a time entry (own entries only unless superuser).
    """
    time_entry = await crud.time_entry.get(db, id=time_entry_id)
    if not time_entry:
        raise HTTPException(status_code=404, detail="Time entry not found")
    
    # Check if user owns the entry or is superuser
    if not current_user.is_superuser and time_entry.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not enough permissions")
    
    await crud.time_entry.remove(db, id=time_entry_id)
    return time_entry
