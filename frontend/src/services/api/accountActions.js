import { adminApi, apiMessage } from './admin.js'

// Ban / unban with the "last active account" warning. Returns true when something changed.
export async function toggleBan(account, onError) {
  const banning = account.isActive
  const verb = banning ? 'ban' : 'unban'
  const note = banning ? ' They will be signed out and cannot log in until unbanned.' : ''
  if (!window.confirm(`Do you want to ${verb} ${account.name} (${account.loginId ?? account.registrationNo})?${note}`)) return false
  try {
    await adminApi.setBan(account.id, banning)
    return true
  } catch (e) {
    const data = e?.response?.data
    if (data?.code === 'LAST_ACTIVE' && window.confirm(`${data.message}\n\nBan anyway?`)) {
      try { await adminApi.setBan(account.id, true, true); return true } catch (e2) { onError(apiMessage(e2)) }
    } else if (data?.code !== 'LAST_ACTIVE') onError(apiMessage(e))
    return false
  }
}

export async function removeAccount(account, onError) {
  if (!window.confirm(`Permanently delete ${account.name} (${account.loginId ?? account.registrationNo})? This cannot be undone.`)) return false
  try {
    await adminApi.deleteAccount(account.id)
    return true
  } catch (e) {
    onError(apiMessage(e))
    return false
  }
}
