import client from './client'

// Turns a plain object into FormData, skipping empty values and files that were not chosen.
function toFormData(values) {
  const fd = new FormData()
  Object.entries(values).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return
    fd.append(key, value)
  })
  return fd
}

export function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export const apiMessage = (error, fallback = 'Something went wrong') =>
  error?.response?.data?.message || fallback

export const adminApi = {
  departments: () => client.get('/admin/departments').then((r) => r.data),
  semesters: () => client.get('/admin/semesters').then((r) => r.data),

  listStudents: (params) => client.get('/admin/students', { params }).then((r) => r.data),
  getStudent: (id) => client.get(`/admin/students/${id}`).then((r) => r.data),
  createStudent: (values) => client.post('/admin/students', toFormData(values)).then((r) => r.data),
  updateStudent: (id, values) => client.patch(`/admin/students/${id}`, toFormData(values)).then((r) => r.data),
  setStudentActive: (id, isActive) =>
    client.patch(`/admin/students/${id}`, toFormData({ isActive: String(isActive) })).then((r) => r.data),
  resetPassword: (id, password) =>
    client.post(`/admin/students/${id}/reset-password`, password ? { password } : {}).then((r) => r.data),
  studentImageUrl: (id, kind, bust = '') => `/api/admin/students/${id}/${kind}${bust ? `?v=${bust}` : ''}`,

  getActivity: (id) => client.get(`/admin/students/${id}/activity`).then((r) => r.data),

  grades: () => client.get('/admin/grades').then((r) => r.data),
  getResults: (id) => client.get(`/admin/students/${id}/results`).then((r) => r.data),
  saveResults: (id, level, body) => client.put(`/admin/students/${id}/results/${level}`, body).then((r) => r.data),
  setFinalized: (id, level, finalized) =>
    client.post(`/admin/students/${id}/results/${level}/finalize`, { finalized }).then((r) => r.data),

  // Excel imports. dryRun=true only checks the file and returns a per-row preview.
  importStudents: (file, images, dryRun) => {
    const fd = new FormData()
    fd.append('file', file)
    images.forEach((img) => fd.append('images', img))
    return client.post('/admin/students/bulk', fd, { params: dryRun ? { dryRun: 1 } : {} }).then((r) => r.data)
  },
  importResults: (file, _images, dryRun) => {
    const fd = new FormData()
    fd.append('file', file)
    return client.post('/admin/results/bulk', fd, { params: dryRun ? { dryRun: 1 } : {} }).then((r) => r.data)
  },
  downloadTemplate: async (kind) => {
    const res = await client.get(`/admin/${kind}/bulk-template`, { responseType: 'blob' })
    saveBlob(res.data, kind === 'students' ? 'student-import-template.xlsx' : 'result-import-template.xlsx')
  },

  listStaff: (params) => client.get('/admin/staff', { params }).then((r) => r.data),
  getStaff: (id) => client.get(`/admin/staff/${id}`).then((r) => r.data),
  createStaff: (body) => client.post('/admin/staff', body).then((r) => r.data),
  updateStaff: (id, body) => client.patch(`/admin/staff/${id}`, body).then((r) => r.data),

  // Students and staff share these.
  setBan: (id, banned, force = false) => client.post(`/admin/users/${id}/ban`, { banned, force }).then((r) => r.data),
  resetUserPassword: (id, password) => client.post(`/admin/users/${id}/reset-password`, password ? { password } : {}).then((r) => r.data),
  deleteAccount: (id) => client.delete(`/admin/users/${id}`).then((r) => r.data),

  // Applications (documents + clearance) and Super Admin overrides
  listRequests: (params) => client.get('/admin/requests', { params }).then((r) => r.data),
  requestSummary: () => client.get('/admin/requests/summary').then((r) => r.data),
  requestActions: (kind, id) => client.get(`/admin/requests/${kind}/${id}/actions`).then((r) => r.data),
  overrideRequest: (kind, id, type, remark) =>
    client.post(`/admin/requests/${kind}/${id}/override`, { type, remark }).then((r) => r.data),
  getApplication: (id) => client.get(`/applications/${id}`).then((r) => r.data),
  getClearance: (id) => client.get(`/clearance/${id}`).then((r) => r.data),

  listNotices: () => client.get('/admin/notices').then((r) => r.data),
  createNotice: (body) => client.post('/admin/notices', body).then((r) => r.data),
  updateNotice: (id, body) => client.patch(`/admin/notices/${id}`, body).then((r) => r.data),
  deleteNotice: (id) => client.delete(`/admin/notices/${id}`).then((r) => r.data),
}
