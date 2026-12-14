export const ID_METHODS = [
    { value: 'STUDENT_ID_CARD', label: 'Student ID card' },
    { value: 'NATIONAL_ID', label: 'National ID card' },
    { value: 'PASSPORT', label: 'Passport' },
    { value: 'AUTHORIZATION_LETTER', label: 'Authorization letter (other recipient)' },
]

export const idMethodLabel = (value) => ID_METHODS.find((m) => m.value === value)?.label ?? '—'

const NOMINEE_ONLY = ['AUTHORIZATION_LETTER']

export const idMethodsFor = (receiver) =>
    receiver === 'NOMINEE' ? ID_METHODS : ID_METHODS.filter((m) => !NOMINEE_ONLY.includes(m.value))

export const receiverTypeLabel = (type) => ({ STUDENT: 'Student', NOMINEE: 'Nominee' }[type] ?? '')
