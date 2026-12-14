SET NAMES utf8mb4;

CREATE DATABASE IF NOT EXISTS onedesk CHARACTER SET utf8mb4;
USE onedesk;

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS notifications;
DROP TABLE IF EXISTS notices;
DROP TABLE IF EXISTS clearance_tasks;
DROP TABLE IF EXISTS clearance_applications;
DROP TABLE IF EXISTS issued_documents;
DROP TABLE IF EXISTS activity_logs;
DROP TABLE IF EXISTS attachments;
DROP TABLE IF EXISTS payments;
DROP TABLE IF EXISTS payment_attempts;
DROP TABLE IF EXISTS applications;
DROP TABLE IF EXISTS application_semesters;
DROP TABLE IF EXISTS results;
DROP TABLE IF EXISTS student_semesters;
DROP TABLE IF EXISTS semesters;
DROP TABLE IF EXISTS students;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS departments;

DROP TABLE IF EXISTS clearance_units;
DROP TABLE IF EXISTS clearance_offices;
DROP TABLE IF EXISTS request_semesters;
DROP TABLE IF EXISTS request_logs;
DROP TABLE IF EXISTS requests;
DROP TABLE IF EXISTS workflow_steps;
DROP TABLE IF EXISTS document_types;
DROP TABLE IF EXISTS roles;

SET FOREIGN_KEY_CHECKS = 1;

-- ---------------------------------------------------------------------
-- Slice 1: identity and academics
-- ---------------------------------------------------------------------

CREATE TABLE departments (
  id      INT UNSIGNED NOT NULL AUTO_INCREMENT,
  code    VARCHAR(10)  NOT NULL,
  name    VARCHAR(150) NOT NULL,
  school  VARCHAR(150) NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_departments_code (code)
) ENGINE=InnoDB;

