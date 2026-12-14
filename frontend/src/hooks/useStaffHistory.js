import { useEffect, useState } from 'react'
import client from '../services/api/client.js'

// GET /api/applications/history: applications this staff member has already acted on.
// Optional: { documentType, from, to }. documentType is an API enum, dates look like 2026-12-31.
export default function useStaffHistory({ documentType, from, to } = {}) {
    const [history, setHistory] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    useEffect(() => {
        let cancelled = false
        setLoading(true)
        setError('')

        client
            .get('/applications/history', {
                params: {
                    documentType: documentType || undefined,
                    from: from || undefined,
                    to: to || undefined,
                },
            })
            .then(({ data }) => {
                if (!cancelled) setHistory(data.history)
            })
            .catch((err) => {
                if (!cancelled) {
                    setError(err.response?.data?.message ?? 'Could not load the history.')
                }
            })
            .finally(() => {
                if (!cancelled) setLoading(false)
            })

        return () => {
            cancelled = true
        }
    }, [documentType, from, to])

    return { history, loading, error }
}