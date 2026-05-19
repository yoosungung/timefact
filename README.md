# TimeFact

R&D 작업 추적 및 시간 기록 시스템

TimeFact는 프로젝트, 작업, 시간 기록을 관리하는 풀스택 웹 애플리케이션입니다.

## 주요 기능

- 🔐 **JWT 인증**: 안전한 토큰 기반 사용자 인증
- 📊 **대시보드**: 주간 작업 현황 및 시간 추적, CSV 내보내기
- 📁 **프로젝트 관리**: 프로젝트 생성, 수정, 조회 및 그룹 분류
- ✅ **작업 관리**: 다중 담당자 할당 및 상태 자동 업데이트
- ⏱️ **시간 기록**: 작업별 시간 기록 및 자동 상태 전환
- 👥 **사용자 관리**: 역할 기반 접근 제어 (일반/관리자)
- 📈 **분석**: 일/주 시간 합계 및 Story Rate 기반 업무량 계산

## 기술 스택

### Backend
- **FastAPI** 0.109.0+ - 고성능 비동기 웹 프레임워크
- **SQLAlchemy** 2.0.25+ - 비동기 ORM (Async)
- **Alembic** 1.13.1+ - 데이터베이스 마이그레이션
- **Pydantic** 2.5.3+ - 데이터 검증
- **JWT** (python-jose) - 토큰 기반 인증
- **bcrypt** - 비밀번호 해싱
- **SQLite** (개발) / **PostgreSQL** (운영)
- **Python** 3.11+

### Frontend
- **React** 19.2.0 - UI 라이브러리 (함수형 컴포넌트 + Hooks)
- **Vite** 7.2.4 - 고속 빌드 도구
- **React Router** 7.12.0 - 클라이언트 라우팅
- **TanStack Query** 5.90.19 - 서버 상태 관리 & 캐싱
- **React Hook Form** 7.71.1 - 폼 처리 & 검증
- **Tailwind CSS** 4.1.18 - 유틸리티 기반 스타일링
- **Headless UI** 2.2.9 - 접근성 높은 UI 컴포넌트
- **Axios** 1.13.2 - HTTP 클라이언트

## 프로젝트 구조

```
timefact/
├── backend/          # FastAPI 백엔드
│   ├── app/
│   │   ├── api/      # API 엔드포인트
│   │   ├── core/     # 설정 및 보안
│   │   ├── crud/     # CRUD 작업
│   │   ├── db/       # 데이터베이스 설정
│   │   ├── models/   # SQLAlchemy 모델
│   │   └── schemas/  # Pydantic 스키마
│   └── alembic/      # 마이그레이션 파일
└── frontend/         # React 프론트엔드
    └── src/
        ├── components/  # 재사용 가능한 컴포넌트
        ├── pages/       # 페이지 컴포넌트
        ├── context/     # React Context
        └── lib/         # 유틸리티 및 API 클라이언트
```

## 시작하기

### 사전 요구사항

- **Python** 3.11+
- **uv** (Python 패키지 매니저)
- **Node.js** 18+
- **npm** 또는 **yarn**

### 빠른 시작

**1. Backend 실행**:
```bash
cd backend
uv sync --frozen              # 의존성 설치
source .venv/bin/activate     # 가상 환경 활성화
alembic upgrade head           # 데이터베이스 마이그레이션
python initial_data.py        # 초기 데이터 생성
uvicorn app.main:app --reload # 개발 서버 실행
```

백엔드 서버: `http://localhost:8000`
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

**기본 관리자 계정**:
- Email: `timefact@didim365.com`
- Password: `timefact2601!`

**2. Frontend 실행**:
```bash
cd frontend
npm install                   # 의존성 설치
npm run dev                   # 개발 서버 실행
```

프론트엔드 서버: `http://localhost:5173`

## 데이터베이스 스키마

### User (사용자)
- 이메일, 비밀번호, 이름, 활성 상태, 관리자 여부, Story Rate

### Project (프로젝트)
- 이름, 설명, BM 번호, 그룹 (BigData/Cloud/Else), 시작/종료일, 활성 상태

