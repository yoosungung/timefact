# TimeFact Backend

FastAPI backend application for TimeFact - R&D task tracking and time logging system.

## Tech Stack

- **Framework**: FastAPI 0.109.0+
- **ORM**: SQLAlchemy 2.0.25+ (async)
- **Migrations**: Alembic 1.13.1+
- **Validation**: Pydantic 2.5.3+
- **Authentication**: JWT (python-jose)
- **Password Hashing**: bcrypt (passlib)
- **Database**: SQLite (dev) / PostgreSQL (prod)
- **Python**: 3.11+

## Features

- 🔐 **JWT Authentication**: Secure token-based authentication
- 👥 **User Management**: CRUD operations with role-based access
- 📁 **Project Management**: Projects with date ranges and groups
- ✅ **Task Management**: Tasks with many-to-many assignees
- ⏱️ **Time Tracking**: Time entry logging with automatic task status updates
- 📊 **Analytics**: Weekly dashboard with user/project grouping
- 🔄 **Async Operations**: Full async/await support with SQLAlchemy 2.0
- 📝 **Auto Documentation**: Swagger UI and ReDoc
- 🗄️ **Migrations**: Alembic for database version control

## Getting Started

### Prerequisites

- Python 3.11+
- uv (Python package manager)

### Installation

```bash
cd backend
uv sync --frozen
```

### Activate Virtual Environment

```bash
source .venv/bin/activate
```

### Database Setup

```bash
alembic upgrade head
python initial_data.py
```

Default superuser credentials:
- Email: `timefact@didim365.com`
- Password: `timefact2601!`

### Development

```bash
uvicorn app.main:app --reload
```

The API will be available at `http://localhost:8000`

API Documentation:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Project Structure

```
app/
├── api/v1/
│   ├── endpoints/          # API route handlers
│   │   ├── login.py        # Authentication (JWT)
│   │   ├── users.py        # User CRUD
│   │   ├── projects.py     # Project CRUD
│   │   ├── tasks.py        # Task CRUD with assignees
│   │   ├── time_entries.py # Time entry logging
│   │   └── dashboard.py    # Weekly analytics
│   ├── api.py              # Router aggregation
│   └── deps.py             # Dependencies (auth, db)
├── core/
│   ├── config.py           # Settings (Pydantic)
│   └── security.py         # JWT & password hashing
├── crud/
│   ├── base.py             # Generic CRUD base class
│   ├── crud_user.py        # User CRUD with auth
│   ├── crud_project.py     # Project CRUD
│   ├── crud_task.py        # Task CRUD with filters
│   └── crud_time_entry.py  # TimeEntry CRUD with date filters
├── db/
│   ├── session.py          # Async SQLAlchemy setup
│   └── base_class.py       # Declarative base
├── models/
│   ├── user.py             # User model
│   ├── project.py          # Project model
│   ├── task.py             # Task model with M2M assignees
│   └── time_entry.py       # TimeEntry model
├── schemas/
│   ├── user.py             # User Pydantic schemas
│   ├── project.py          # Project Pydantic schemas
│   ├── task.py             # Task Pydantic schemas
│   ├── time_entry.py       # TimeEntry Pydantic schemas
│   ├── token.py            # JWT token schemas
│   ├── dashboard.py        # Dashboard response schemas
│   └── msg.py              # Generic message schema
└── main.py                 # FastAPI app entry
```

## Database Models

### User
- Fields: `id`, `email`, `hashed_password`, `full_name`, `is_active`, `is_superuser`, `story_rate`
- Relationships: One-to-many with TimeEntry

### Project
- Fields: `id`, `name`, `description`, `bm_no`, `group` (BigData/Cloud/Else), `start_date`, `end_date`, `is_active`
- Relationships: One-to-many with Task (cascade delete)

### Task
- Fields: `id`, `project_id`, `name`, `description`, `estimated_hours`, `story_point`, `status` (Planed/Doing/Finish), `start_date`, `end_date`
- Relationships: 
  - Many-to-one with Project
  - Many-to-many with User (assignees)
  - One-to-many with TimeEntry (cascade delete)

### TimeEntry
- Fields: `id`, `user_id`, `task_id`, `date`, `hours`, `description`
- Relationships: Many-to-one with User and Task

## API Endpoints

### Authentication
- `POST /api/v1/login/access-token` — Login with email/password, returns JWT

