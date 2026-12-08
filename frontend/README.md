# ClientFlow Frontend

Enterprise CRM dashboard built with Next.js (App Router), React, TypeScript, Tailwind CSS, shadcn/ui primitives, Recharts, React Hook Form + Zod, TanStack Query, and Axios.

## Environment Setup

```bash
cp .env.example .env.local
```

Default API base URL in `.env.local`:

```env
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000/api/v1
```

## Development & Production Scripts

```bash
npm install
npm run dev      # Start local dev server
npm run lint     # Run ESLint
npx tsc --noEmit # TypeScript type check
npm run build    # Production build
```

## Implemented Routes

### Authentication
- `/login` — Email/password login with JWT persistence
- `/register` — Account + organization registration
- `/forgot-password` — Password reset request
- `/reset-password` — Token-based password reset

### Protected Dashboard
- `/` — Overview KPIs, Revenue Growth, Lead Acquisition, Sales Pipeline Overview, Upcoming Tasks, Recent Activities, Recent Deals
- `/leads` & `/leads/[id]` — Lead management, filters, pagination, assignment, follow-ups, activity timeline, lead conversion
- `/contacts` & `/contacts/[id]` — Contact directory, profiles, associated company & deals, communication history
- `/companies` & `/companies/[id]` — Company directory, account details, associated contacts & deals
- `/pipeline` — Drag-and-drop 6-stage Kanban board (`New`, `Qualified`, `Proposal`, `Negotiation`, `Won`, `Lost`), list view toggle, Deal Details Drawer
- `/tasks` — Task list + monthly calendar view, priority/status/overdue filters, inline completion
- `/activities` — Calls, meetings, emails, notes, and follow-ups logbook
- `/reports` — Revenue, conversion, sales performance, stage distribution, team leaderboard, and CSV export
- `/team` — Team member directory, invites, role permissions, assigned leads/deals drawer
- `/settings` — Profile, Organization settings, Notification preferences, Security/Password, Theme preferences (Light default / Dark optional)

## Expected Django REST Framework API Endpoints (`NEXT_PUBLIC_API_URL`)

- **Auth**: `POST /auth/login/`, `POST /auth/register/`, `POST /auth/token/refresh/`, `POST /auth/logout/`, `POST /auth/forgot-password/`, `POST /auth/reset-password/`, `GET|PATCH /auth/me/`, `POST /auth/change-password/`
- **Dashboard & Reports**: `GET /dashboard/overview/`, `GET /reports/analytics/`
- **Core CRM**: `GET|POST /leads/`, `GET|PATCH|DELETE /leads/:id/`, `POST /leads/:id/convert/`
- **Contacts & Companies**: `GET|POST /contacts/`, `GET|PATCH|DELETE /contacts/:id/`, `GET|POST /companies/`, `GET|PATCH|DELETE /companies/:id/`
- **Deals, Tasks, Activities**: `GET|POST /deals/`, `GET|PATCH|DELETE /deals/:id/`, `GET|POST /tasks/`, `GET|PATCH|DELETE /tasks/:id/`, `GET|POST /activities/`, `GET|PATCH|DELETE /activities/:id/`
- **Team, Settings, Search, Notifications**: `GET /team/`, `POST /team/invite/`, `GET|PATCH|DELETE /team/:id/`, `GET|PATCH /settings/organization/`, `GET|PATCH /settings/notifications/`, `GET /search/`, `GET /notifications/`, `POST /notifications/:id/read/`, `POST /notifications/read-all/`
