# ClientFlow Backend API

Production-ready Django REST Framework backend for **ClientFlow – CRM & Sales Pipeline Management System**, built with PostgreSQL, Simple JWT, django-filter, Celery, Redis, CORS Headers, Pillow, and drf-spectacular.

## Architecture

```text
backend/
  config/
    settings/
      base.py
      development.py
      production.py
      test.py
    celery.py
    urls.py
  apps/
    accounts/       # Custom User, JWT auth, password reset, notification preferences
    organizations/  # Multi-tenant Organization workspace & settings
    teams/          # Team members, roles, and invitations
    leads/          # Lead management, assignment, and conversion
    contacts/       # Contact directory & relationships
    companies/      # Account profiles & aggregated metrics
    deals/          # Sales pipeline & stage transition history
    tasks/          # Task scheduling, priorities, & overdue tracking
    activities/     # Calls, meetings, emails, notes, follow-ups
    notifications/  # In-app notifications & Celery deadline reminder tasks
    analytics/      # Dashboard overview, reports, & global search
  common/
    permissions.py  # Organization isolation & role-based permissions
    pagination.py   # DRF standard pagination
    exceptions.py   # Unified error response formatting
    mixins.py       # Organization-scoped ViewSet mixin
    utilities.py    # Pillow image validation & safe Celery dispatch
```

## Setup & PostgreSQL Configuration

1. Create a PostgreSQL database:

```sql
CREATE DATABASE clientflow_db;
```

2. Configure environment variables:

```bash
cp .env.example .env
# Edit .env and set SECRET_KEY, DB_NAME, DB_USER, DB_PASSWORD, DB_HOST, DB_PORT
```

3. Install dependencies and run migrations:

```bash
pip install -r requirements.txt
python manage.py migrate
python manage.py createsuperuser
```

4. Start services:

```bash
# Django API server
python manage.py runserver 127.0.0.1:8000

# Celery worker & beat scheduler (with Redis running on 127.0.0.1:6379)
celery -A config worker -l info
celery -A config beat -l info
```

## API Documentation

- **Swagger UI**: `http://127.0.0.1:8000/api/docs/`
- **ReDoc**: `http://127.0.0.1:8000/api/redoc/`
- **OpenAPI Schema**: `http://127.0.0.1:8000/api/schema/`

## Running Automated Tests

```bash
# Using isolated in-memory test settings:
python manage.py test --settings=config.settings.test -v 2

# Or against PostgreSQL (when DB_PASSWORD is set in .env):
python manage.py test -v 2
```
