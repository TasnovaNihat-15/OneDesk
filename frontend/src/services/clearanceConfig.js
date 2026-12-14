export const PARALLEL_CLEARANCE_OFFICES = [
  {
    key: 'library',
    role: 'clearance-library',
    headRole: 'clearance-library-head',
    name: 'Library',
    office: 'University Library',
    designation: 'Library Clearance Officer',
    headDesignation: 'Library Head',
    demoId: 'LIB001',
    headDemoId: 'LIBH001',
  },
  {
    key: 'store',
    role: 'clearance-store',
    headRole: 'clearance-store-head',
    name: 'Proctor',
    office: 'Proctor Office',
    designation: 'Proctor',
    headDesignation: 'Proctor Office Head',
    demoId: 'STORE001',
    headDemoId: 'STOREH001',
  },
  {
    key: 'student-guidance',
    role: 'clearance-counseling',
    headRole: 'clearance-counseling-head',
    name: 'Student Counseling & Guidance',
    office: 'Student Counseling & Guidance Office',
    designation: 'Student Counseling & Guidance Officer',
    headDesignation: 'Student Counseling & Guidance Head',
    demoId: 'SCG001',
    headDemoId: 'SCGH001',
  },
  {
    key: 'student-union',
    role: 'clearance-union',
    headRole: 'clearance-union-head',
    name: 'Student Union',
    office: 'Student Union Office',
    designation: 'Student Union Clearance Officer',
    headDesignation: 'Student Union Head',
    demoId: 'SU001',
    headDemoId: 'SUH001',
  },
  {
    key: 'medical-centre',
    role: 'clearance-medical',
    headRole: 'clearance-medical-head',
    name: 'Medical Centre',
    office: 'University Medical Centre',
    designation: 'Medical Centre Clearance Officer',
    headDesignation: 'Medical Centre Head',
    demoId: 'MED001',
    headDemoId: 'MEDH001',
  },
  {
    key: 'hall-provost',
    role: 'clearance-hall',
    headRole: 'clearance-hall-head',
    name: 'Provost',
    office: 'Hall Administration / Provost Office',
    designation: 'Hall Clearance Officer',
    headDesignation: 'Hall / Provost Head',
    demoId: 'HALL001',
    headDemoId: 'HALLH001',
  },
]

export const DEPARTMENT_CLEARANCE_OFFICE = {
  key: 'department',
  role: 'dept-officer',
  headRole: 'dept-head',
  name: 'Department',
  office: 'Academic Departments',
  designation: 'Departmental Officer',
  headDesignation: 'Department Head',
  demoId: 'DO-SWE-01',
  headDemoId: 'DH-SWE-01',
}

export const CLEARANCE_OFFICER_ROLES = [
  ...PARALLEL_CLEARANCE_OFFICES.map((office) => office.role),
  DEPARTMENT_CLEARANCE_OFFICE.role,
]
export const CLEARANCE_HEAD_ROLES = [
  ...PARALLEL_CLEARANCE_OFFICES.map((office) => office.headRole),
  // dept-head is intentionally NOT included here. Unlike the other five office
  // heads, Department Head has its own dedicated dashboard/routes under
  // /staff/dept-head/*, spanning Clearance, Transcript, Certificate and Grade
  // Sheet — it does not use the shared /staff/clearance/* route group.
  // getClearanceOfficeByRole('dept-head') still resolves correctly for display
  // purposes elsewhere, since that lookup checks the role directly.
]
export const CLEARANCE_ROLES = [
  ...CLEARANCE_OFFICER_ROLES,
  ...CLEARANCE_HEAD_ROLES,
]

// SUST currently lists 27 academic departments. Software Engineering is kept
// separately below because the OneDesk demo student belongs to the IICT B.Sc.
// in Software Engineering programme rather than a department.
export const SUST_DEPARTMENTS = [
  { code: 'ANP', name: 'Anthropology' },
  { code: 'ARC', name: 'Architecture' },
  { code: 'BMB', name: 'Biochemistry and Molecular Biology' },
  { code: 'BNG', name: 'Bangla' },
  { code: 'BUS', name: 'Business Administration' },
  { code: 'CEE', name: 'Civil & Environmental Engineering' },
  { code: 'CEP', name: 'Chemical Engineering & Polymer Science' },
  { code: 'CHE', name: 'Chemistry' },
  { code: 'CSE', name: 'Computer Science & Engineering' },
  { code: 'ECO', name: 'Economics' },
  { code: 'EEE', name: 'Electrical & Electronic Engineering' },
  { code: 'ENG', name: 'English' },
  { code: 'FES', name: 'Forestry & Environmental Science' },
  { code: 'FET', name: 'Food Engineering & Tea Technology' },
  { code: 'GEB', name: 'Genetic Engineering & Biotechnology' },
  { code: 'GEE', name: 'Geography and Environment' },
  { code: 'IPE', name: 'Industrial & Production Engineering' },
  { code: 'MAT', name: 'Mathematics' },
  { code: 'MEE', name: 'Mechanical Engineering' },
  { code: 'OCG', name: 'Oceanography' },
  { code: 'PAD', name: 'Public Administration' },
  { code: 'PHY', name: 'Physics' },
  { code: 'PME', name: 'Petroleum & Mining Engineering' },
  { code: 'PSS', name: 'Political Studies' },
  { code: 'SCW', name: 'Social Work' },
  { code: 'SOC', name: 'Sociology' },
  { code: 'STA', name: 'Statistics' },
]

export const ADDITIONAL_CLEARANCE_ACADEMIC_UNITS = [
  { code: 'SWE', name: 'Software Engineering (IICT)' },
]

export const ALL_CLEARANCE_OFFICES = [
  ...PARALLEL_CLEARANCE_OFFICES,
  DEPARTMENT_CLEARANCE_OFFICE,
]

export function isClearanceRole(role) {
  return CLEARANCE_ROLES.includes(role)
}

export function isClearanceHeadRole(role) {
  return CLEARANCE_HEAD_ROLES.includes(role)
}

export function isParallelClearanceOfficerRole(role) {
  return CLEARANCE_OFFICER_ROLES.includes(role)
}

export function getClearanceOfficeByRole(role) {
  if (
    role === DEPARTMENT_CLEARANCE_OFFICE.role ||
    role === DEPARTMENT_CLEARANCE_OFFICE.headRole
  ) {
    const isHead = role === DEPARTMENT_CLEARANCE_OFFICE.headRole
    return {
      ...DEPARTMENT_CLEARANCE_OFFICE,
      role,
      level: isHead ? 'head' : 'officer',
      officerDesignation: DEPARTMENT_CLEARANCE_OFFICE.designation,
      designation: isHead
        ? DEPARTMENT_CLEARANCE_OFFICE.headDesignation
        : DEPARTMENT_CLEARANCE_OFFICE.designation,
      demoId: isHead
        ? DEPARTMENT_CLEARANCE_OFFICE.headDemoId
        : DEPARTMENT_CLEARANCE_OFFICE.demoId,
    }
  }

  const office = PARALLEL_CLEARANCE_OFFICES.find(
    (item) => item.role === role || item.headRole === role,
  )
  if (!office) return null

  const isHead = office.headRole === role
  return {
    ...office,
    role,
    level: isHead ? 'head' : 'officer',
    officerDesignation: office.designation,
    designation: isHead ? office.headDesignation : office.designation,
    demoId: isHead ? office.headDemoId : office.demoId,
  }
}

export function getClearanceOfficeByKey(key) {
  return ALL_CLEARANCE_OFFICES.find((item) => item.key === key) || null
}
