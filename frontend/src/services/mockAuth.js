import { mockStudent } from '../data/mockData.js'
import { isClearanceRole } from './clearanceConfig.js'

const STUDENT_STORAGE_KEY = 'onedesk_demo_user'
const STAFF_STORAGE_KEY = 'onedesk_demo_staff_user'

const STAFF_ROLES = {
  'super-admin': 'Super Administrator',
  intake: 'Application Verification Officer',
  controller: 'Application Scrutiny Officer',
  officer: 'Clearance Officer',
  authority: 'Department Authority',
  registrar: 'Registrar Staff',
  generator: 'Document Generation Officer',
  verifier: 'Document Verification Officer',
  signing: 'Document Signing & Authorization Officer',
  delivery: 'Delivery & Collection Officer',
  'clearance-library': 'Library Clearance Officer',
  'clearance-store': 'Central Store & Inventory Officer',
  'clearance-counseling': 'Student Counseling & Guidance Officer',
  'clearance-union': 'Student Union Clearance Officer',
  'clearance-medical': 'Medical Centre Clearance Officer',
  'clearance-hall': 'Hall Clearance Officer',
  'clearance-library-head': 'Library Head',
  'clearance-store-head': 'Store & Inventory Head',
  'clearance-counseling-head': 'Student Counseling & Guidance Head',
  'clearance-union-head': 'Student Union Head',
  'clearance-medical-head': 'Medical Centre Head',
  'clearance-hall-head': 'Hall / Provost Head',
  'clearance-department': 'Departmental Clearance Officer',
  'clearance-department-head': 'Department Head',
}

const STAFF_CREDENTIALS = {
  'super-admin': {
    identifier: 'SA001',
    password: 'demo123',
    name: 'System Super Administrator',
    office: 'OneDesk Super Administration',
    designation: 'Super Administrator',
  },
  intake: {
    identifier: 'AVO001',
    password: 'demo123',
  },
  controller: {
    identifier: 'CTRL001',
    password: 'demo123',
  },
  officer: {
    identifier: 'CO001',
    password: 'demo123',
  },
  authority: {
    identifier: 'DA001',
    password: 'demo123',
  },
  registrar: {
    identifier: 'RS001',
    password: 'demo123',
  },
  generator: {
    identifier: 'DGO001',
    password: 'demo123',
  },
  verifier: {
    identifier: 'DVO001',
    password: 'demo123',
  },
  signing: {
    identifier: 'SO001',
    password: 'demo123',
  },
  delivery: {
    identifier: 'DCO001',
    password: 'demo123',
  },
  'clearance-library': {
    identifier: 'LIB001',
    password: 'demo123',
    name: 'Demo Library Officer',
    office: 'University Library',
    designation: 'Library Clearance Officer',
    clearanceOfficeKey: 'library',
  },
  'clearance-store': {
    identifier: 'STORE001',
    password: 'demo123',
    name: 'Demo Store & Inventory Officer',
    office: 'Central Store & Inventory Office',
    designation: 'Central Store & Inventory Officer',
    clearanceOfficeKey: 'store',
  },
  'clearance-counseling': {
    identifier: 'SCG001',
    password: 'demo123',
    name: 'Demo Counseling & Guidance Officer',
    office: 'Student Counseling & Guidance Office',
    designation: 'Student Counseling & Guidance Officer',
    clearanceOfficeKey: 'student-guidance',
  },
  'clearance-union': {
    identifier: 'SU001',
    password: 'demo123',
    name: 'Demo Student Union Officer',
    office: 'Student Union Office',
    designation: 'Student Union Clearance Officer',
    clearanceOfficeKey: 'student-union',
  },
  'clearance-medical': {
    identifier: 'MED001',
    password: 'demo123',
    name: 'Demo Medical Centre Officer',
    office: 'University Medical Centre',
    designation: 'Medical Centre Clearance Officer',
    clearanceOfficeKey: 'medical-centre',
  },
  'clearance-hall': {
    identifier: 'HALL001',
    password: 'demo123',
    name: 'Demo Hall Clearance Officer',
    office: 'Hall Administration / Provost Office',
    designation: 'Hall Clearance Officer',
    clearanceOfficeKey: 'hall-provost',
  },
  'clearance-library-head': {
    identifier: 'LIBH001',
    password: 'demo123',
    name: 'Demo Library Head',
    office: 'University Library',
    designation: 'Library Head',
    clearanceOfficeKey: 'library',
  },
  'clearance-store-head': {
    identifier: 'STOREH001',
    password: 'demo123',
    name: 'Demo Store & Inventory Head',
    office: 'Central Store & Inventory Office',
    designation: 'Store & Inventory Head',
    clearanceOfficeKey: 'store',
  },
  'clearance-counseling-head': {
    identifier: 'SCGH001',
    password: 'demo123',
    name: 'Demo Counseling & Guidance Head',
    office: 'Student Counseling & Guidance Office',
    designation: 'Student Counseling & Guidance Head',
    clearanceOfficeKey: 'student-guidance',
  },
  'clearance-union-head': {
    identifier: 'SUH001',
    password: 'demo123',
    name: 'Demo Student Union Head',
    office: 'Student Union Office',
    designation: 'Student Union Head',
    clearanceOfficeKey: 'student-union',
  },
  'clearance-medical-head': {
    identifier: 'MEDH001',
    password: 'demo123',
    name: 'Demo Medical Centre Head',
    office: 'University Medical Centre',
    designation: 'Medical Centre Head',
    clearanceOfficeKey: 'medical-centre',
  },
  'clearance-hall-head': {
    identifier: 'HALLH001',
    password: 'demo123',
    name: 'Demo Hall / Provost Head',
    office: 'Hall Administration / Provost Office',
    designation: 'Hall / Provost Head',
    clearanceOfficeKey: 'hall-provost',
  },
  'clearance-department': {
    identifier: 'DEPT001',
    password: 'demo123',
    name: 'Departmental Clearance Officers',
    office: 'Academic Departments',
    designation: 'Departmental Clearance Officer',
    clearanceOfficeKey: 'department',
  },
  'clearance-department-head': {
    identifier: 'DH001',
    password: 'demo123',
    name: 'Department Heads',
    office: 'Academic Departments',
    designation: 'Department Head',
    clearanceOfficeKey: 'department',
  },
}

