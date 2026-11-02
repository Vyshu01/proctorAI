# ProctorAI — Basic Test Cases

Automated tests cover the cases marked **AUTO**. The rest are a short manual checklist.

Run everything from the project root:

```bash
npm test
```

---

## Authentication

| ID | Case | Expected | Type |
| :--- | :--- | :--- | :--- |
| TC-AUTH-01 | Valid email format | Accepted | AUTO |
| TC-AUTH-02 | Invalid / empty email | Rejected | AUTO |
| TC-AUTH-03 | Password `Admin@1234` meets 5 rules | Valid | AUTO |
| TC-AUTH-04 | Weak password `weak` | Invalid, lists missing rules | AUTO |
| TC-AUTH-05 | Admin login with seeded creds | Token + role `admin` | AUTO (if API up) |
| TC-AUTH-06 | Wrong admin password | 401 | AUTO (if API up) |
| TC-AUTH-07 | Student login after register | Lands on student dashboard | Manual |

## Session (refresh should not log out)

| ID | Case | Expected | Type |
| :--- | :--- | :--- | :--- |
| TC-SESSION-01 | Token + user saved in localStorage | Restored after read | AUTO |
| TC-SESSION-02 | Logout clears token and cached user | Both empty | AUTO |
| TC-SESSION-03 | Refresh admin dashboard while signed in | Stays on admin, toast “Still signed in” | Manual |

## Exam builder (Feature 3)

| ID | Case | Expected | Type |
| :--- | :--- | :--- | :--- |
| TC-EXAM-01 | Create exam without title/subject | Error | AUTO |
| TC-EXAM-02 | Category `programming` / custom slug | Normalized correctly | AUTO |
| TC-EXAM-03 | MCQ with 4 options and correct index 0–3 | Accepted | AUTO |
| TC-EXAM-04 | Missing option or correctAnswer 4 | Rejected | AUTO |
| TC-EXAM-05 | Admin UI: create exam + add 2 questions | Appears on student dashboard | Manual |
| TC-EXAM-06 | Bulk JSON array of valid MCQs | Parsed and accepted | AUTO |
| TC-EXAM-07 | Admin UI: Import JSON / replace pool | Pool count updates (e.g. 150) | Manual |

## Identity check (Feature 9)

| ID | Case | Expected | Type |
| :--- | :--- | :--- | :--- |
| TC-ID-01 | Student starts exam without photo / match | 400 mentioning identity or photo | AUTO (if API up) |
| TC-ID-02 | Capture webcam photo on dashboard | Thumbnail saved | Manual |
| TC-ID-03 | Match live face on instructions | Verified, then Start Exam works | Manual |

## Violation evidence (Feature 6)

| ID | Case | Expected | Type |
| :--- | :--- | :--- | :--- |
| TC-EV-01 | Tab-switch or look-away during exam | Warning toast + count increases | Manual |
| TC-EV-02 | Admin clicks a violation row | Snapshot + timestamp dialog | Manual |

## Exam room

| ID | Case | Expected | Type |
| :--- | :--- | :--- | :--- |
| TC-LIVE-01 | Recording panel after exam start | Live webcam visible | Manual |
| TC-LIVE-02 | 3 warnings | Exam auto-terminates as FAIL | Manual |

---

## Commands

```bash
# Frontend unit tests
npx vitest run

# Backend unit + API smoke tests
cd server
npm test
```