-- One table for students and staff. login_id is the student's
-- registration number (2022831052) or the staff login id (HALL001).
-- Rules enforced in code (erd.md, slice 1):
--   * CLEARANCE_OFFICER and CLEARANCE_HEAD must have clearance_office set.
--   * DEPT_HEAD and DEPT_CLEARANCE_OFFICER must have department_id set.
--   * A STUDENT user must have a students row; every other role must not.
--   * clearance_office is never DEPARTMENT for a user; departmental staff
--     are scoped by department_id.
CREATE TABLE users (
  id               INT UNSIGNED NOT NULL AUTO_INCREMENT,
  login_id         VARCHAR(30)  NOT NULL,
  name             VARCHAR(150) NOT NULL,
  email            VARCHAR(150) NULL,
  password_hash    VARCHAR(100) NOT NULL,
  role             ENUM('STUDENT','CLEARANCE_OFFICER','CLEARANCE_HEAD',
                        'DEPT_CLEARANCE_OFFICER','DEPT_HEAD','SCRUTINY_OFFICER',
                        'DOC_GENERATION_OFFICER','DOC_VERIFICATION_OFFICER',
                        'SIGNING_OFFICER','COUNTER_OFFICER','SUPER_ADMIN') NOT NULL,
  department_id    INT UNSIGNED NULL,
  clearance_office ENUM('LIBRARY','PROVOST_HALL','STUDENT_WELFARE','TREASURER',
                        'MEDICAL','PROCTOR','DEPARTMENT') NULL,
  designation      VARCHAR(150) NULL,
  is_active        TINYINT(1)   NOT NULL DEFAULT 1,
  created_at       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_login (login_id),
  KEY idx_users_role (role),
  CONSTRAINT fk_users_department FOREIGN KEY (department_id)
    REFERENCES departments (id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE students (
  user_id            INT UNSIGNED NOT NULL,
  father_name        VARCHAR(150) NULL,
  mother_name        VARCHAR(150) NULL,
  department_id      INT UNSIGNED NOT NULL,
  session_year       VARCHAR(10)  NOT NULL,        -- '2022-23'
  current_semester   VARCHAR(30)  NULL,            -- '7th Semester'
  degree             VARCHAR(150) NULL,
  phone              VARCHAR(30)  NULL,
  nationality        VARCHAR(60)  NULL,
  present_address    VARCHAR(255) NULL,
  permanent_address  VARCHAR(255) NULL,
  is_residential     TINYINT(1)   NOT NULL DEFAULT 0,   -- 0 = Provost clearance is skipped
  photo_path         VARCHAR(255) NULL,
  photo_mime         VARCHAR(100) NULL,
  signature_path     VARCHAR(255) NULL,
  signature_mime     VARCHAR(100) NULL,
  PRIMARY KEY (user_id),
  CONSTRAINT fk_students_user FOREIGN KEY (user_id)
    REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_students_department FOREIGN KEY (department_id)
    REFERENCES departments (id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB;

-- Levels 1-8, e.g. 'level 7' = '7th Semester'.
CREATE TABLE semesters (
  id     INT UNSIGNED NOT NULL AUTO_INCREMENT,
  level  INT NOT NULL,
  name   VARCHAR(40) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_semesters_level (level),
  CONSTRAINT chk_semesters_level CHECK (level BETWEEN 1 AND 8)
) ENGINE=InnoDB;

-- One row per student per semester: GPA and whether the result is finalized.
CREATE TABLE student_semesters (
  id                   INT UNSIGNED NOT NULL AUTO_INCREMENT,
  student_id           INT UNSIGNED NOT NULL,
  semester_id          INT UNSIGNED NOT NULL,
  gpa                  DECIMAL(3,2) NULL,
  is_result_finalized  TINYINT(1)   NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  UNIQUE KEY uq_student_semester (student_id, semester_id),
  CONSTRAINT chk_ss_gpa CHECK (gpa IS NULL OR (gpa >= 0 AND gpa <= 4)),
  CONSTRAINT fk_ss_student FOREIGN KEY (student_id)
    REFERENCES students (user_id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_ss_semester FOREIGN KEY (semester_id)
    REFERENCES semesters (id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB;

-- Course-level results (courses and grades) for a finalized student semester.
-- Document Generation builds a draft from these rows for the requested scope,
-- and Document Verification shows the draft next to them.
-- grade is free text (A+, A, A- ...): enums.md has no grade enum.
CREATE TABLE results (
  id                  BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  student_semester_id INT UNSIGNED NOT NULL,
  course_code         VARCHAR(20)  NOT NULL,
  course_title        VARCHAR(150) NOT NULL,
  credits             DECIMAL(3,1) NOT NULL,
  grade               VARCHAR(3)   NOT NULL,
  grade_point         DECIMAL(3,2) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_results_course (student_semester_id, course_code),
  CONSTRAINT chk_results_credits CHECK (credits > 0),
  CONSTRAINT chk_results_gp CHECK (grade_point >= 0 AND grade_point <= 4),
  CONSTRAINT fk_results_ss FOREIGN KEY (student_semester_id)
    REFERENCES student_semesters (id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE notices (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  title          VARCHAR(200) NOT NULL,
  message        TEXT NOT NULL,
  published_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by_id  INT UNSIGNED NULL,
  PRIMARY KEY (id),
  KEY idx_notices_published (published_at),
  CONSTRAINT fk_notices_user FOREIGN KEY (created_by_id)
    REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB;



CREATE TABLE applications (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  application_no    VARCHAR(20)  NOT NULL,
  student_id        INT UNSIGNED NOT NULL,
  document_type     ENUM('TRANSCRIPT','CERTIFICATE','GRADE_SHEET') NOT NULL,
    certificate_type  ENUM('PROVISIONAL','ORIGINAL','DUPLICATE') NULL,
  service_tier      ENUM('REGULAR','URGENT') NOT NULL DEFAULT 'REGULAR',
  copies            INT NOT NULL DEFAULT 1,
  status            ENUM('IN_PROGRESS','EDIT_REQUESTED','READY_FOR_COLLECTION',
                         'COLLECTED','REJECTED') NOT NULL DEFAULT 'IN_PROGRESS',
  current_stage     ENUM('SCRUTINY_FRONT','DEPT_HEAD','CENTRAL_AUDIT','DOC_GENERATION',
                         'DOC_VERIFICATION','SIGNING','COUNTER_DELIVERY') NOT NULL,
  scope_from_level  INT NULL,
  scope_to_level    INT NULL,
  form_data         JSON NULL,        -- -- extras only, e.g. nominee fields
  expected_delivery_date DATE NULL,   -- Gradesheet only             
  submitted_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_applications_no (application_no),
  KEY idx_applications_queue (current_stage, status),
  KEY idx_applications_student (student_id, document_type, status),
  CONSTRAINT chk_applications_copies CHECK (copies >= 1),
    CONSTRAINT chk_applications_cert_type CHECK (
    (document_type = 'CERTIFICATE') = (certificate_type IS NOT NULL)
  ),
  CONSTRAINT chk_applications_scope CHECK (
    (scope_from_level IS NULL AND scope_to_level IS NULL)
    OR (scope_from_level BETWEEN 1 AND 8 AND scope_to_level BETWEEN 1 AND 8
        AND scope_from_level <= scope_to_level)
  ),
  CONSTRAINT fk_applications_student FOREIGN KEY (student_id)
    REFERENCES students (user_id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB;

-- One row per payment attempt, so a failed API check followed by a
-- challan upload keeps the full history.
CREATE TABLE payments (
  id                   BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  application_id       BIGINT UNSIGNED NOT NULL,
  method               ENUM('ONLINE_GATEWAY','MFS','SONALI_CHALLAN') NOT NULL,
  amount               DECIMAL(10,2) NOT NULL,
  txn_id               VARCHAR(80) NULL,
  verification_status  ENUM('PENDING','VERIFIED','MISMATCH','TIMEOUT','MANUAL_REVIEW')
                       NOT NULL DEFAULT 'PENDING',
  verified_at          DATETIME NULL,
  gateway_response     JSON NULL,
  challan_branch       VARCHAR(120) NULL,
  challan_scroll_no    VARCHAR(60)  NULL,
  challan_deposit_date DATE NULL,
  attempt_id           BIGINT UNSIGNED NULL UNIQUE,
  PRIMARY KEY (id),
  KEY idx_payments_application (application_id),
  CONSTRAINT chk_payments_amount CHECK (amount >= 0),
  CONSTRAINT fk_payments_application FOREIGN KEY (application_id)
    REFERENCES applications (id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE payment_attempts (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  student_id      BIGINT UNSIGNED NOT NULL,
  application_id  BIGINT UNSIGNED NULL,      -- set only for "Pay again" on a resubmit
  method          ENUM('ONLINE_GATEWAY','MFS') NOT NULL,
  amount          DECIMAL(10,2) NOT NULL,
  fee_fingerprint VARCHAR(255) NOT NULL,     -- type|certType|tier|copies|sorted semesterIds
  status          ENUM('CREATED','SUCCESS','FAILED','TIMEOUT','MISMATCH') NOT NULL DEFAULT 'CREATED',
  gateway_ref     VARCHAR(40) NULL UNIQUE,   -- becomes payments.txn_id
  expires_at      DATETIME NOT NULL,
  completed_at    DATETIME NULL,
  PRIMARY KEY (id),
  KEY idx_attempts_student (student_id)
) ENGINE=InnoDB;

CREATE TABLE attachments (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  application_id  BIGINT UNSIGNED NOT NULL,
  label           VARCHAR(100) NOT NULL,           -- free text, e.g. 'Payment receipt'
  kind ENUM('PHOTO','SIGNATURE','CERTIFICATE_SCAN','GRADESHEET_SCAN',
          'NOMINEE_PHOTO','NOMINEE_ID','PAYMENT_RECEIPT') NOT NULL,
  file_name       VARCHAR(255) NOT NULL,
  storage_path    VARCHAR(500) NOT NULL,
  mime_type       VARCHAR(100) NOT NULL,
  uploaded_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_attachments_application (application_id),
  CONSTRAINT fk_attachments_application FOREIGN KEY (application_id)
    REFERENCES applications (id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE application_semesters (
  application_id BIGINT UNSIGNED NOT NULL,
  semester_id    INT UNSIGNED NOT NULL,
  PRIMARY KEY (application_id, semester_id),
  KEY idx_as_semester (semester_id),
  CONSTRAINT fk_as_application FOREIGN KEY (application_id)
    REFERENCES applications (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_as_semester FOREIGN KEY (semester_id)
    REFERENCES semesters (id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB;


CREATE TABLE clearance_applications (
  id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  clearance_no  VARCHAR(20) NOT NULL,
  student_id    INT UNSIGNED NOT NULL,
  status        ENUM('IN_PROGRESS','EDIT_REQUESTED','REJECTED','CLEARED')
                NOT NULL DEFAULT 'IN_PROGRESS',
  submitted_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_clearance_no (clearance_no),
  KEY idx_clearance_student (student_id, status),
  CONSTRAINT fk_clearance_student FOREIGN KEY (student_id)
    REFERENCES students (user_id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB;


CREATE TABLE clearance_tasks (
  id                        BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  clearance_application_id  BIGINT UNSIGNED NOT NULL,
  office                    ENUM('LIBRARY','PROVOST_HALL','STUDENT_WELFARE','TREASURER',
                                 'MEDICAL','PROCTOR','DEPARTMENT') NOT NULL,
  status                    ENUM('PENDING','HEAD_PENDING','CLEARED','SENT_BACK',
                                 'EDIT_REQUESTED','REJECTED') NOT NULL DEFAULT 'PENDING',
  finding                   ENUM('NO_DUE','DUE') NULL,
  due_amount                DECIMAL(10,2) NULL,
  due_reason                TEXT NULL,
  officer_id                INT UNSIGNED NULL,
  officer_remark            TEXT NULL,
  officer_acted_at          DATETIME NULL,
  head_id                   INT UNSIGNED NULL,
  head_remark               TEXT NULL,
  head_acted_at             DATETIME NULL,
  updated_at                DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_clearance_task (clearance_application_id, office),
  KEY idx_clearance_task_queue (office, status),
  CONSTRAINT chk_task_due_itemized CHECK (
    finding IS NULL OR finding <> 'DUE'
    OR (due_amount IS NOT NULL AND due_amount >= 0 AND due_reason IS NOT NULL)
  ),
  CONSTRAINT fk_task_application FOREIGN KEY (clearance_application_id)
    REFERENCES clearance_applications (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_task_officer FOREIGN KEY (officer_id)
    REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_task_head FOREIGN KEY (head_id)
    REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB;



CREATE TABLE activity_logs (
  id                        BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  application_id            BIGINT UNSIGNED NULL,
  clearance_application_id  BIGINT UNSIGNED NULL,
  clearance_task_id         BIGINT UNSIGNED NULL,
  actor_id                  INT UNSIGNED NOT NULL,
  type                      ENUM('SUBMIT','RESUBMIT','PAYMENT_VERIFIED','PAYMENT_FAILED',
                                 'STAGE_CHANGED','APPROVE','REJECT','SEND_BACK',
                                 'EDIT_REQUEST','COLLECTED','ADMIN_OVERRIDE',
                                 'FINDING_RECORDED') NOT NULL,
  from_stage                ENUM('SCRUTINY_FRONT','DEPT_HEAD','CENTRAL_AUDIT','DOC_GENERATION',
                                 'DOC_VERIFICATION','SIGNING','COUNTER_DELIVERY') NULL,
  to_stage                  ENUM('SCRUTINY_FRONT','DEPT_HEAD','CENTRAL_AUDIT','DOC_GENERATION',
                                 'DOC_VERIFICATION','SIGNING','COUNTER_DELIVERY') NULL,
  remark                    TEXT NULL,
  created_at                DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_logs_application (application_id, created_at),
  KEY idx_logs_clearance (clearance_application_id, created_at),
  CONSTRAINT chk_logs_one_parent CHECK (
    (application_id IS NULL) <> (clearance_application_id IS NULL)
  ),
  CONSTRAINT fk_logs_application FOREIGN KEY (application_id)
    REFERENCES applications (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_logs_clearance FOREIGN KEY (clearance_application_id)
    REFERENCES clearance_applications (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_logs_task FOREIGN KEY (clearance_task_id)
    REFERENCES clearance_tasks (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_logs_actor FOREIGN KEY (actor_id)
    REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB;



CREATE TABLE issued_documents (
  application_id      BIGINT UNSIGNED NOT NULL,
  document_no         VARCHAR(40)  NULL,
  content             JSON NULL,
  generated_by        INT UNSIGNED NULL,
  generated_at        DATETIME NULL,
  verified_by         INT UNSIGNED NULL,
  verified_at         DATETIME NULL,
  verification_notes  TEXT NULL,
  verification_checks JSON NULL,
  signed_by           INT UNSIGNED NULL,
  signed_at           DATETIME NULL,
  delivered_by        INT UNSIGNED NULL,
  delivered_at        DATETIME NULL,
  collected_at        DATETIME NULL,
  collected_by_name   VARCHAR(150) NULL,           -- who received the document at the counter
  collected_by_type   VARCHAR(10)  NULL,           -- STUDENT or NOMINEE
  collected_id_method VARCHAR(30)  NULL,           -- how the counter checked their identity (config/collection.js)
  surrendered_document VARCHAR(150) NULL,          -- physical document handed back, e.g. provisional certificate no.
  PRIMARY KEY (application_id),
  CONSTRAINT fk_issued_application FOREIGN KEY (application_id)
    REFERENCES applications (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_issued_generated FOREIGN KEY (generated_by)
    REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_issued_verified FOREIGN KEY (verified_by)
    REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_issued_signed FOREIGN KEY (signed_by)
    REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_issued_delivered FOREIGN KEY (delivered_by)
    REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB;

-- A notification links to a document application or a clearance application.
CREATE TABLE notifications (
  id                        BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id                   INT UNSIGNED NOT NULL,
  application_id            BIGINT UNSIGNED NULL,
  clearance_application_id  BIGINT UNSIGNED NULL,
  title                     VARCHAR(200) NOT NULL,
  message                   VARCHAR(500) NOT NULL,
  is_read                   TINYINT(1)   NOT NULL DEFAULT 0,
  created_at                DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_notif_user (user_id, is_read, created_at),
  CONSTRAINT fk_notif_user FOREIGN KEY (user_id)
    REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_notif_application FOREIGN KEY (application_id)
    REFERENCES applications (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_notif_clearance FOREIGN KEY (clearance_application_id)
    REFERENCES clearance_applications (id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB;