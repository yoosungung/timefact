# Backend AGENTS.md

Guidelines for AI coding assistants working on the TimeFact backend codebase.

## Project Overview

FastAPI backend for TimeFact time tracking system with SQLAlchemy 2.0 async ORM and Alembic migrations.

## Essential Commands

```bash
cd backend

uv sync --frozen              # Install dependencies
source .venv/bin/activate    # Activate virtual env

uvicorn app.main:app --reload       # Start dev server (localhost:8000)
alembic upgrade head                 # Apply database migrations
alembic revision --autogenerate -m "description"  # Create migration
python initial_data.py              # Seed initial data

pytest                       # Run all tests
pytest -v -s                 # Verbose with output
```

## Technology Stack

- **Framework**: FastAPI 0.109.0+
- **ORM**: SQLAlchemy 2.0.25+ (async)
- **Migrations**: Alembic 1.13.1+
- **Validation**: Pydantic 2.5.3+
- **Authentication**: python-jose 3.3.0+ (JWT)
- **Password**: passlib 1.7.4+ with bcrypt
- **Database**: SQLite + aiosqlite (dev), PostgreSQL + asyncpg (prod)
- **Python**: 3.11+

## Directory Structure

```
backend/
├── app/
│   ├── api/v1/
│   │   ├── endpoints/          # API route handlers
│   │   │   ├── login.py        # Authentication
│   │   │   ├── users.py        # User management
│   │   │   ├── projects.py     # Project management
│   │   │   ├── tasks.py        # Task management
│   │   │   ├── time_entries.py # Time logging
│   │   │   └── dashboard.py    # Analytics
│   │   ├── api.py              # Router aggregation
│   │   └── deps.py             # Dependencies (auth, db)
│   ├── core/
│   │   ├── config.py           # Settings (Pydantic)
│   │   └── security.py         # JWT & password utils
│   ├── crud/
│   │   ├── base.py             # Generic CRUD base
│   │   ├── crud_user.py        # User operations
│   │   ├── crud_project.py     # Project operations
│   │   ├── crud_task.py        # Task operations
│   │   └── crud_time_entry.py  # TimeEntry operations
│   ├── db/
│   │   ├── session.py          # Async SQLAlchemy setup
│   │   └── base_class.py       # Declarative base
│   ├── models/
│   │   ├── user.py             # User model
│   │   ├── project.py          # Project model
│   │   ├── task.py             # Task model (M2M assignees)
│   │   └── time_entry.py       # TimeEntry model
│   ├── schemas/
│   │   ├── user.py             # User Pydantic schemas
│   │   ├── project.py          # Project Pydantic schemas
│   │   ├── task.py             # Task Pydantic schemas
│   │   ├── time_entry.py       # TimeEntry Pydantic schemas
│   │   ├── token.py            # JWT token schemas
│   │   ├── dashboard.py        # Dashboard response schemas
│   │   └── msg.py              # Generic message schema
│   └── main.py                 # FastAPI app entry
├── alembic/
│   ├── versions/               # Migration files
│   ├── env.py                  # Migration environment
│   └── script.py.mako          # Migration template
├── tests/                      # Test files
├── pyproject.toml              # Dependencies & config
├── alembic.ini                 # Alembic configuration
└── initial_data.py             # Seed data script
```

## Code Style Guidelines

### General Style

- Use **async/await** consistently throughout
- Use **type hints** for all function signatures
- Use **SQLAlchemy 2.0** style (not legacy 1.x)
- Import order: stdlib → third-party → local
- Line length: 88 characters (Ruff default)

### Naming Conventions

- **Variables/Functions**: `snake_case`
- **Classes**: `PascalCase`
- **Constants**: `UPPER_SNAKE_CASE`
- **Private members**: `_private_method`

## Database Models (SQLAlchemy 2.0)

### Model Pattern

```python
from sqlalchemy import String, Integer, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.db.base_class import Base

class MyModel(Base):
    __tablename__ = "my_table"
    
    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(255), index=True)
    optional_field: Mapped[str | None] = mapped_column(String(100))
    
    related_id: Mapped[int] = mapped_column(ForeignKey("other_table.id"))
    related: Mapped["OtherModel"] = relationship(back_populates="my_models")
```

### Relationships

**One-to-Many**:
```python
class Project(Base):
    tasks: Mapped[list["Task"]] = relationship(back_populates="project", cascade="all, delete-orphan")

class Task(Base):
    project_id: Mapped[int] = mapped_column(ForeignKey("project.id"))
    project: Mapped["Project"] = relationship(back_populates="tasks")
```

