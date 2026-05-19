from typing import Any, List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app import crud, models, schemas
from app.api import deps

router = APIRouter()

@router.get("/", response_model=List[schemas.project.Project])
async def read_projects(
    db: AsyncSession = Depends(deps.get_db),
    skip: int = 0,
    limit: int = 100,
    current_user: models.User = Depends(deps.get_current_active_user),
) -> Any:
    """
    Retrieve projects.
    """
    projects = await crud.project.get_multi(db, skip=skip, limit=limit)
    return projects

@router.post("/", response_model=schemas.project.Project)
async def create_project(
    *,
    db: AsyncSession = Depends(deps.get_db),
    project_in: schemas.project.ProjectCreate,
    current_user: models.User = Depends(deps.get_current_active_superuser),
) -> Any:
    """
    Create new project. Only superusers can create projects.
    """
    project = await crud.project.create(db, obj_in=project_in)
    return project

@router.put("/{id}", response_model=schemas.project.Project)
async def update_project(
    *,
    db: AsyncSession = Depends(deps.get_db),
    id: int,
    project_in: schemas.project.ProjectUpdate,
    current_user: models.User = Depends(deps.get_current_active_superuser),
) -> Any:
    """
    Update a project.
    """
    project = await crud.project.get(db, id=id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    project = await crud.project.update(db, db_obj=project, obj_in=project_in)
    return project
