# ClientFlow – CRM & Sales Pipeline Management System

Full-stack multi-tenant SaaS CRM platform featuring a **Next.js (App Router) + TypeScript** frontend and a **Django REST Framework + PostgreSQL + Celery + Redis** backend.

## Repository Structure

```text
ClientFlow/
  backend/                  # Django REST Framework API
    config/
      settings/             # base.py, development.py, production.py, test.py
      celery.py
      urls.py
    apps/
      accounts/             # Custom User, JWT auth, password reset, notification prefs
      organizations/        # Multi-tenant Organization workspace & settings
      teams/                # Team members, roles, invitations
      leads/                # Lead lifecycle, assignment, conversion
      contacts/             # Contact directory & associations
      companies/            # Company profiles & aggregated pipeline metrics
      deals/                # Sales pipeline & stage transition history
      tasks/                # Task tracking & overdue detection
      activities/           # Calls, meetings, emails, notes, follow-ups
      notifications/        # Database notifications & Celery Beat deadline reminders
      analytics/            # Dashboard KPIs, reports, & global search
    common/                 # Shared permissions, mixins, pagination, exceptions, utilities
    media/
    staticfiles/
    requirements.txt
    .env.example
    manage.py
    README.md
  frontend/                 # Next.js App Router CRM Dashboard
    src/
      app/
        (auth)/             # login, register, forgot-password, reset-password
        (dashboard)/        # Overview, leads, contacts, companies, pipeline, tasks, activities, reports, team, settings
      components/           # Modular UI, layout, dashboard, charts, & entity form components
      hooks/                # Custom React hooks
      lib/                  # Axios JWT client, auth helpers, RBAC permissions, formatters
      providers/            # Theme, React Query, Auth, and Toast providers
      schemas/              # Zod form validation schemas
      services/             # Typed API service modules
      types/                # TypeScript domain interfaces
    .env.example
    README.md
  .gitignore
  README.md
```

## Quick Start

### 1. Backend (`backend/`)
1. Create a PostgreSQL database (`clientflow_db`).
2. Configure environment variables:
   ```bash
   cd backend
   cp .env.example .env
   ```
3. Install Python dependencies and migrate:
   ```bash
   pip install -r requirements.txt
   python manage.py migrate
   python manage.py runserver 127.0.0.1:8000
   ```
4. Optional Celery worker & Beat (with Redis on `127.0.0.1:6379`):
   ```bash
   celery -A config worker -l info
   celery -A config beat -l info
   ```
5. API Documentation:
   - Swagger UI: `http://127.0.0.1:8000/api/docs/`
   - ReDoc: `http://127.0.0.1:8000/api/redoc/`

### 2. Frontend (`frontend/`)
1. Configure environment variables:
   ```bash
   cd frontend
   cp .env.example .env.local
   ```
2. Install dependencies and start the development server:
   ```bash
   npm install
   npm run dev
   ```
3. Open `http://localhost:3000`.
