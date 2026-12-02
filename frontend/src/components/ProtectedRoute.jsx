import { useState, useEffect } from 'react'
import { Navigate } from 'react-router-dom'

// Wraps admin pages. Checks /api/me.php — redirects to login if not authenticated.
export default function ProtectedRoute({ children }) {
  const [status, setStatus] = useState('checking') // 'checking' | 'ok' | 'unauth'

  useEffect(() => {
    fetch('/api/me.php', { cache: 'no-store' })
      .then(r => r.json())
      .then(data => setStatus(data.ok ? 'ok' : 'unauth'))
      .catch(() => setStatus('unauth'))
  }, [])

  if (status === 'checking') {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <p className="text-gray-400 animate-pulse">লোড হচ্ছে...</p>
      </div>
    )
  }

  if (status === 'unauth') {
    return <Navigate to="/admin/login" replace />
  }

  return children
}
