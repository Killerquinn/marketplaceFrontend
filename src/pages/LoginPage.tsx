import { Navigate, useSearchParams } from 'react-router'
import { useIsLoggedIn } from '../api/session'
import { AuthPanel } from '../components/AuthPanel'
import { AuthLayout } from '../layouts/AuthLayout'
import { safeNext } from '../lib/next'

export function LoginPage() {
  const [params] = useSearchParams()
  if (useIsLoggedIn()) return <Navigate to={safeNext(params.get('next'))} replace />

  return (
    <AuthLayout>
      <title>Log in - Abene</title>
      <h1 className="sr-only">Log in</h1>
      <AuthPanel />
    </AuthLayout>
  )
}
