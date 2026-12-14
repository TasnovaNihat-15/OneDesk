import { useEffect, useState } from 'react'
import client from '../services/api/client'

const formatDate = (iso) =>
  new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })

export function useNotices() {
  const [state, setState] = useState({ notices: [], loading: true, error: null })

  useEffect(() => {
    let cancelled = false
    client
      .get('/notices')
      .then((res) => {
        if (cancelled) return
        const notices = res.data.map((n) => ({ ...n, date: formatDate(n.publishedAt) }))
        setState({ notices, loading: false, error: null })
      })
      .catch((error) => !cancelled && setState({ notices: [], loading: false, error }))
    return () => {
      cancelled = true
    }
  }, [])

  return state
}
