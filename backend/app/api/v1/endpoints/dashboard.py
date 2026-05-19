from typing import Any, Optional
from datetime import datetime, date, timedelta
from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_, or_
from sqlalchemy.orm import joinedload, selectinload

from app import models, schemas
from app.api import deps
from app.models.task import Task
from app.models.time_entry import TimeEntry
from app.models.project import Project
from app.models.user import User
from app.schemas.dashboard import (
    DashboardWeeklyResponse,
    ProjectWeeklyData,
    TaskWeeklyData,
    UserWeeklySummary,
)

router = APIRouter()


def get_week_start_end(week_start_str: Optional[str] = None) -> tuple[date, date]:
    """주 시작일과 종료일을 계산합니다."""
    if week_start_str:
        try:
            week_start = datetime.strptime(week_start_str, "%Y-%m-%d").date()
        except ValueError:
            # 잘못된 형식이면 현재 주의 월요일 사용
            today = date.today()
            week_start = today - timedelta(days=today.weekday())
    else:
        # 현재 주의 월요일
        today = date.today()
        week_start = today - timedelta(days=today.weekday())

    week_end = week_start + timedelta(days=6)
    return week_start, week_end


@router.get("/weekly", response_model=DashboardWeeklyResponse)
async def get_weekly_dashboard(
    db: AsyncSession = Depends(deps.get_db),
    week_start: Optional[str] = Query(None, description="주 시작일 (YYYY-MM-DD)"),
    selected_date: Optional[str] = Query(
        None, description="선택한 날짜 (YYYY-MM-DD, 일시간합계 계산용)"
    ),
    user_id: Optional[int] = Query(
        None, description="사용자 ID (Superuser만 사용 가능)"
    ),
    current_user: models.User = Depends(deps.get_current_active_user),
) -> Any:
    """
    주별 Dashboard 데이터를 조회합니다.
    일반 User: 자신의 Task를 Project별로 그룹화
    Superuser: 모든 User의 Task를 User/Project별로 그룹화
    """
    week_start_date, week_end_date = get_week_start_end(week_start)

    if selected_date:
        try:
            selected_date_obj = datetime.strptime(selected_date, "%Y-%m-%d").date()
        except ValueError:
            selected_date_obj = date.today()
    else:
        selected_date_obj = date.today()

    selected_date_start = datetime.combine(selected_date_obj, datetime.min.time())
    selected_date_end = datetime.combine(selected_date_obj, datetime.max.time())

    # 주의 시작과 끝을 datetime으로 변환 (시간 포함)
    week_start_datetime = datetime.combine(week_start_date, datetime.min.time())
    week_end_datetime = datetime.combine(week_end_date, datetime.max.time())

    if current_user.is_superuser:
        # Superuser: 모든 User의 데이터
        if user_id:
            # 특정 User만 조회
            users_query = select(User).filter(
                User.id == user_id, User.is_active == True
            )
        else:
            # 모든 활성 User 조회
            users_query = select(User).filter(User.is_active == True)

        users_result = await db.execute(users_query)
        users = users_result.scalars().all()

        user_summaries = []

        for user in users:
            # 해당 User의 Task 조회 (할당된 Task, start_date가 해당 주에 포함되는 것만)
            from app.models.task import task_assignees

            tasks_query = (
                select(Task)
                .join(task_assignees)
                .options(joinedload(Task.project))
                .filter(
                    and_(
                        task_assignees.c.user_id == user.id,
                        or_(
                            Task.status == "Doing",
                            and_(
                                Task.status == "Planed",
                                Task.start_date <= week_end_date,
                            ),
                            and_(
                                Task.status == "Finish",
                                Task.start_date <= week_end_date,
                                or_(
                                    Task.end_date >= week_start_date,
                                    Task.end_date.is_(None),
                                ),
                            ),
                        ),
                    )
                )
            )
            tasks_result = await db.execute(tasks_query)
            tasks = tasks_result.scalars().all()

            if not tasks:
                continue

            # 해당 주의 TimeEntry 집계
            time_entries_query = (
                select(
                    TimeEntry.task_id, func.sum(TimeEntry.hours).label("total_hours")
                )
                .filter(
                    and_(
                        TimeEntry.user_id == user.id,
                        TimeEntry.date >= week_start_datetime,
                        TimeEntry.date <= week_end_datetime,
                    )
                )
                .group_by(TimeEntry.task_id)
            )
            time_entries_result = await db.execute(time_entries_query)
            time_entries_dict = {
                row.task_id: row.total_hours for row in time_entries_result.all()
            }

            # 선택한 날짜의 일시간합계 계산
            daily_time_entries_query = select(func.sum(TimeEntry.hours)).filter(
                and_(
                    TimeEntry.user_id == user.id,
                    TimeEntry.date >= selected_date_start,
                    TimeEntry.date <= selected_date_end,
                )
            )
            daily_time_result = await db.execute(daily_time_entries_query)
            daily_logged = daily_time_result.scalar() or 0.0

            # Project별로 그룹화
            projects_dict = {}
            total_estimated = 0.0
            total_logged = 0.0

            for task in tasks:
                project_id = task.project_id
                project_name = task.project.name if task.project else "Unknown"

                if project_id not in projects_dict:
                    projects_dict[project_id] = {
                        "project_id": project_id,
                        "project_name": project_name,
                        "tasks": [],
                    }

                logged_hours = time_entries_dict.get(task.id, 0.0) or 0.0
                estimated_hours = task.estimated_hours or 0.0
                ratio = (
                    (logged_hours / estimated_hours * 100)
                    if estimated_hours > 0
                    else 0.0
                )

                total_estimated += estimated_hours
                total_logged += logged_hours

                projects_dict[project_id]["tasks"].append(
                    {
                        "task_id": task.id,
                        "task_name": task.name,
                        "status": task.status or "Planed",
                        "estimated_hours": estimated_hours,
                        "logged_hours": logged_hours,
                        "ratio": ratio,
                        "start_date": task.start_date,
                        "end_date": task.end_date,
                    }
                )

            # 비율 계산
            ratio_40h = (total_logged / 40.0 * 100) if total_logged > 0 else 0.0
            story_rate = user.story_rate or 1.0
            ratio_story_rate = (
                (total_logged / (40.0 * story_rate) * 100) if total_logged > 0 else 0.0
            )

            user_summaries.append(
                {
                    "user_id": user.id,
                    "user_email": user.email,
                    "user_full_name": user.full_name,
                    "story_rate": story_rate,
                    "total_estimated_hours": total_estimated,
                    "total_logged_hours": total_logged,
                    "daily_logged_hours": daily_logged,
                    "ratio_40h": ratio_40h,
                    "ratio_story_rate": ratio_story_rate,
                    "projects": list(projects_dict.values()),
                }
            )

        return DashboardWeeklyResponse(
            week_start=week_start_date,
            week_end=week_end_date,
            selected_date=selected_date_obj,
            data=[],
            user_data=user_summaries,
        )

    else:
        # 일반 User: 자신의 Task만 조회
        # 할당된 Task 조회 (start_date가 해당 주에 포함되는 것만)
        from app.models.task import task_assignees

        tasks_query = (
            select(Task)
            .join(task_assignees)
            .options(joinedload(Task.project))
            .filter(
                and_(
                    task_assignees.c.user_id == current_user.id,
                    or_(
                        Task.status == "Doing",
                        and_(Task.status == "Planed", Task.start_date <= week_end_date),
                        and_(
                            Task.status == "Finish",
                            Task.start_date <= week_end_date,
                            or_(
                                Task.end_date >= week_start_date,
                                Task.end_date.is_(None),
                            ),
                        ),
                    ),
                )
            )
        )
        tasks_result = await db.execute(tasks_query)
        tasks = tasks_result.scalars().all()

        if not tasks:
            return DashboardWeeklyResponse(
                week_start=week_start_date,
                week_end=week_end_date,
                selected_date=selected_date_obj,
                data=[],
                daily_logged_hours=0.0,
                total_logged_hours=0.0,
            )

        # 해당 주의 TimeEntry 집계
        time_entries_query = (
            select(TimeEntry.task_id, func.sum(TimeEntry.hours).label("total_hours"))
            .filter(
                and_(
                    TimeEntry.user_id == current_user.id,
                    TimeEntry.date >= week_start_datetime,
                    TimeEntry.date <= week_end_datetime,
                )
            )
            .group_by(TimeEntry.task_id)
        )
        time_entries_result = await db.execute(time_entries_query)
        time_entries_dict = {
            row.task_id: row.total_hours for row in time_entries_result.all()
        }

        # 선택한 날짜의 일시간합계 계산
        daily_time_entries_query = select(func.sum(TimeEntry.hours)).filter(
            and_(
                TimeEntry.user_id == current_user.id,
                TimeEntry.date >= selected_date_start,
                TimeEntry.date <= selected_date_end,
            )
        )
        daily_time_result = await db.execute(daily_time_entries_query)
        daily_logged = daily_time_result.scalar() or 0.0

        # 주시간합계 계산
        total_logged = sum(time_entries_dict.values())

        # Project별로 그룹화
        projects_dict = {}
        total_estimated = 0.0

        for task in tasks:
            project_id = task.project_id
            project_name = task.project.name if task.project else "Unknown"

            if project_id not in projects_dict:
                projects_dict[project_id] = {
                    "project_id": project_id,
                    "project_name": project_name,
                    "tasks": [],
                }

            logged_hours = time_entries_dict.get(task.id, 0.0) or 0.0
            estimated_hours = task.estimated_hours or 0.0
            ratio = (
                (logged_hours / estimated_hours * 100) if estimated_hours > 0 else 0.0
            )

            total_estimated += estimated_hours

            projects_dict[project_id]["tasks"].append(
                {
                    "task_id": task.id,
                    "task_name": task.name,
                    "status": task.status or "Planed",
                    "estimated_hours": estimated_hours,
                    "logged_hours": logged_hours,
                    "ratio": ratio,
                    "start_date": task.start_date,
                    "end_date": task.end_date,
                }
            )

        ratio_40h = (total_logged / 40.0 * 100) if total_logged > 0 else 0.0
        story_rate = current_user.story_rate or 1.0
        ratio_story_rate = (
            (total_logged / (40.0 * story_rate) * 100) if total_logged > 0 else 0.0
        )

        return DashboardWeeklyResponse(
            week_start=week_start_date,
            week_end=week_end_date,
            selected_date=selected_date_obj,
            data=list(projects_dict.values()),
            daily_logged_hours=daily_logged,
            total_logged_hours=total_logged,
            total_estimated_hours=total_estimated,
            story_rate=story_rate,
            ratio_40h=ratio_40h,
            ratio_story_rate=ratio_story_rate,
        )
