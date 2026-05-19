import logging
import sys
import os

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.core.config import settings
from app.core.security import get_password_hash
from app.models.user import User
from app.schemas.user import UserCreate

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Create sync engine and session for this script only
# Create sync engine and session for this script only
from sqlalchemy.engine.url import make_url

url = make_url(settings.DATABASE_URL)
if url.drivername == "sqlite+aiosqlite":
    url = url.set(drivername="sqlite")

sync_db_url = str(url)
sync_engine = create_engine(sync_db_url, echo=False)
SessionLocal = sessionmaker(bind=sync_engine)


def get_user_by_email(session, email: str):
    """Get user by email (sync version)."""
    return session.query(User).filter(User.email == email).first()


def create_user(session, obj_in: UserCreate) -> User:
    """Create user (sync version)."""
    db_obj = User(
        email=obj_in.email,
        hashed_password=get_password_hash(obj_in.password),
        full_name=obj_in.full_name,
        is_superuser=obj_in.is_superuser,
    )
    session.add(db_obj)
    session.commit()
    session.refresh(db_obj)
    return db_obj


def init() -> int:
    """Initialize database with superuser.

    Returns:
        int: Exit code (0 for success)
    """


    with SessionLocal() as session:
        user = get_user_by_email(session, email="timefact@didim365.com")
        if not user:
            user_in = UserCreate(
                email="timefact@didim365.com",
                password="timefact2601!",
                full_name="TimeFact Admin User",
                is_superuser=True,
                is_active=True,
            )
            create_user(session, obj_in=user_in)
            logger.info("Superuser created")
        else:
            logger.info("Superuser already exists")
        return 0


def main() -> int:
    """Main function.

    Returns:
        int: Exit code
    """
    logger.info("Creating initial data")
    exit_code = init()
    logger.info("Initial data created")
    return exit_code


if __name__ == "__main__":
    sys.exit(main())
