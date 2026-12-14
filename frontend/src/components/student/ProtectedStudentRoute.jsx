import { Navigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'
import { getCurrentUser } from '../../services/session.js'

export default function ProtectedStudentRoute({ children }) {
  const { user, loggingOut } = useAuth()
  if (!user || !getCurrentUser()) {
    return loggingOut ? null : <Navigate to="/login" replace />
  }
  return children
}
