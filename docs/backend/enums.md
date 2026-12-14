# Enums (v3, slices 1-2 locked, slice 3 proposed)

Naming rule: UPPER_SNAKE_CASE in DB and API. Display labels live in the frontend.
This file is the single source of truth for enum values.
In MySQL each enum becomes an ENUM(...) column with these exact values. A new value is a
schema change, so add it here first.

## Role
STUDENT, CLEARANCE_OFFICER, CLEARANCE_HEAD, DEPT_CLEARANCE_OFFICER, DEPT_HEAD,
SCRUTINY_OFFICER, DOC_GENERATION_OFFICER, DOC_VERIFICATION_OFFICER, SIGNING_OFFICER,
COUNTER_OFFICER, SUPER_ADMIN

## DocumentType
TRANSCRIPT, CERTIFICATE, GRADE_SHEET

## ServiceTier
REGULAR, URGENT

## AttachmentKind
PHOTO, SIGNATURE, CERTIFICATE_SCAN, GRADESHEET_SCAN, NOMINEE_PHOTO, NOMINEE_ID, PAYMENT_RECEIPT

## PaymentMethod
ONLINE_GATEWAY, MFS, SONALI_CHALLAN

## PaymentVerificationStatus
PENDING, VERIFIED, MISMATCH, TIMEOUT, MANUAL_REVIEW

## ApplicationStatus (document applications: Transcript, Certificate, Grade Sheet)
IN_PROGRESS, EDIT_REQUESTED, READY_FOR_COLLECTION, COLLECTED, REJECTED

## DocumentStage (where the application is right now; used with IN_PROGRESS)
SCRUTINY_FRONT, DEPT_HEAD, CENTRAL_AUDIT, DOC_GENERATION, DOC_VERIFICATION, SIGNING,
COUNTER_DELIVERY

Rules:
- After Signing succeeds: status = READY_FOR_COLLECTION and currentStage = COUNTER_DELIVERY.
- EDIT_REQUESTED keeps currentStage unchanged. After the student resubmits, status goes back
  to IN_PROGRESS and the same stage resumes. (Proposal: confirm against the real process.)

## ActivityType (audit log: every entry in ActivityLog has one)
SUBMIT, RESUBMIT, PAYMENT_VERIFIED, PAYMENT_FAILED, STAGE_CHANGED,
APPROVE, REJECT, SEND_BACK, EDIT_REQUEST, COLLECTED, ADMIN_OVERRIDE, FINDING_RECORDED

Staff action endpoints accept only APPROVE, REJECT, SEND_BACK, EDIT_REQUEST (validated in code).
Clearance officers also record a finding (FINDING_RECORDED).

## ClearanceOffice (the six central offices, Phase 1, plus DEPARTMENT for the Phase 2 task)
LIBRARY, PROVOST_HALL, STUDENT_WELFARE, TREASURER, MEDICAL, PROCTOR, DEPARTMENT

DEPARTMENT is never assigned to Staff.clearanceOffice. Departmental staff are scoped by departmentId.

## ClearanceOfficeStatus (one row per office per clearance application)
PENDING, HEAD_PENDING, CLEARED, SENT_BACK, EDIT_REQUESTED, REJECTED

DECISION: NO_DUE/DUE is the officer's finding (OfficerFinding), kept separate from the
workflow state. A DUE finding carries a reason and fine amount (stored on the per-office
row, slice 3).

## OfficerFinding
NO_DUE, DUE

## ClearanceStatus (the clearance application as a whole; ApplicationStatus is for documents only)
IN_PROGRESS, EDIT_REQUESTED, REJECTED, CLEARED

## Not stored (computed or UI-only)
locked / current / completed phase display, "Due Exists", "Clearance Completed",
"Passed / Completed", "All" filter