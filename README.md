# 🛡️ ProctorAI - AI-Powered Online Examination & Proctoring Platform

![ProctorAI Banner](https://img.shields.io/badge/ProctorAI-Next--Gen%20Online%20Proctoring-0284c7?style=for-the-badge&logo=shield)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-blue?style=for-the-badge&logo=typescript)
![React](https://img.shields.io/badge/React-18.3-61dafb?style=for-the-badge&logo=react)
![Node.js](https://img.shields.io/badge/Node.js-18+-green?style=for-the-badge&logo=node.js)
![PostgreSQL](https://img.shields.io/badge/Neon-PostgreSQL-00e599?style=for-the-badge&logo=postgresql)
![Prisma](https://img.shields.io/badge/Prisma-ORM-2D3748?style=for-the-badge&logo=prisma)
![Tailwind CSS](https://img.shields.io/badge/TailwindCSS-3.4-38bdf8?style=for-the-badge&logo=tailwindcss)

**ProctorAI** is a full-stack, enterprise-grade AI examination and automated proctoring web application. It combines real-time multi-modal computer vision and audio analysis (webcam eye-gaze tracking, ambient audio decibel monitoring, tab/window switch detection, right-click blocking) with dynamic, non-repeating question banks across major Computer Science disciplines.

---

## 📑 Table of Contents
- [🌟 Key Highlights & Innovations](#-key-highlights--innovations)
- [🔄 Full System Workflow & Architecture](#-full-system-workflow--architecture)
- [🔑 Super Admin Policy & Credentials](#-super-admin-policy--credentials)
- [💻 Frontend Architecture & UI Features](#-frontend-architecture--ui-features)
- [⚙️ Backend Architecture & REST API Endpoints](#-backend-architecture--rest-api-endpoints)
- [👁️ AI Proctoring & Anti-Cheating Engine](#-ai-proctoring--anti-cheating-engine)
- [📚 Examination Engine & Question Pool (600 Questions)](#-examination-engine--question-pool-600-questions)
- [🗄️ Database Schema (Neon PostgreSQL & Prisma)](#-database-schema-neon-postgresql--prisma)
- [📂 Project File Structure](#-project-file-structure)
- [🚀 Local Setup & Installation Guide](#-local-setup--installation-guide)
- [🔐 Environment Configuration](#-environment-configuration)
- [🛡️ Security Hardening & Compliance](#-security-hardening--compliance)

---

## 🌟 Key Highlights & Innovations

1. **Multi-Modal AI Proctoring:**
   - **Eye Gaze Tracking:** Uses computer vision landmark analysis to detect looking away (left, right, up, down) and missing face events.
   - **Ambient Audio Analysis:** Web Audio API continuously analyzes decibel levels and frequency spectrum to flag voice or background sound.
   - **Browser Tab & Window Blur Detection:** Instant detection of tab switching or window minimization via HTML5 `visibilitychange` and window `blur` events.
   - **Right-Click & Clipboard Deterrence:** Disables context menu and blocks unauthorized copy-paste operations.
   - **Automated Termination:** Tracks accumulated violations in real time and automatically terminates the exam with a **FAIL** verdict upon reaching the maximum threshold (default: 3 warnings).

2. **Unlimited Retakes & Non-Repeating Question Randomization:**
   - **600 Questions Bank:** 150 questions seeded in each of the 4 Computer Science subject pools.
   - **Smart Historical Sampling:** Each new exam attempt checks the student's previous test history to select unseen questions from the 150 pool, ensuring 0% question repetition across retakes until the entire pool is exhausted.
   - **Fisher-Yates Shuffle:** Questions and options are presented in completely randomized order.

3. **Performance Telemetry & Analytics:**
   - **Student Dashboard:** Real-time calculation of Total Tests Taken, Average Score % (across all scored tests), Personal Best Score %, Passed Exams %, Pass Rate %, and granular violation breakdowns.
   - **Admin Command Center:** Aggregated platform telemetry, student directories with grouped historical attempts, expandable exam timelines, and live proctoring sensitivity sliders.

4. **Streamlined Direct Authentication:**
   - Students register directly with **Email** and **Password** (optional Name).
   - Real-time password criteria badge validation (8+ characters, uppercase, lowercase, numeric digit, special character).
   - Single Super Admin policy strictly enforced at route and database layers.

---

## 🔄 Full System Workflow & Architecture

### High-Level System Architecture

```
                               ┌──────────────────────────────────────────────┐
                               │        Client (React 18 + Vite + TS)         │
                               │   Tailwind CSS • shadcn/ui • Lucide Icons    │
                               └──────────────────────┬───────────────────────┘
                                                      │
                                           HTTP / JWT │ Web Audio & Video API
                                                      ▼
                               ┌──────────────────────────────────────────────┐
                               │       Backend (Express + Node.js + TS)       │
                               │  Port: 5000 • Security Middleware • Router   │
                               └──────────────────────┬───────────────────────┘
                                                      │
                                           Prisma ORM │ Connection Pooling
                                                      ▼
                               ┌──────────────────────────────────────────────┐
                               │           Neon PostgreSQL Database           │
                               │ 600 Question Bank • User Records • Telemetry │
                               └──────────────────────────────────────────────┘
```

### End-to-End User Journey Workflow

```mermaid
flowchart TD
    A[Student Visits ProctorAI] --> B{Existing Account?}
    B -->|No| C[Direct Registration with 5-Criteria Password Validation]
    B -->|Yes| D[Sign In with Email & Password]
    C --> E[Issue JWT Token & Redirect]
    D --> E
    E --> F[Student Dashboard]
    F --> G[Select Subject Exam & Click 'Start Exam' or 'Retake Exam']
    G --> H[Exam Instructions & System Check]
    H --> I[Webcam, Microphone & Screen Checks + Agree to Terms]
    I --> J[POST /api/exams/:id/start]
    J --> K[Query History: Exclude Previous Seen Questions from 150 Pool]
    K --> L[Shuffle & Assign 10 Non-Repeating Questions]
    L --> M[Live Exam Room with Active Multi-Modal AI Proctoring]
    M --> N{Violations Detected?}
    N -->|Yes: Gaze / Audio / Tab-Switch / Right-Click| O[Log Violation & Increment Warning Counter]
    O --> P{Warnings >= Max Limit?}
    P -->|Yes 3 Warnings| Q[Auto-Terminate Exam -> Status: FAILED]
    P -->|No| M
    N -->|No / Completed in Time| R[Submit Answers: POST /api/exams/:id/submit]
    R --> S[Compute Final Score & Pass/Fail Status >= 60%]
    S --> T[Exam Results Page]
    T --> F
    Q --> U[Exam Terminated Page]
    U --> F
```

---

## 🔑 Super Admin Policy & Credentials

ProctorAI operates under a strict **Single Super Admin Policy**. Only one authorized Super Admin account exists in the platform. Public registration endpoints reject any administrative role creation with `403 Forbidden`.

| Parameter | Value |
| :--- | :--- |
| **Admin Login Portal** | `http://localhost:8080/admin-login` |
| **Admin Email** | `admin@proctorai.com` |
| **Admin Password** | `Admin@1234` |
| **Admin Role** | `admin` (Super Administrator) |

---

## 💻 Frontend Architecture & UI Features

The frontend is built with **React 18**, **TypeScript**, **Vite**, **Tailwind CSS**, and **shadcn/ui**, providing an adaptive responsive interface across mobile (375px+), tablet (768px–1024px), and desktop (1200px+) screens.

### Key Pages & Capabilities

1. **Landing Page (`/`)**
   - High-impact dark/light responsive hero showcase with live monitoring preview.
   - Smooth anchor navigation (`#features`, `#how-it-works`, `#about`).
   - Mobile hamburger navigation drawer with animated transitions.

2. **Student Authentication (`/student-login`)**
   - **Direct Registration (No OTP):** Instant account creation with email and password.
   - **Real-Time Password Criteria Validator:** Visual badges turn green as requirements are satisfied:
     - Minimum 8 characters in length
     - At least 1 uppercase letter (`A-Z`)
     - At least 1 lowercase letter (`a-z`)
     - At least 1 numeric digit (`0-9`)
     - At least 1 special character (`!@#$%^&*...`)
   - **Instant Sign In:** Direct JWT issuance and redirection to student dashboard.

3. **Admin Portal Login (`/admin-login`)**
   - Secure login portal for Super Administrator access.

4. **Student Dashboard (`/student-dashboard`)**
   - **Top KPI Analytics:** Tests Taken, Average Score %, Personal Best Score %, Passed Exams %, and Total Violations count.
   - **Subject Assessments Hub:** 4 subject cards with active attempt counters, best scores, latest scores, and "Start Subject Exam" / "Retake Exam" buttons.
   - **Test History & Scores Tab:** Detailed audit cards of every attempt with scores, timestamps, duration, pass/fail status, and violation logs.

5. **System Check & Instructions (`/exam-instructions/:examId`)**
   - Interactive permission check verification for Webcam, Microphone, and Screen.
   - Detailed violation rules checklist and binding agreement terms.

6. **Live Proctored Exam Room (`/exam/:examId`)**
   - Real-time webcam eye tracking and gaze direction indicator.
   - Live ambient audio spectrum detection and decibel threshold monitor.
   - Tab switch detector with anti-cheat deterrence.
   - Question palette with progress tracking and answer selection.
   - Synchronized countdown timer with auto-submission on expiration.

7. **Exam Results & Termination (`/exam-result`, `/exam-terminated`)**
   - Instant score percentage, correct answers count, and pass/fail summary.
   - Transparent violation breakdown and return to dashboard action.

8. **Admin Dashboard (`/admin-dashboard`)**
   - **Overview:** Aggregated KPIs (Total Students, Completed Exams, Terminated Exams, Total Violations) and real-time incident feed.
   - **Students:** Group-by-user directory displaying individual student average scores, best scores, exams taken, pass counts, and expandable attempt history.
   - **Violation Logs:** Granular audit table with timestamps, student email, violation type, and messages.
   - **Settings:** Live proctoring toggles for Eye tracking, Audio detection, Tab-switch detection, Right-click blocking, and maximum violation count.

---

## ⚙️ Backend Architecture & REST API Endpoints

The backend is built with **Node.js**, **Express**, **TypeScript (`tsx`)**, and **Prisma ORM** connected to **Neon PostgreSQL**.

### Security & Middleware Stack
- **Bcrypt Password Hashing:** 10 salt rounds for secure password storage.
- **JWT Authorization:** Bearer token authentication with role-based route guards (`authenticateToken`, `requireAdmin`).
- **Attempt Ownership Validation:** Enforces strict `userId` checks on violation logging, answer submission, and exam termination.
- **Helmet & Rate Limiting:** HTTP security headers and IP rate limiting on authentication routes.

### REST API Endpoints Specification

#### 1. Authentication Routes (`/api/auth`)
| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Register new student with 5-criteria password | No |
| `POST` | `/api/auth/login` | Authenticate student or Super Admin | No |
| `GET` | `/api/auth/me` | Fetch active user session profile | Yes (JWT) |

#### 2. Examination Routes (`/api/exams`)
| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/exams` | List all 4 active subject exams with attempt statistics | Yes (JWT) |
| `GET` | `/api/exams/my-history` | Fetch student's test history and performance metrics | Yes (JWT) |
| `GET` | `/api/exams/:id` | Get single exam details and attempt questions | Yes (JWT) |
| `POST` | `/api/exams/:id/start` | Start/Retake exam with non-repeating randomized questions from 150 pool | Yes (JWT) |
| `POST` | `/api/exams/:id/violation` | Log proctoring violation (auto-terminates at 3 warnings) | Yes (JWT) |
| `POST` | `/api/exams/:id/submit` | Submit answers, calculate score %, and finalize attempt | Yes (JWT) |
| `POST` | `/api/exams/:id/terminate` | Force terminate exam upon fatal violation | Yes (JWT) |

#### 3. Super Admin Routes (`/api/admin`)
| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/admin/overview` | Aggregated platform metrics and recent violation logs | Yes (Admin JWT) |
| `GET` | `/api/admin/students` | All registered students grouped with attempt history | Yes (Admin JWT) |
| `GET` | `/api/admin/violations` | Granular violation audit logs | Yes (Admin JWT) |
| `GET` | `/api/admin/settings` | Retrieve live proctoring configuration | Yes (Admin JWT) |
| `PUT` / `PATCH` | `/api/admin/settings` | Update live proctoring settings and thresholds | Yes (Admin JWT) |

#### 4. System Health (`/api/health`)
| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Health check endpoint and security status | No |

---

## 👁️ AI Proctoring & Anti-Cheating Engine

| Proctoring Feature | Technical Implementation | Action on Violation |
| :--- | :--- | :--- |
| **Eye Gaze Tracking** | Computer vision landmark detection measuring horizontal and vertical gaze deviation from screen center. | Logs warning: `"Looking Away / Left / Right / Up / Down detected"`. |
| **Voice & Noise Detection** | Web Audio API measuring continuous frequency spectrum and decibel thresholds (>30dB over 1.5s). | Logs warning: `"Voice / Background sound detected"`. |
| **Tab / Window Switching** | HTML5 `visibilitychange` & window `blur` event listeners with 3-second debouncing. | Logs warning: `"Tab switch or window minimized detected"`. |
| **Right-Click & Clipboard** | Intercepts `contextmenu`, `copy`, and `paste` DOM events. | Blocks context menu and logs warning: `"Right-click detected"`. |
| **Automated Termination** | Server-enforced violation counter comparing attempt log count against `maxViolations` setting. | Instantly terminates exam session and assigns **FAIL** verdict. |

---

## 📚 Examination Engine & Question Pool (600 Questions)

The database is pre-seeded with **600 technical questions (150 questions per subject)**:

1. **Programming & Data Structures (150 Questions)**
   - Topics: Python, Java, C++, JavaScript, TypeScript, OOP Principles, Arrays, Linked Lists, Stacks, Queues, Binary Trees, AVL Trees, Red-Black Trees, Heaps, Graph Algorithms (BFS/DFS, Dijkstra, Bellman-Ford, Floyd-Warshall), Sorting Complexities, Dynamic Programming, Bit Manipulation.
2. **Computer Networks & Protocols (150 Questions)**
   - Topics: OSI 7-Layer Reference Model, TCP/IP Suite, Routing Protocols (OSPF, BGP, RIP), Subnetting & CIDR, DNS, HTTP/1.1, HTTP/2, HTTP/3, SSL/TLS Handshakes, WebSockets, Firewalls, Network Security.
3. **Operating Systems Architecture (150 Questions)**
   - Topics: Process Lifecycle & PCB, Thread Concurrency & Synchronization (Mutex, Semaphores, Spinlocks), CPU Scheduling (Round Robin, SJF, Priority), Deadlocks & Banker's Algorithm, Virtual Memory & Paging, TLB, Page Replacement (LRU, FIFO, OPT), File Systems & Inodes, System Calls, Disk Scheduling (SCAN, C-SCAN).
4. **Other Computer Science Disciplines (150 Questions)**
   - Topics: Relational Database Design, SQL, Normalization (1NF to BCNF), Indexing (B+ Trees), System Design, ACID Properties, Transaction Isolation Levels, Cybersecurity (XSS, CSRF, SQL Injection), Cryptography (AES, RSA, SHA-256), Computer Architecture (Cache Coherence, Pipelining, RISC/CISC), Software Engineering methodologies.

### 🎲 Non-Repeating Question Sampling Logic

When a student starts or retakes an exam:
1. The server queries all previous attempts by the student for that specific subject.
2. All question IDs already presented to the student are collected into a exclusion set.
3. The server filters the 150-question pool for unseen questions:
   - **If unseen questions >= 10:** Randomly samples 10 questions using the Fisher-Yates algorithm.
   - **If the student has seen all 150 questions:** Automatically resets the cycle and continues sampling randomly, allowing **unlimited retakes** without errors.

---

## 🗄️ Database Schema (Neon PostgreSQL & Prisma)

```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

// User Model (Students and Super Admin)
model User {
  id         String         @id @default(uuid())
  email      String         @unique
  password   String
  name       String
  role       String         @default("student") // "student" | "admin"
  isVerified Boolean        @default(false)
  createdAt  DateTime       @default(now())
  updatedAt  DateTime       @updatedAt
  attempts   ExamAttempt[]
  violations ViolationLog[]

  @@map("users")
}

// Subject Exam Model (150 Questions Pool)
model Exam {
  id              String        @id @default(uuid())
  title           String
  subject         String        // "Programming", "Networking", "Operating Systems", "Other Computer Science"
  category        String        @default("programming") // "programming" | "networking" | "os" | "other_cs"
  description     String?
  durationMinutes Int           @default(45)
  totalQuestions  Int           @default(10) // Questions presented per test
  poolSize        Int           @default(150) // Total questions in database pool
  isActive        Boolean       @default(true)
  createdAt       DateTime      @default(now())
  questions       Question[]
  attempts        ExamAttempt[]

  @@map("exams")
}

// Question Bank Model
model Question {
  id            String   @id @default(uuid())
  examId        String
  exam          Exam     @relation(fields: [examId], references: [id], onDelete: Cascade)
  subject       String   @default("Programming")
  topic         String?
  question      String
  options       String[]
  correctAnswer Int
  order         Int      @default(0)
  createdAt     DateTime @default(now())

  @@map("questions")
}

// Exam Attempt Session Model
model ExamAttempt {
  id                String         @id @default(uuid())
  userId            String
  user              User           @relation(fields: [userId], references: [id], onDelete: Cascade)
  examId            String
  exam              Exam           @relation(fields: [examId], references: [id], onDelete: Cascade)
  questionIds       String[]       // Array of randomized Question IDs for this attempt
  status            String         @default("in-progress") // "in-progress" | "completed" | "failed"
  score             Int?
  correctAnswers    Int?
  totalQuestions    Int?
  terminationReason String?
  startedAt         DateTime       @default(now())
  completedAt       DateTime?
  violations        ViolationLog[]

  @@map("exam_attempts")
}

// Violation Audit Log Model
model ViolationLog {
  id        String      @id @default(uuid())
  attemptId String
  attempt   ExamAttempt @relation(fields: [attemptId], references: [id], onDelete: Cascade)
  userId    String
  user      User        @relation(fields: [userId], references: [id], onDelete: Cascade)
  type      String      // "eye" | "voice" | "right-click" | "tab-switch"
  message   String
  timestamp DateTime    @default(now())

  @@map("violation_logs")
}

// Live Proctoring Configuration Model
model ProctorSettings {
  id                  String   @id @default("default")
  eyeDetection        Boolean  @default(true)
  voiceDetection      Boolean  @default(true)
  rightClickDetection Boolean  @default(true)
  tabSwitchDetection  Boolean  @default(true)
  maxViolations       Int      @default(3)
  updatedAt           DateTime @updatedAt

  @@map("proctor_settings")
}
```

---

## 📂 Project File Structure

```
proctor-pal-main/
├── .gitignore                    # Root gitignore (ignores .env, build output, logs)
├── index.html                    # Main HTML entry with ProctorAI branding & SVG favicon
├── package.json                  # Frontend dependencies & Vite scripts
├── postcss.config.js             # PostCSS Tailwind configuration
├── tailwind.config.ts            # Tailwind styling tokens & theme extensions
├── tsconfig.json                 # TypeScript compiler configuration
├── vite.config.ts                # Vite build configuration (Port 8080)
│
├── public/                       # Static public assets
│   ├── favicon.svg               # ProctorAI security shield vector icon
│   └── placeholder.svg           # Fallback vector asset
│
├── src/                          # Frontend Application Source Code
│   ├── App.tsx                   # Main React routing table & Auth context provider
│   ├── index.css                 # Global design system tokens & animations
│   ├── main.tsx                  # React DOM bootstrap entry
│   │
│   ├── components/               # Reusable UI Components
│   │   ├── FeaturesSection.tsx   # Landing page feature showcase
│   │   ├── Footer.tsx            # Application footer with navigation links
│   │   ├── Header.tsx            # Responsive navbar with mobile drawer
│   │   ├── HeroSection.tsx       # Landing page hero banner & CTA
│   │   ├── HowItWorksSection.tsx # 3-step workflow diagram
│   │   ├── MonitoringPreview.tsx # Interactive webcam proctoring simulation
│   │   ├── ViolationStatusBox.tsx# Live violation status indicator
│   │   └── ui/                   # shadcn/ui components (buttons, dialogs, tabs)
│   │
│   ├── contexts/                 # React Context Providers
│   │   └── AuthContext.tsx       # Authentication state, login, register, logout
│   │
│   ├── hooks/                    # Custom React Hooks
│   │   ├── use-toast.ts          # Toast notification hook
│   │   └── useEyeTracking.ts     # Webcam face mesh & gaze tracking hook
│   │
│   ├── lib/                      # Utilities & API Client
│   │   ├── api.ts                # Full-featured typed REST API client & interfaces
│   │   └── utils.ts              # Classnames merger & helpers
│   │
│   └── pages/                    # Application Views & Pages
│       ├── AdminDashboard.tsx    # Super Admin command center & telemetry
│       ├── AdminLogin.tsx        # Super Admin authentication portal
│       ├── ExamInstructions.tsx  # Pre-exam system check & rules agreement
│       ├── ExamPage.tsx          # Live proctored examination interface
│       ├── ExamResult.tsx        # Post-exam score breakdown & verdict
│       ├── ExamTerminated.tsx    # Violation auto-termination view
│       ├── Index.tsx             # Landing page
│       ├── NotFound.tsx          # 404 handler
│       ├── StudentDashboard.tsx  # Student assessments hub & test history
│       └── StudentLogin.tsx      # Student direct login & registration
│
└── server/                       # Backend Application Source Code
    ├── .env                      # Environment variables (DATABASE_URL, JWT_SECRET)
    ├── .env.example              # Sanitized configuration template
    ├── .gitignore                # Server gitignore
    ├── package.json              # Backend dependencies & scripts
    ├── tsconfig.json             # Backend TypeScript configuration
    │
    ├── prisma/                   # Prisma Database Layer
    │   └── schema.prisma         # Database schema models for Neon PostgreSQL
    │
    └── src/                      # Backend TypeScript Source
        ├── index.ts              # Express server entry point, middleware & routes
        ├── prisma.ts             # Prisma client singleton
        ├── seed.ts               # Database seeder (600 questions, Admin, Settings)
        │
        ├── middleware/           # Express Middleware
        │   └── auth.ts           # JWT authentication & requireAdmin route guards
        │
        ├── routes/               # API Route Handlers
        │   ├── admin.ts          # Admin overview, telemetry & live settings
        │   ├── auth.ts           # Student registration, login & profile
        │   └── exams.ts          # Exam list, start, non-repeating sampling, scoring
        │
        └── utils/                # Security Utilities
            └── security.ts       # 5-criteria password validator & email regex
```

---

## 🚀 Local Setup & Installation Guide

### Prerequisites
- **Node.js** (v18.0.0 or higher)
- **npm** (v9.0.0 or higher)
- Internet connection (for Neon PostgreSQL database connection)

### 1. Clone the Repository

```bash
git clone https://github.com/your-username/proctor-ai.git
cd proctor-ai
```

### 2. Install Dependencies

Install frontend dependencies:
```bash
npm install
```

Install backend dependencies:
```bash
cd server
npm install
cd ..
```

### 3. Configure Environment Variables

Create a `.env` file in the `server/` directory using the provided template:
```bash
cd server
cp .env.example .env
```

Update `server/.env` with your Neon PostgreSQL connection string:
```env
PORT=5000
DATABASE_URL="postgresql://<db_user>:<db_password>@<neon_host>/<db_name>?sslmode=require&channel_binding=require"
JWT_SECRET="your_strong_random_jwt_secret_key_2026"
```

### 4. Database Push & Seeding

Synchronize the database schema with Neon PostgreSQL and seed the 600 questions:

```bash
cd server

# Push Prisma schema to Neon PostgreSQL
npx prisma db push

# Seed 600 questions (150/subject), Super Admin, and default proctor settings
npm run seed

cd ..
```

### 5. Start Development Servers

Run the backend and frontend in separate terminals:

**Terminal 1 — Backend Server (Port 5000):**
```bash
cd server
npm run dev
```

**Terminal 2 — Frontend Application (Port 8080):**
```bash
npm run dev
```

Open your browser at: **[http://localhost:8080](http://localhost:8080)**

---

## 🔐 Environment Configuration

| Variable | Description | Example / Default |
| :--- | :--- | :--- |
| `PORT` | Backend Express server port | `5000` |
| `DATABASE_URL` | Neon Serverless PostgreSQL connection string | `postgresql://<user>:<pwd>@<host>/<db>?sslmode=require` |
| `JWT_SECRET` | Secret key used for signing and verifying JWT tokens | `your_strong_random_jwt_secret_key` |

---

## 🛡️ Security Hardening & Compliance

- **No Secrets in Version Control:** All `.env` and sensitive files are strictly ignored via `.gitignore`.
- **Zero Raw Password Storage:** All passwords are salted and hashed using `bcrypt` (10 rounds).
- **Strict Attempt Ownership:** Only the authenticated student who started an attempt can log violations, submit answers, or terminate that session.
- **Cross-Site Scripting (XSS) & Header Protection:** Enforced via `helmet` security headers.
- **Brute Force Deterrence:** IP-based rate limiting on all authentication routes.
- **Single Super Admin Policy:** Prevents unauthorized administrative privilege escalation.

---

## 📄 License
This project is open source and licensed under the [MIT License](LICENSE).
