const SUPER_ADMIN_ACTIONS_KEY = 'onedesk_super_admin_actions'

function readOverrides() {
  try {
    const value = JSON.parse(localStorage.getItem(SUPER_ADMIN_ACTIONS_KEY) || '{}')
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {}
  } catch {
    return {}
  }
}

export function getSuperAdminOverride(requestId) {
  return readOverrides()[requestId] || null
}

export function applySuperAdminOverride(request) {
  if (!request?.id) return request
  const override = getSuperAdminOverride(request.id)
  return override ? { ...request, ...override } : request
}

export function saveSuperAdminOverride(requestId, patch) {
  const overrides = readOverrides()
  overrides[requestId] = {
    ...(overrides[requestId] || {}),
    ...patch,
  }
  localStorage.setItem(SUPER_ADMIN_ACTIONS_KEY, JSON.stringify(overrides))
  return overrides[requestId]
}

export function clearSuperAdminOverrides() {
  localStorage.removeItem(SUPER_ADMIN_ACTIONS_KEY)
}