**Many-to-Many**:
```python
task_assignees = Table(
    "task_assignees",
    Base.metadata,
    Column("task_id", ForeignKey("task.id"), primary_key=True),
    Column("user_id", ForeignKey("user.id"), primary_key=True),
)

class Task(Base):
    assignees: Mapped[list["User"]] = relationship(
        secondary=task_assignees, back_populates="assigned_tasks"
    )
```

## Pydantic Schemas

### Schema Pattern

```python
from pydantic import BaseModel, EmailStr
from datetime import date

class MyModelBase(BaseModel):
    name: str
    description: str | None = None

class MyModelCreate(MyModelBase):
    required_field: str

class MyModelUpdate(MyModelBase):
    name: str | None = None

class MyModel(MyModelBase):
    id: int
    created_at: date
    
    class Config:
        from_attributes = True
```

## CRUD Operations

### Base CRUD

All CRUD classes inherit from `CRUDBase`:

```python
from app.crud.base import CRUDBase
from app.models.my_model import MyModel
from app.schemas.my_schema import MyModelCreate, MyModelUpdate

class CRUDMyModel(CRUDBase[MyModel, MyModelCreate, MyModelUpdate]):
    async def get_by_name(
        self, db: AsyncSession, *, name: str
    ) -> MyModel | None:
        result = await db.execute(
            select(MyModel).filter(MyModel.name == name)
        )
        return result.scalars().first()

my_model = CRUDMyModel(MyModel)
```

### Eager Loading

Use `selectinload` for one-to-many, `joinedload` for many-to-one:

```python
from sqlalchemy.orm import selectinload, joinedload

result = await db.execute(
    select(Task)
    .options(
        selectinload(Task.assignees),
        joinedload(Task.project)
    )
    .filter(Task.id == task_id)
)
task = result.scalars().first()
```

## API Endpoints

### Endpoint Pattern

```python
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Any

from app import models, schemas, crud
from app.api import deps

router = APIRouter()

@router.get("/", response_model=list[schemas.MyModel])
async def read_items(
    db: AsyncSession = Depends(deps.get_db),
    skip: int = 0,
    limit: int = 100,
    current_user: models.User = Depends(deps.get_current_active_user),
) -> Any:
    items = await crud.my_model.get_multi(db, skip=skip, limit=limit)
    return items

@router.post("/", response_model=schemas.MyModel)
async def create_item(
    *,
    db: AsyncSession = Depends(deps.get_db),
    item_in: schemas.MyModelCreate,
    current_user: models.User = Depends(deps.get_current_active_user),
) -> Any:
    item = await crud.my_model.create(db, obj_in=item_in)
    return item

@router.put("/{id}", response_model=schemas.MyModel)
async def update_item(
    *,
    db: AsyncSession = Depends(deps.get_db),
    id: int,
    item_in: schemas.MyModelUpdate,
    current_user: models.User = Depends(deps.get_current_active_user),
) -> Any:
    item = await crud.my_model.get(db, id=id)
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    item = await crud.my_model.update(db, db_obj=item, obj_in=item_in)
    return item
```

### Authentication Dependency

```python
from app.api.deps import get_current_active_superuser

@router.delete("/{id}")
async def delete_item(
    *,
    db: AsyncSession = Depends(deps.get_db),
    id: int,
    current_user: models.User = Depends(deps.get_current_active_superuser),
) -> Any:
    item = await crud.my_model.get(db, id=id)
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    await crud.my_model.remove(db, id=id)
    return {"message": "Item deleted successfully"}
```

## Authentication & Security

### JWT Token Creation

```python
from app.core import security
from datetime import timedelta

access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
access_token = security.create_access_token(
    subject=user.id, expires_delta=access_token_expires
)
```

### Password Hashing

```python
from app.core.security import get_password_hash, verify_password

hashed = get_password_hash("plaintext_password")
is_valid = verify_password("plaintext_password", hashed)
```

### OAuth2 Login

```python
from fastapi.security import OAuth2PasswordRequestForm

@router.post("/login/access-token")
async def login_access_token(
    db: AsyncSession = Depends(deps.get_db),
    form_data: OAuth2PasswordRequestForm = Depends()
) -> Any:
    user = await crud.user.authenticate(
        db, email=form_data.username, password=form_data.password
    )
    if not user:
        raise HTTPException(status_code=400, detail="Incorrect credentials")
    
    access_token = security.create_access_token(subject=user.id)
    return {"access_token": access_token, "token_type": "bearer"}
```

## Database Migrations

### Create Migration

```bash
alembic revision --autogenerate -m "Add new field to users"
```

Review the generated migration file in `alembic/versions/` before applying.

### Apply Migration

```bash
alembic upgrade head
```

### Rollback Migration

```bash
alembic downgrade -1
```

### Migration Pattern