### Task (작업)
- 프로젝트 ID, 이름, 설명, 예상 시간, Story Point, 상태 (Planed/Doing/Finish)
- **다중 담당자 지원** (Many-to-Many)

### TimeEntry (시간 기록)
- 사용자 ID, 작업 ID, 날짜, 시간(시간), 설명
- **자동 상태 업데이트**: Planed 작업에 시간 기록 시 자동으로 Doing 상태로 변경

## 환경 변수

**Backend** (`.env` in `backend/`):
```env
DATABASE_URL=sqlite+aiosqlite:///./timefact.db
SECRET_KEY=your-secret-key-change-in-production
BACKEND_CORS_ORIGINS=["http://localhost:5173"]
ACCESS_TOKEN_EXPIRE_MINUTES=11520
```

**Frontend** (`.env` in `frontend/`):
```env
VITE_API_BASE_URL=/api/v1
```

## 프로젝트 문서

- **루트 AGENTS.md**: 전체 프로젝트 가이드라인
- **backend/AGENTS.md**: 백엔드 개발 가이드
- **backend/README.md**: 백엔드 상세 문서
- **frontend/AGENTS.md**: 프론트엔드 개발 가이드
- **frontend/README.md**: 프론트엔드 상세 문서

## 주요 API 엔드포인트

### 인증
- `POST /api/v1/login/access-token` - JWT 토큰 발급

### 사용자 (`/api/v1/users`)
- `GET /me` - 현재 사용자 프로필
- `PUT /me/password` - 비밀번호 변경
- `GET /` - 사용자 목록 (관리자만)
- `POST /`, `PUT /{id}`, `DELETE /{id}` - CRUD (관리자만)

### 프로젝트 (`/api/v1/projects`)
- `GET /` - 프로젝트 목록
- `POST /`, `PUT /{id}` - 생성/수정 (관리자만)

### 작업 (`/api/v1/tasks`)
- `GET /` - 작업 목록 (프로젝트/담당자 필터링 지원)
- `POST /`, `PUT /{id}`, `DELETE /{id}` - CRUD

### 시간 기록 (`/api/v1/time-entries`)
- `GET /` - 자신의 시간 기록 목록
- `POST /`, `PUT /{id}`, `DELETE /{id}` - CRUD (본인 또는 관리자)

### 대시보드 (`/api/v1/dashboard`)
- `GET /weekly` - 주간 분석 (일/주 시간 합계, 사용자/프로젝트별 그룹화)

## 개발 가이드

### 데이터베이스 마이그레이션

```bash
cd backend
alembic revision --autogenerate -m "설명"  # 마이그레이션 생성
alembic upgrade head                        # 적용
alembic downgrade -1                        # 롤백
alembic history                              # 이력 확인
```

### 테스트

```bash
cd backend
pytest                    # 전체 테스트 실행
pytest -v -s              # 상세 출력
pytest tests/test_*.py    # 특정 파일 테스트
```

### 린팅

```bash
cd frontend
npm run lint              # ESLint 실행
```

### 프로덕션 빌드

```bash
cd frontend
npm run build             # dist/ 폴더에 빌드 결과 생성
npm run preview           # 빌드 결과 미리보기
```

## 주요 비즈니스 로직

### 작업 상태 자동화
- **시간 기록 생성 시**: Planed 작업 → Doing 자동 변경
- **작업 상태 변경 시**:
  - Planed → Doing: `start_date` 자동 설정
  - Doing → Finish: `end_date` 자동 설정

### 권한 모델
- **일반 사용자**: 자신이 할당된 작업 및 시간 기록만 수정 가능
- **관리자**: 모든 리소스에 대한 전체 권한

### 대시보드 분석
- **일반 사용자**: 자신의 작업을 프로젝트별로 그룹화
- **관리자**: 모든 사용자의 작업을 사용자/프로젝트별로 그룹화
- **일시간합계**: 선택한 날짜의 작업 시간 합계
- **주시간합계**: 해당 주(월~일)의 작업 시간 합계
- **비율 계산**: 40시간 기준 및 Story Rate 기준 두 가지 방식 제공

## 라이선스

이 프로젝트는 개인/내부 사용을 위한 것입니다.
