# Hayrenzi Smart School System (HSSS)

Full stack starter for a school management platform using:
- React (frontend, Vite + TypeScript)
- Node.js + Express (backend API, TypeScript)
- PostgreSQL (database)
- Prisma ORM
- JWT + bcrypt authentication

## Project Structure

- `frontend`: React UI
- `backend`: Express API and Prisma schema

## Quick Start

1. Install dependencies:
```bash
npm run install:all
```

2. Configure database and auth env values:
- Copy values from `backend/.env.example` into `backend/.env`.
- Update `DATABASE_URL` to your PostgreSQL instance.
- Set a secure `JWT_SECRET`.

3. Generate Prisma client and run migrations:
```bash
cd backend
npm run prisma:generate
npm run prisma:migrate -- --name init
```

4. Run backend:
```bash
npm run dev:backend
```

5. Run frontend (new terminal):
```bash
npm run dev:frontend
```

## Implemented Foundation

- Authentication API with JWT + bcrypt:
	- `POST /api/auth/register`
	- `POST /api/auth/login`
	- `GET /api/auth/me`
- Role-based middleware for protected routes.
- Student Management core API:
	- `POST /api/students` (admin)
	- `GET /api/students` (admin)
	- `GET /api/students/me` (student)
	- `PATCH /api/students/me` (student)
	- `PATCH /api/students/:id` (admin)
	- `DELETE /api/students/:id` (admin)
- Role-based dashboard API:
	- `GET /api/dashboard/me`
	- `GET /api/dashboard/preview/:role`
- Frontend dashboard shell with role switching:
	- Admin view
	- Teacher view
	- Student view
	- Live API fallback to demo data when the backend is offline
- Prisma domain schema covering requirements 2.1 to 2.14 entities.

## Requirement Coverage Status

- 2.1 Authentication & Authorization: `in progress` (core implemented)
- 2.2 Student Management: `in progress` (core CRUD implemented)
- 2.3 Course & Registration: `schema ready`
- 2.4 Grading: `schema ready`
- 2.5 Learning Resource Management: `schema ready`
- 2.6 Library Management: `schema ready`
- 2.7 Dormitory Management: `schema ready`
- 2.8 Cafeteria Management: `schema ready`
- 2.9 Announcement System: `schema ready`
- 2.10 Multi-language Support: `schema ready`
- 2.11 FAQ Chatbot: `schema ready`
- 2.12 Dashboard System: `planned`
- 2.13 Self-Sponsored Application: `schema ready`
- 2.14 Notifications: `schema ready`

## Next Build Steps

1. Add course registration endpoints and role policies.
2. Add grading workflows and GPA/transcript calculations.
3. Add library borrow/return lifecycle endpoints.
4. Add dormitory and cafeteria management endpoints.
5. Build frontend auth flow and role-based dashboards.