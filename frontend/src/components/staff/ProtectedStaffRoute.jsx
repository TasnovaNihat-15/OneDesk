import { Navigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'
import { getCurrentStaffUser, getStaffHomePath } from '../../services/session.js'

export default function ProtectedStaffRoute({ children, allowedRoles }) {
    const { user, loggingOut } = useAuth()
    const staffUser = user ? getCurrentStaffUser() : null

    if (!staffUser) return loggingOut ? null : <Navigate to="/login" replace />
    if (!allowedRoles || allowedRoles.length === 0) return children
    if (!allowedRoles.includes(staffUser.role)) {
        return <Navigate to={getStaffHomePath(staffUser)} replace />
    }
    return children
}