export const label = (value) =>
    value
        ? String(value).toLowerCase().split('_').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ')
        : '—'

export const tierLabel = (tier) => ({ REGULAR: 'Normal', URGENT: 'Express' }[tier] ?? label(tier))


export const toTypeEnum = (name) => name.toUpperCase().replace(' ', '_')

export const toMoney = (amount) => (amount == null ? '—' : `৳${amount}`)

export function formatDate(value) {
    if (!value) return '—'
    return new Date(value).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

export function formatDateTime(value) {
    if (!value) return '—'
    return new Date(value).toLocaleString('en-GB', {
        day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
    })
}