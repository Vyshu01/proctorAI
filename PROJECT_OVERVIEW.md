# ProctorAI — Project Overview

ProctorAI is a full-stack web app for **online CS exams with automated proctoring**. Students take timed, randomized tests. The browser watches for cheating signals (gaze, voice, tab switch, right-click). A single Super Admin reviews results, violations, and proctor settings.

**Useful for:** colleges, training institutes, hiring assessments, and demo / portfolio showcases of exam + proctoring systems.

---

## What the codebase handles today

| Actor | Working use case |
| :--- | :--- |
| **Student** | Register / login with email + strong password |
| **Student** | Pick one of 4 CS subjects and start or retake an exam |
| **Student** | Complete webcam / mic / rules check, then take a 10-question, 45-minute test |
| **Student** | Get a **new non-repeating question set** on each retake until the 150-question pool is used |
| **System** | Flag looking away, missing face, loud audio, tab/window leave, right-click |
| **System** | Auto-fail and terminate the attempt after **3 violations** (admin can change this) |
| **Student** | See score, pass/fail (≥ 60%), personal history, averages, and violation counts |
| **Admin** | Login only (public admin signup is blocked) |
| **Admin** | View platform metrics, student directory, attempt timelines, and live violation logs |
| **Admin** | Toggle eye / voice / tab / right-click detection and set max warnings |

**Out of scope today:** live human proctor video, custom exam builder UI, OTP email, password reset, multi-tenant orgs, mobile apps.

---

## Technologies

| Layer | Stack |
| :--- | :--- |
| **Frontend** | React 18, TypeScript, Vite, React Router, TanStack Query, Tailwind CSS, shadcn/ui |
| **Proctoring (browser)** | TensorFlow.js + MediaPipe Face Mesh, Web Audio API, Page Visibility / blur events |
| **Backend** | Node.js, Express, TypeScript, JWT, bcrypt, Helmet, CORS, rate limiting |
| **Database** | **Neon PostgreSQL** via **Prisma ORM** |
| **Local ports** | Frontend `8080` → proxies `/api` to backend `5000` |

Both servers must run. Frontend alone produces login/API failures.

---

## Database (already in use)

**Engine:** Neon serverless PostgreSQL  
**Access:** `DATABASE_URL` in `server/.env`  
**Schema:** `server/prisma/schema.prisma`

| Table | Purpose |
| :--- | :--- |
| `users` | Students + 1 Super Admin (`admin@proctorai.com`) |
| `exams` | 4 subject exams (Programming, Networking, OS, Other CS) |
| `questions` | ~600 MCQs (150 per subject), options + correct index |
| `exam_attempts` | Start/submit/fail, score, selected question IDs |
| `violation_logs` | Eye / voice / tab-switch / right-click events |
| `proctor_settings` | Detection toggles + max violation limit |
| `email_otps` | Table exists, **not wired** in current login/register |

Seed with `cd server && npm run seed` after `npx prisma db push`.

No extra database is required to run the current product. Keep Neon (or any Postgres) for production; do not switch to local-only JSON unless this is a throwaway demo.

---

## Future enhancements

Pick items that complete a real user journey, not just extra UI.

### 1. Reliable local + cloud run
**Use case:** Anyone clones the repo and can login/exam without a 500.  
**Actions:** One `npm run dev` that starts frontend + backend; health check on the login page; document both ports.

### 2. Email OTP + password reset *(schema already has `email_otps`)*
**Use case:** Student verifies email, then recovers a forgotten password.  
**Actions:** Wire OTP send/verify in `auth.ts`; add reset-token table or reuse OTP; use Nodemailer (already a dependency).

### 3. Admin exam & question builder — **implemented**
**Use case:** Admin creates a new subject, uploads/edits MCQs, sets duration and pool size — no code/seed change.  
**Where:** Admin tab **Exams & Questions**; APIs in `server/src/routes/adminExams.ts`.

### 4. Scheduled / assigned exams
**Use case:** Admin assigns “OS exam, 10 Apr 10:00–11:00” to a student list. Students only see it in that window.  
**DB add:** `exam_schedules` (examId, startAt, endAt, assignedUserIds).

### 5. Persist answers + review
**Use case:** Student and admin reopen an attempt and see each question, chosen option, and correct answer.  
**DB add:** `attempt_answers` (attemptId, questionId, selectedIndex).

### 6. Stronger proctoring evidence — **implemented**
**Use case:** Admin clicks a violation and sees a webcam snapshot and timestamp.  
**DB:** `violation_evidence` (`mediaUrl`, `capturedAt`). Files on disk under `server/uploads/evidence` (not BLOBs).

### 7. Instructor role + institutions
**Use case:** A college has many instructors; each sees only their students. Super Admin stays platform-wide.  
**DB add:** `institutions`, `user.institutionId`, role `instructor`.

### 8. Reports that people actually use
**Use case:** Admin exports student scores and violations for a date range as CSV/PDF.  
**Actions:** `/api/admin/export`; no new DB if answers + attempts already exist.

### 9. Identity check at start — **implemented**
**Use case:** Student registers a face photo on the dashboard; before the test the live webcam is matched to that photo.  
**DB:** `users.photoUrl`; attempt stores `identityVerified` + `identityScore`.

---

## Suggested build order

1. Combined start script + clearer API-down errors  
2. OTP / forgot password (`email_otps` is unused)  
3. Save per-question answers  
4. Admin question/exam editor  
5. Exam schedules  
6. Violation snapshots + CSV export  
7. Instructor + institution tenancy  

---

## Quick run

```bash
# Terminal 1
cd server && npm run dev          # API :5000

# Terminal 2
npm run dev                       # UI  :8080
```

- Student: `http://localhost:8080/student-login`  
- Admin: `http://localhost:8080/admin-login` — `admin@proctorai.com` / `Admin@1234`  