### Users (`/api/v1/users`)
- `GET /me` — Current user profile
- `PUT /me/password` — Update own password
- `GET /` — List users (paginated)
- `POST /` — Create user (superuser only)
- `GET /{user_id}` — Get user by ID
- `PUT /{user_id}` — Update user (superuser only)
- `DELETE /{user_id}` — Delete user (superuser only)

### Projects (`/api/v1/projects`)
- `GET /` — List projects (paginated)
- `POST /` — Create project (superuser only)
- `PUT /{id}` — Update project (superuser only)

### Tasks (`/api/v1/tasks`)
- `GET /` — List tasks (supports `project_id` and `assigned_to_me` filters)
- `POST /` — Create task
- `PUT /{task_id}` — Update task
- `DELETE /{task_id}` — Delete task (superuser only)

### Time Entries (`/api/v1/time-entries`)
- `GET /` — List time entries (own only unless superuser)
- `POST /` — Create time entry
- `PUT /{time_entry_id}` — Update time entry (owner or superuser)
- `DELETE /{time_entry_id}` — Delete time entry (owner or superuser)

### Dashboard (`/api/v1/dashboard`)
- `GET /weekly` — Weekly analytics (supports `week_start`, `selected_date`, `user_id` params)

## Environment Variables

Create `.env` file in backend directory:

```env
PROJECT_NAME=TimeFact
DATABASE_URL=sqlite+aiosqlite:///./timefact.db
SECRET_KEY=your-secret-key-here-change-in-production
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=11520
BACKEND_CORS_ORIGINS=["http://localhost:5173"]
```

## Database Migrations

### Create Migration

```bash
alembic revision --autogenerate -m "Add new field"
```

Review the generated file in `alembic/versions/` before applying.

### Apply Migration

```bash
alembic upgrade head
```

### Rollback Migration

```bash
alembic downgrade -1
```

### View Migration History

```bash
alembic history
alembic current
```

## Key Business Logic

### Task Status Automation

**When creating TimeEntry for "Planed" task**:
- Task status automatically changes to "Doing"

**When updating task status**:
- "Planed" → "Doing": Sets `start_date` to today
- "Doing" → "Finish": Sets `end_date` to today

### Permission Model

**Regular Users**:
- Can read all users
- Can create/update tasks
- Can manage only own time entries

**Superusers**:
- Full CRUD on users, projects, tasks
- Can view all time entries
- Can filter dashboard by user

### Dashboard Analytics

**Regular User View**:
- Shows assigned tasks grouped by project
- Displays weekly logged hours
- Calculates daily logged hours for selected date

**Superuser View**:
- Shows all users' tasks grouped by user/project
- Displays 40h-based and story_rate-based workload ratios
- Supports user filtering

## Testing

```bash
pytest                      # Run all tests
pytest -v -s                # Verbose with output
pytest tests/test_file.py   # Run specific test file
pytest -k "test_name"       # Run specific test
```

## Development Workflow

### Adding New Feature

1. Create model in `app/models/`
2. Create Pydantic schemas in `app/schemas/`
3. Create CRUD operations in `app/crud/`
4. Create API endpoints in `app/api/v1/endpoints/`
5. Register router in `app/api/v1/api.py`
6. Generate migration: `alembic revision --autogenerate -m "description"`
7. Apply migration: `alembic upgrade head`
8. Write tests in `tests/`

### Code Style

- Use async/await consistently
- Use type hints for all functions
- Follow SQLAlchemy 2.0 patterns (Mapped, mapped_column)
- Use Pydantic for input validation
- Use HTTPException for error responses

## Security

- JWT tokens with configurable expiration
- bcrypt password hashing
- OAuth2 password flow
- CORS middleware configured
- SQL injection prevention via ORM
- Input validation with Pydantic

## Performance

- Async I/O with asyncpg/aiosqlite
- Eager loading with selectinload/joinedload
- Database indexes on frequently queried fields
- Pagination support on list endpoints

## Common Issues

### Database Connection Errors
- Ensure async driver is used (`aiosqlite` for SQLite, `asyncpg` for PostgreSQL)
- Check DATABASE_URL in .env file

### Migration Conflicts
- Review auto-generated migrations before applying
- Manually edit migration files if needed

### CORS Errors
- Update `BACKEND_CORS_ORIGINS` in .env to include frontend URL

### Import Errors
- Ensure virtual environment is activated
- Run `uv sync --frozen` to install dependencies

## License

Internal use only.
