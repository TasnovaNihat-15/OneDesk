import { useEffect, useState } from 'react'
import client from '../services/api/client'

export function useProfile() {
  const [state, setState] = useState({ profile: null, loading: true, error: null })

  useEffect(() => {
    let cancelled = false
    client
      .get('/profile')
      .then((res) => !cancelled && setState({ profile: res.data, loading: false, error: null }))
      .catch((error) => !cancelled && setState({ profile: null, loading: false, error }))
    return () => {
      cancelled = true
    }
  }, [])

  return state
}
