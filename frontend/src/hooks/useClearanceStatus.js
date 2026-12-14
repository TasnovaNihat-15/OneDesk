import { getMyClearances } from '../services/clearanceApi.js'
import { useApiData } from './useApiData.js'

export function useClearanceStatus() {
  const { data, loading, error, reload } = useApiData(getMyClearances, [])
  const list = data || []
  const cleared = list.some((item) => item.status === 'CLEARED')
  const active = list.find((item) => item.status === 'IN_PROGRESS' || item.status === 'EDIT_REQUESTED')
  const state = cleared ? 'cleared' : active ? 'pending' : 'required'
  const label = cleared
    ? 'Clearance Completed'
    : active?.status === 'EDIT_REQUESTED'
      ? 'Correction needed'
      : active
        ? 'In progress'
        : 'Clearance Required'
  return { loading, error, reload, state, label, eligible: cleared, active }
}
