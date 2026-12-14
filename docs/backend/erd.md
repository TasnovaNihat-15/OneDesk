# ERD (v2, locked through slice 2)

Enum values are defined only in enums.md.

Implemented as MySQL (db/schema.sql). Notation: @unique = UNIQUE column, `?` = nullable,
@@unique([a, b]) = composite UNIQUE, Decimal = DECIMAL, Json = JSON, enums = MySQL ENUM(...)
with the exact values from enums.md.
Types: gpa DECIMAL(3,2), amount DECIMAL(10,2), challanDepositDate DATE, timestamps DATETIME.

## Slice 1: Identity and academics

User: id, loginId @unique, passwordHash, role (Role enum), isActive, createdAt
Student: id, userId @unique, registrationNo @unique, name, fatherName, motherName,
  email, phone, nationality, degree, session, presentAddress, permanentAddress,
  departmentId, isResidential
Staff: id, userId @unique, name, designation, departmentId?,
  clearanceOffice? (ClearanceOffice enum)
Department: id, code @unique, name, school
Semester: id, level Int @unique, name   (levels 1-8, e.g. "7th Semester")
StudentSemester: id, studentId, semesterId, gpa Decimal?, isResultFinalized (default false),
  @@unique([studentId, semesterId])
Notice: id, title, message, publishedAt, createdById? (User)

NOTE: Staff login IDs (e.g. HALL001) live in User.loginId. There is no separate staffId.
NOTE: Seed uses INSERT ... ON DUPLICATE KEY UPDATE on these UNIQUE columns: User.loginId,
  Student.registrationNo, Department.code, Semester.level.

### Rules enforced in code (slice 1)
- CLEARANCE_OFFICER and CLEARANCE_HEAD must have Staff.clearanceOffice set.
- DEPT_HEAD and DEPT_CLEARANCE_OFFICER must have Staff.departmentId set.
- A STUDENT user must have a Student row. Every other role must have a Staff row.

## Slice 2: Applications

Application: id, applicationNo @unique, studentId, documentType, serviceTier, copies Int,
  status (ApplicationStatus), currentStage (DocumentStage),
  scopeFromLevel Int?, scopeToLevel Int?, submittedAt, updatedAt
Payment: id, applicationId, method, amount Decimal, txnId?, verificationStatus,
  verifiedAt?, gatewayResponse Json?, challanBranch?, challanScrollNo?, challanDepositDate?
Attachment: id, applicationId, label, fileName, storagePath, mimeType, uploadedAt
ActivityLog: id, applicationId, actorId (User), type (ActivityType), fromStage?, toStage?,
  remark?, createdAt

NOTE: Front Queue routing is computed, not stored: an application goes there if payment
  verification is not VERIFIED, or it has supporting attachments.
NOTE: ActivityLog is insert-only. No update or delete endpoints. It has no updatedAt on purpose.
NOTE: Super Admin overrides also write an ActivityLog row (type ADMIN_OVERRIDE) with a
  mandatory remark.
NOTE: Scope: a Grade Sheet has scopeFromLevel = scopeToLevel. A Certificate leaves both empty.
  Transcript scope shape is tentative (see open items).

DECISION: Payment is one-to-many (attempts), so a failed API check followed by a challan
  upload does not overwrite history.
DECISION: Status is IN_PROGRESS from submission. There is no draft status.

### Rules enforced in code (slice 2)
- Application.copies must be at least 1.
- A student cannot submit a second active application of the same documentType (FR-1.8).
- A CERTIFICATE application requires an approved clearance (FR-1.5).

## Database constraints
- Foreign keys use ON DELETE RESTRICT everywhere. Never CASCADE on Application or ActivityLog,
  because the audit trail must not disappear.
- CHECK (copies >= 1) on Application (MySQL 8.0.16+; otherwise enforce in code).
- Index on Application (currentStage, status): every staff queue filters on these two columns.
- Index on ActivityLog (applicationId, createdAt): the activity history page reads it in order.

## Open items (not locked)
- Fee schedule: the Scrutiny Officer checks the amount against the expected fee (type, tier,
  copies). Where do fee rates live (FeeRate table or config)? Needs real SUST amounts.
- Is clearance its own table (ClearanceApplication)? If so, ActivityLog needs an optional
  clearanceApplicationId (slice 3).
- Refund handling after rejection.
- List of supporting documents per document type.
- Delivery Counter Officer scope (physical surrender tracking).
- Confirm Transcript scope shape (from/to level).  