export function createRequestActivityEntry({
  requestId,
  stage,
  office,
  action,
  officerName = '',
  officerId = '',
  designation = '',
  fromOffice = '',
  toOffice = '',
  remarks = '',
  timestamp = new Date().toISOString(),
}) {
  return {
    id: `${requestId}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    stage,
    office,
    action,
    officerName,
    officerId,
    designation,
    fromOffice,
    toOffice,
    remarks,
    timestamp,
  }
}

export function getCurrentStaffActor(defaults = {}) {
  try {
    const stored = JSON.parse(localStorage.getItem('onedesk_demo_staff_user') || '{}')
    const storedName = stored?.name
    const roleLikeNames = [
      'Application Scrutiny Officer',
      'Clearance Officer',
      'Department Authority',
      'Registrar Staff',
    ]

    return {
      officerName:
        storedName && !roleLikeNames.includes(storedName)
          ? storedName
          : defaults.officerName || storedName || 'Staff Officer',
      officerId: stored?.id || defaults.officerId || '',
      designation: stored?.designation || defaults.designation || stored?.name || '',
    }
  } catch {
    return {
      officerName: defaults.officerName || 'Staff Officer',
      officerId: defaults.officerId || '',
      designation: defaults.designation || '',
    }
  }
}
