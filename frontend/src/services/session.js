import { isClearanceRole } from './clearanceConfig.js'

const SIMPLE_ROLE = {
    SUPER_ADMIN: 'super-admin',
    SCRUTINY_OFFICER: 'intake',
    DOC_GENERATION_OFFICER: 'generator',
    DOC_VERIFICATION_OFFICER: 'verifier',
    SIGNING_OFFICER: 'signing',
    COUNTER_OFFICER: 'delivery',
    DEPT_HEAD: 'dept-head',
    DEPT_CLEARANCE_OFFICER: 'dept-officer',
}
const OFFICE_ROLE = {
    LIBRARY: 'library', PROVOST_HALL: 'hall', STUDENT_WELFARE: 'counseling',
    TREASURER: 'union', MEDICAL: 'medical', PROCTOR: 'store',
}
const OFFICE_KEY = {
    LIBRARY: 'library', PROVOST_HALL: 'hall-provost', STUDENT_WELFARE: 'student-guidance',
    TREASURER: 'student-union', MEDICAL: 'medical-centre', PROCTOR: 'store',
}
const OFFICE_NAME = {
    LIBRARY: 'University Library',
    PROVOST_HALL: 'Hall Administration / Provost Office',
    STUDENT_WELFARE: 'Student Counseling & Guidance Office',
    TREASURER: 'Student Union Office',
    MEDICAL: 'University Medical Centre',
    PROCTOR: 'Proctor Office',
}

function toLegacyStudent(u) {
    return {
        id: u.loginId, name: u.name, email: u.email, role: 'student',
        department: u.departmentName, session: u.session,
        semester: u.semester, phone: u.phone,
    }
}

function toLegacyStaff(u) {
    let role = SIMPLE_ROLE[u.role] || ''
    if (u.role === 'CLEARANCE_OFFICER') role = `clearance-${OFFICE_ROLE[u.clearanceOffice]}`
    if (u.role === 'CLEARANCE_HEAD') role = `clearance-${OFFICE_ROLE[u.clearanceOffice]}-head`

    let office = ''
    let clearanceOfficeKey = ''
    if (u.clearanceOffice) {
        office = OFFICE_NAME[u.clearanceOffice]
        clearanceOfficeKey = OFFICE_KEY[u.clearanceOffice]
    } else if (u.role === 'DEPT_HEAD' || u.role === 'DEPT_CLEARANCE_OFFICER') {
        office = `Department of ${u.departmentName}`
        clearanceOfficeKey = 'department'
    } else if (u.role === 'SUPER_ADMIN') {
        office = 'OneDesk Super Administration'
    }

    return {
        id: u.loginId, role, name: u.name, office,
        designation: u.designation || '', clearanceOfficeKey,
        departmentCode: u.departmentCode || '',
    }
}

// The current user, filled by AuthProvider after /auth/me or login.
let student = null
let staff = null
let logoutHandler = null

export function setSessionUser(user) {
    student = null
    staff = null
    if (!user) return
    if (user.role === 'STUDENT') student = toLegacyStudent(user)
    else staff = toLegacyStaff(user)
}

export const getCurrentUser = () => student
export const getCurrentStaffUser = () => staff

export function registerLogout(fn) { logoutHandler = fn }
export function logoutMockUser() { if (logoutHandler) logoutHandler() }

export function getStaffHomePath(staffUser) {
    const role = staffUser?.role
    if (role === 'super-admin') return '/staff/super-admin/dashboard'
    if (role === 'intake') return '/staff/application-verification/dashboard'
    if (role === 'generator') return '/staff/document-generation'
    if (role === 'verifier') return '/staff/document-verification/dashboard'
    if (role === 'signing') return '/staff/document-signing'
    if (role === 'delivery') return '/staff/document-delivery'
    if (role === 'dept-head') return '/staff/dept-head/dashboard'
    if (isClearanceRole(role)) return '/staff/clearance/dashboard'
    return '/staff/dashboard'
}

// For a backend user object (what /auth/me returns).
export function getHomePath(user) {
    if (user?.role === 'STUDENT') return '/student/dashboard'
    return getStaffHomePath(toLegacyStaff(user))
}