export function getStaffHomePath(staffUser) {
  const role = staffUser?.role
  if (role === 'super-admin') return '/staff/super-admin/dashboard'
  if (role === 'intake') return '/staff/application-verification/dashboard'
  if (role === 'controller') return '/staff/controller/dashboard'
  if (role === 'generator') return '/staff/document-generation'
  if (role === 'verifier') return '/staff/document-verification/dashboard'
  if (role === 'signing') return '/staff/document-signing'
  if (role === 'delivery') return '/staff/document-delivery'
  if (isClearanceRole(role)) return '/staff/clearance/dashboard'
  return '/staff/dashboard'
}

export function loginWithMockCredentials(identifier, password) {
  const normalizedIdentifier = identifier.trim().toLowerCase()

  const matchesStudentIdentity =
    normalizedIdentifier === mockStudent.id.toLowerCase() ||
    normalizedIdentifier === mockStudent.email.toLowerCase()

  if (matchesStudentIdentity && password === mockStudent.password) {
    const safeUser = {
      id: mockStudent.id,
      name: mockStudent.name,
      email: mockStudent.email,
      role: mockStudent.role,
      department: mockStudent.department,
      session: mockStudent.session,
      semester: mockStudent.semester,
      phone: mockStudent.phone,
    }

    localStorage.removeItem(STAFF_STORAGE_KEY)
    localStorage.setItem(STUDENT_STORAGE_KEY, JSON.stringify(safeUser))

    return {
      success: true,
      userType: 'student',
      user: safeUser,
    }
  }

  const matchingStaffEntry = Object.entries(STAFF_CREDENTIALS).find(
    ([, credentials]) =>
      normalizedIdentifier === credentials.identifier.toLowerCase() &&
      password === credentials.password,
  )

  if (matchingStaffEntry) {
    const [staffRole, credentials] = matchingStaffEntry

    const staffUser = {
      id: credentials.identifier,
      role: staffRole,
      name: credentials.name || STAFF_ROLES[staffRole] || 'Staff User',
      office: credentials.office || '',
      designation: credentials.designation || STAFF_ROLES[staffRole] || 'Staff User',
      clearanceOfficeKey: credentials.clearanceOfficeKey || '',
      loginTime: new Date().toISOString(),
    }

    localStorage.removeItem(STUDENT_STORAGE_KEY)
    localStorage.setItem(STAFF_STORAGE_KEY, JSON.stringify(staffUser))

    return {
      success: true,
      userType: 'staff',
      user: staffUser,
    }
  }

  return {
    success: false,
    message: 'Invalid ID / email or password.',
  }
}

export function loginWithMockData(identifier, password) {
  const normalizedIdentifier = identifier.trim().toLowerCase()

  const matchesIdentity =
    normalizedIdentifier === mockStudent.id.toLowerCase() ||
    normalizedIdentifier === mockStudent.email.toLowerCase()

  if (!matchesIdentity || password !== mockStudent.password) {
    return {
      success: false,
      message: 'Invalid Student ID / email or password.',
    }
  }

  const safeUser = {
    id: mockStudent.id,
    name: mockStudent.name,
    email: mockStudent.email,
    role: mockStudent.role,
    department: mockStudent.department,
    session: mockStudent.session,
    semester: mockStudent.semester,
    phone: mockStudent.phone,
  }

  localStorage.setItem(STUDENT_STORAGE_KEY, JSON.stringify(safeUser))

  return {
    success: true,
    user: safeUser,
  }
}

export function loginAsStaff(staffRole, identifier, password) {
  const credentials = STAFF_CREDENTIALS[staffRole]

  if (
    !credentials ||
    identifier.trim().toLowerCase() !== credentials.identifier.toLowerCase() ||
    password !== credentials.password
  ) {
    return {
      success: false,
      message: 'Invalid staff ID or password.',
    }
  }

  const staffUser = {
    id: credentials.identifier,
    role: staffRole,
    name: STAFF_ROLES[staffRole] || 'Staff User',
    loginTime: new Date().toISOString(),
  }

  localStorage.removeItem(STUDENT_STORAGE_KEY)
  localStorage.setItem(STAFF_STORAGE_KEY, JSON.stringify(staffUser))

  return {
    success: true,
    user: staffUser,
  }
}

export function getCurrentUser() {
  const stored = localStorage.getItem(STUDENT_STORAGE_KEY)

  if (!stored) {
    return null
  }

  try {
    return JSON.parse(stored)
  } catch {
    localStorage.removeItem(STUDENT_STORAGE_KEY)
    return null
  }
}

export function getCurrentStaffUser() {
  const stored = localStorage.getItem(STAFF_STORAGE_KEY)

  if (!stored) {
    return null
  }

  try {
    return JSON.parse(stored)
  } catch {
    localStorage.removeItem(STAFF_STORAGE_KEY)
    return null
  }
}

export function logoutMockUser() {
  localStorage.removeItem(STUDENT_STORAGE_KEY)
  localStorage.removeItem(STAFF_STORAGE_KEY)
}