import { useMutation } from '@tanstack/react-query'
import { useNavigate, useSearchParams } from 'react-router'
import { api, isStatus } from '../api/client'
import { useRefreshSession } from '../api/session'
import { Button, ButtonLink } from '../components/ui'
import { AuthLayout } from '../layouts/AuthLayout'
import { sentence, showToast } from '../lib/toast'

/** The link works once and email scanners open links too, so it is used only after a click. */
export function MagicPage() {
  const [params] = useSearchParams()
  const token = params.get('token')
  const navigate = useNavigate()
  const refreshSession = useRefreshSession()
  const logIn = useMutation({
    mutationFn: async () => {
      await api('/auth/magic', 'POST', { token })
      await refreshSession()
    },
    meta: { silent: true },
    onSuccess: () => {
      showToast('You are logged in')
      navigate('/', { replace: true })
    },
  })
  const isDead = !token || isStatus(logIn.error, 400)

  return (
    <AuthLayout>
      <title>Log in - Abene</title>
      <div className="flex flex-col gap-5">
        <h1 className="text-lg">{isDead ? "This link doesn't work" : 'Welcome back'}</h1>
        {isDead ? (
          <>
            <p className="leading-relaxed">It has expired or was already used. Ask for a new one.</p>
            <ButtonLink to="/login">Get a new link</ButtonLink>
          </>
        ) : (
          <>
            <p className="leading-relaxed">Click the button to finish logging in.</p>
            {logIn.error && (
              <p role="alert" className="font-semibold text-danger">
                {sentence(logIn.error.message)}
              </p>
            )}
            <Button busy={logIn.isPending} onClick={() => logIn.mutate()}>
              Log in
            </Button>
          </>
        )}
      </div>
    </AuthLayout>
  )
}
