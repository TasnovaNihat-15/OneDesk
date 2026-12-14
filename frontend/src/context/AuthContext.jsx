import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import client from '../services/api/client'
import { setSessionUser, registerLogout } from '../services/session.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null)
    const [loading, setLoading] = useState(true)
    const [loggingOut, setLoggingOut] = useState(false)

    // Always update the session cache and React state together.
    const applyUser = useCallback((u) => {
        setSessionUser(u)
        setUser(u)
    }, [])

    useEffect(() => {
        client.get('/auth/me')
            .then((res) => applyUser(res.data))
            .catch(() => applyUser(null))
            .finally(() => setLoading(false))
    }, [applyUser])

    const login = useCallback(async (loginId, password) => {
        const res = await client.post('/auth/login', { loginId, password })
        applyUser(res.data)
        return res.data
    }, [applyUser])

    const logout = useCallback(async () => {
        setLoggingOut(true)
        applyUser(null) // clear first, so the next page already sees "logged out"
        try {
            await client.post('/auth/logout')
        } catch {
            // network failure: the cookie stays until it expires or the next logout
        } finally {
            setLoggingOut(false)
        }
    }, [applyUser])

    useEffect(() => { registerLogout(logout) }, [logout])

    // Render nothing until we know who is logged in, so no page ever sees
    // an empty session while /auth/me is still loading.
    if (loading) return null

    return (
        <AuthContext.Provider value={{ user, loading, loggingOut, login, logout }}>
            {children}
        </AuthContext.Provider>
    )
}

export const useAuth = () => useContext(AuthContext)