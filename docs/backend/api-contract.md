# API contract: Super Admin (all routes need role SUPER_ADMIN)

Base path `/api/admin`. Errors: `{ message, field? }` (field names the form input to highlight).

| Method | Path | Body | Notes |
|---|---|---|---|
| GET | /departments, /semesters | | lookups for the student form |
| GET | /students?q=&departmentId=&status=active\|inactive&limit=&offset= | | `{ total, students[] }` |
| GET | /students/:id | | one student |
| POST | /students | multipart (photo and signature REQUIRED): registrationNo, name, email, departmentId, sessionYear (2022-23), currentSemester (semesters.name), degree, fatherName, motherName, phone, nationality?, presentAddress?, permanentAddress?, isResidential?, password?, photo?, signature? | 201 `{ student, temporaryPassword }`. `temporaryPassword` is null when the admin typed one. 409 on duplicate registration no. |
| PATCH | /students/:id | multipart, same fields (all optional, no registrationNo/password) + isActive | `isActive=false` blocks login |
| POST | /students/:id/reset-password | `{ password? }` | `{ temporaryPassword }` shown once |
| GET | /students/:id/photo, /signature | | image bytes |
| GET | /notices | | all notices, newest first |
| POST | /notices | `{ title, message }` | 201, created_by = the admin |
| PATCH | /notices/:id | `{ title, message }` | |
| DELETE | /notices/:id | | |

Students read notices through the existing `GET /api/notices`.

## Filters, detail, results, Excel imports

| Method | Path | Notes |
|---|---|---|
| GET | /students?session=2022-23&semester=3rd Semester&images=missing | extra list filters |
| GET | /students/:id/activity | `{ applications[], clearance }` read-only summary |
| GET | /grades | grade scale `[{ grade, point }]` |
| GET | /students/:id/results | `{ cgpa, completedCredits, semesters[8] }`. CGPA counts finalized semesters only |
| PUT | /students/:id/results/:level | `{ courses:[{courseCode,courseTitle,credits,grade}], finalize? }` replaces the semester's courses. 409 if finalized. grade_point and GPA are calculated server-side |
| POST | /students/:id/results/:level/finalize | `{ finalized: boolean }` finalize or reopen |
| GET | /students/bulk-template, /results/bulk-template | .xlsx templates (Instructions + data + reference sheets) |
| POST | /students/bulk?dryRun=1 | multipart `file` (.xlsx) + `images[]` named `<regNo>_photo.jpg` / `<regNo>_signature.png`. dryRun returns a per-row preview and saves nothing. Without dryRun: valid rows are created (one transaction each), response has generated passwords once. Max 200 rows |
| POST | /results/bulk?dryRun=1 | multipart `file`. Rows upsert by course code; a semester is all-or-nothing; already-finalized semesters are rejected. Max 2000 rows |

## Staff accounts, ban, delete

| Method | Path | Notes |
|---|---|---|
| GET | /staff?q=&role=&office=&departmentId=&status=active\|banned | `{ total, staff[] }` (never includes students or super admins) |
| POST | /staff | `{ loginId, name, role, email?, designation?, departmentId?, clearanceOffice?, password? }`. CLEARANCE_OFFICER/HEAD need clearanceOffice (one of the six); DEPT_CLEARANCE_OFFICER/DEPT_HEAD need departmentId; other roles need neither. 409 on duplicate loginId. SUPER_ADMIN cannot be created here |
| PATCH | /staff/:id | name, email, designation, departmentId / clearanceOffice. Role and loginId never change |
| POST | /users/:id/ban | `{ banned: boolean, force? }` students and staff. Takes effect immediately (requireAuth checks is_active every request). Banning the last active account for a staff role+scope returns 409 `LAST_ACTIVE` unless `force: true` |
| POST | /users/:id/reset-password | `{ password? }` students and staff |
| DELETE | /users/:id | Only if the account has no records. Otherwise 409 `HAS_HISTORY` (ban instead). Students: results are removed with the student; photo and signature files are deleted |

Super admin accounts, and your own account, are refused (403) by ban, reset and delete.

## Applications overview and overrides

| Method | Path | Notes |
|---|---|---|
| GET | /requests?type=TRANSCRIPT\|CERTIFICATE\|GRADE_SHEET\|CLEARANCE&status=&stage=&q=&limit=&offset= | Documents and clearance in one list, newest first. Each row has `kind` (`application` or `clearance`), `number`, `overrideActions`, and `clearanceProgress` for clearance |
| GET | /requests/summary | `{ TRANSCRIPT, CERTIFICATE, GRADE_SHEET, CLEARANCE: { total, active, completed, rejected } }` |
| GET | /requests/application/:id/actions, /requests/clearance/:id/actions | `{ actions: [...] }` the override buttons that apply right now |
| POST | /requests/application/:id/override | `{ type: APPROVE\|REJECT\|SEND_BACK\|EDIT_REQUEST, remark }`. Remark is mandatory for every action. Skips the role and department check, works at any stage that is not final, and may reject anywhere. Waiting for the student (EDIT_REQUESTED) allows REJECT only. SEND_BACK goes to the stage in stageRules. Logged as ADMIN_OVERRIDE |
| POST | /requests/clearance/:id/override | `{ type: APPROVE\|REJECT, remark }`. APPROVE clears every open office and the application. REJECT closes it (the student may start a new one). Logged as ADMIN_OVERRIDE |

Details for the admin screens come from the existing `GET /api/applications/:id` and `GET /api/clearance/:id`, which already allow SUPER_ADMIN.

## Delivery Counter (COUNTER_OFFICER)

| Method | Path | Notes |
|---|---|---|
| GET | /api/applications/queue?stage=COUNTER_DELIVERY&documentType= | Signed documents waiting for collection (status READY_FOR_COLLECTION). Rows include `signedAt` (null = not signed, cannot be handed over) |
| GET | /api/applications/:id | Staff also get `documentTrail`: verified/signed by and when, and once collected: `collectedAt`, `collectedByName`, `collectedByType`, `collectedIdMethod`, `surrenderedDocument`, `deliveredByName`. Students never receive it |
| POST | /api/applications/:id/actions | `{ type: "APPROVE", remark?, collection: { receiver, idMethod, surrenderedDocument? } }`. APPROVE at COUNTER_DELIVERY means "mark collected". `receiver` is `STUDENT` or `NOMINEE`; the server takes the name from the application (the student, or `form_data.nominee.name`), never from the request. `NOMINEE` is refused when the student did not name one. `idMethod` is one of STUDENT_ID_CARD, NATIONAL_ID, PASSPORT, AUTHORIZATION_LETTER (config/collection.js); AUTHORIZATION_LETTER is refused for `STUDENT`. 409 if the document is not signed or the application is already collected. Sets status COLLECTED and stamps delivered_by/at, collected_at, collected_by_name, collected_by_type, collected_id_method, surrendered_document. Logged as COLLECTED. REJECT, SEND_BACK and EDIT_REQUEST are not offered here |
| GET | /api/applications/collected?documentType=&q= | Collected documents, newest first (max 200). `q` matches application no, student name, registration no or receiver |

A Super Admin override of APPROVE at the counter marks the application collected without receiver details.
