# HOSPITAGE: Medical Internship Platform

**Date:** October – December 2025 · 4th-year engineering (ING 4), Project Management module, University of Boumerdès (UMBB)
**Supervisor:** Dr Y. Yahiatene
**Team:** Adel Hettal, Abderrahmane Ferhat, Abdelmalek Benayad Cherif, Amine Malki, Houssem Hafid
**Project summary (PDF):** [docs/project-summary.pdf](docs/project-summary.pdf)

A web platform where medical students find and apply for hospital internships ("stages"), doctors review the applications for the internships they supervise, and an administrator manages hospitals, offers and accounts. It replaces a paper-and-email process. The interface is in French.

## What is in the code

**Students**
- Register and log in (JWT authentication, bcrypt-hashed passwords)
- Browse and filter internship offers, save offers to a list
- Apply to an offer with a cover message, a CV and extra documents (PDF upload)
- Follow the status of each application (pending, accepted, refused)
- Message the supervising doctor

**Doctors (supervisors)**
- Dashboard with pending, accepted and active counts
- List of their internships and the applications received
- Accept or refuse applications, open the uploaded documents, reply by message

**Administrator**
- Overview statistics: users, pending applications, top specialities, supply vs. demand per study year, students per hospital (Chart.js)
- Create, edit and delete hospitals and internship offers

## Stack
- **Frontend:** Vue.js 3, Vite, Vue Router, Pinia, Tailwind CSS, Chart.js, Axios
- **Backend:** Node.js, Express 5, mysql2, JSON Web Tokens, bcryptjs, Multer (uploads), Helmet, express-rate-limit
- **Database:** MySQL

```
backend/
  database.sql          schema (run automatically when the server starts)
  seed_full_data.js     demo data: 14 Algerian hospitals, 50 doctors, 100 students, 60 offers, 200 applications
  src/server.js         Express app
  src/routes/           REST endpoints (auth, stages, candidatures, doctor, admin, messages, ...)
  src/migrations/       SQL migrations used during development
  src/scripts/          maintenance scripts (init DB, create test users, promote a user to admin, ...)
frontend/
  src/views/            pages (home, offers, login/register, student, doctor and admin dashboards)
  src/components/       modals, charts, cards
```

## Run it

Requirements: Node.js 20+ and MySQL 8+ running locally.

**1. Backend**
```bash
cd backend
cp .env.example .env        # then set DB_USER, DB_PASSWORD and a random JWT_SECRET
npm install
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS stages_medecine"
npm start                   # http://localhost:3000, creates the tables from database.sql
```

**2. Demo data (optional, in a second terminal)**
```bash
cd backend
npm run seed:full
```
Every seeded doctor and student has the password `123456`. Pick any email from the `utilisateurs` table to log in. All seeded people are fictional.

To get an administrator account, register a user and promote it in MySQL:
```sql
UPDATE utilisateurs SET role = 'ADMIN' WHERE email = 'you@example.com';
```

**3. Frontend**
```bash
cd frontend
npm install
npm run dev                 # http://localhost:5173
```
The frontend expects the API at `http://localhost:3000/api` (hard-coded in `frontend/src/utils/axios.js`).

### Tested
On 25 Nov 2026 with Node 22 and MySQL 26.10: the server starts, the seed runs, and login, offer listing, applying, saving offers, messaging, the doctor dashboard (stats, applications, accept/refuse) and the admin statistics all return correct data. The frontend builds with `npm run build`.

### Known gaps
These are honest limits of the project as handed in:
- The frontend calls a few endpoints that the backend never implemented: `GET /api/etudiants/me`, `GET /api/candidatures/etudiant/:id/counts`, `GET /api/admin/stats/applications-graph` and the admin user management routes (`POST/PUT/DELETE /api/admin/users`). The matching widgets stay empty or fail.
- `affectations`, `evaluations` and `documents` routes exist in the backend but their tables are not in the schema and the frontend does not use them. They are leftovers from an earlier design.
- `POST /api/auth/register-admin` is open to anyone. Fine for a local demo, not for a real deployment.
- No automated tests.

## Project management deliverables
Project charter, planning and progress reports were produced for the module and are available on request.