```python
def upgrade() -> None:
    op.add_column('users', sa.Column('new_field', sa.String(100), nullable=True))
    op.create_index('ix_users_new_field', 'users', ['new_field'])

def downgrade() -> None:
    op.drop_index('ix_users_new_field', table_name='users')
    op.drop_column('users', 'new_field')
```

## Configuration

### Settings Pattern

```python
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "TimeFact"
    DATABASE_URL: str = "sqlite+aiosqlite:///./timefact.db"
    SECRET_KEY: str = "CHANGE_THIS_IN_PRODUCTION"
    
    class Config:
        env_file = ".env"
        case_sensitive = True

settings = Settings()
```

### Environment Variables

Create `.env` file in backend directory:

```env
DATABASE_URL=sqlite+aiosqlite:///./timefact.db
SECRET_KEY=your-secret-key-here
BACKEND_CORS_ORIGINS=["http://localhost:5173"]
```

## Common Patterns

### Task Status Automation

```python
if time_entry.task.status == "Planed":
    task_update = schemas.TaskUpdate(status="Doing")
    await crud.task.update(db, db_obj=time_entry.task, obj_in=task_update)
```

### Permission Checks

```python
if not current_user.is_superuser and time_entry.user_id != current_user.id:
    raise HTTPException(status_code=403, detail="Not enough permissions")
```

### Date Handling

```python
from datetime import datetime, date

start_datetime = datetime.combine(date_obj, datetime.min.time())
end_datetime = datetime.combine(date_obj, datetime.max.time())

result = await db.execute(
    select(TimeEntry).filter(
        TimeEntry.date >= start_datetime,
        TimeEntry.date <= end_datetime
    )
)
```

### Aggregations

```python
from sqlalchemy import func

result = await db.execute(
    select(
        TimeEntry.task_id,
        func.sum(TimeEntry.hours).label('total_hours')
    )
    .filter(TimeEntry.user_id == user_id)
    .group_by(TimeEntry.task_id)
)
time_dict = {row.task_id: row.total_hours for row in result.all()}
```

## Testing

### Test Pattern

```python
import pytest
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

@pytest.mark.asyncio
async def test_create_user(
    async_client: AsyncClient,
    db_session: AsyncSession,
    superuser_token_headers: dict
):
    data = {"email": "test@example.com", "password": "testpass"}
    response = await async_client.post(
        "/api/v1/users/",
        headers=superuser_token_headers,
        json=data
    )
    assert response.status_code == 201
    content = response.json()
    assert content["email"] == data["email"]
    assert "id" in content
```

## Error Handling

### HTTP Exceptions

```python
from fastapi import HTTPException

if not item:
    raise HTTPException(status_code=404, detail="Item not found")

if not current_user.is_superuser:
    raise HTTPException(status_code=403, detail="Not enough permissions")

if not crud.user.authenticate(db, email=email, password=password):
    raise HTTPException(status_code=400, detail="Incorrect credentials")
```

### Validation Errors

Pydantic automatically raises 422 for validation errors.

## Development Workflow

1. **New Feature**:
   - Create model in `app/models/`
   - Create schemas in `app/schemas/`
   - Create CRUD in `app/crud/`
   - Create endpoints in `app/api/v1/endpoints/`
   - Add router to `app/api/v1/api.py`
   - Create migration: `alembic revision --autogenerate`
   - Apply migration: `alembic upgrade head`
   - Write tests in `tests/`

2. **Database Changes**:
   - Modify model
   - Generate migration: `alembic revision --autogenerate -m "description"`
   - Review migration file
   - Apply: `alembic upgrade head`

3. **Testing**:
   - Run all tests: `pytest`
   - Run specific test: `pytest tests/test_file.py::test_name`
   - Verbose output: `pytest -v -s`

## Performance Guidelines

- Use `selectinload` / `joinedload` to prevent N+1 queries
- Index frequently queried columns
- Use pagination with `skip` and `limit`
- Use `func.count()` for counting instead of loading all records
- Batch database operations when possible

## Security Guidelines

- Never commit `SECRET_KEY` to version control
- Use environment variables for sensitive data
- Always hash passwords with bcrypt
- Validate all input with Pydantic models
- Use prepared statements (automatic with SQLAlchemy)
- Set appropriate CORS origins

## Common Issues

- **Async/Await**: All DB operations must be `await`ed
- **Session Management**: Use dependency injection, don't create sessions manually
- **Migration Conflicts**: Review auto-generated migrations before applying
- **Type Hints**: SQLAlchemy 2.0 requires `Mapped[Type]` for typed columns
- **Relationships**: Use `back_populates` consistently on both sides

## API Documentation

FastAPI automatically generates interactive documentation:

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`
- OpenAPI JSON: `http://localhost:8000/openapi.json`
