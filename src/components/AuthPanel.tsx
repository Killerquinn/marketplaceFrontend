import { useMutation, useQuery } from '@tanstack/react-query'
import { useState, type FormEvent, type ReactNode } from 'react'
import { api } from '../api/client'
import { serverCartQuery } from '../api/queries'
import { useRefreshSession } from '../api/session'
import { sentence, showToast } from '../lib/toast'
import { Button } from './ui'

const LINK_LIFETIME = 15 * 60 * 1000
const field = 'h-12 w-full bg-field px-4 text-base font-semibold outline-offset-0 placeholder:text-muted'

type Mode = 'login' | 'register'

/** Log in with an emailed link, or create an account with an emailed code. The page around it notices the login. */
export function AuthPanel() {
  const [mode, setMode] = useState<Mode>('login')
  const [email, setEmail] = useState('')

  const tab = (value: Mode, name: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={mode === value}
      className={`flex-1 border-b-2 pb-3 font-bold ${mode === value ? 'border-accent' : 'border-white/20 text-muted hover:text-white'}`}
      onClick={() => setMode(value)}
    >
      {name}
    </button>
  )

  return (
    <div>
      <div role="tablist" className="mb-6 flex">
        {tab('login', 'Log in')}
        {tab('register', 'Create account')}
      </div>
      {mode === 'login' ? (
        <Login email={email} setEmail={setEmail} onSwitch={() => setMode('register')} />
      ) : (
        <Register email={email} setEmail={setEmail} onSwitch={() => setMode('login')} />
      )}
    </div>
  )
}

interface FormProps {
  email: string
  setEmail: (email: string) => void
  onSwitch: () => void
}

function Login({ email, setEmail, onSwitch }: FormProps) {
  const [sentAt, setSentAt] = useState<number | null>(null)
  const send = useMutation({
    mutationFn: () => api('/auth/login', 'POST', { email }),
    meta: { silent: true },
    onSuccess: () => setSentAt(Date.now()),
  })

  // The link opens in another tab, so this one keeps checking for the new session until the link expires.
  useQuery({
    ...serverCartQuery,
    refetchInterval: () => (sentAt !== null && Date.now() - sentAt < LINK_LIFETIME ? 3000 : false),
    refetchIntervalInBackground: true,
  })

  if (sentAt !== null) {
    return (
      <div className="flex flex-col gap-4 leading-relaxed">
        <h2 className="text-lg">Check your email</h2>
        <p>
          If <b>{email}</b> has an account, a login link is on its way. Open it in this browser and this page will continue by itself.
        </p>
        <p className="text-muted">
          Nothing arrived? You may not have an account yet. <TextButton onClick={onSwitch}>Create account</TextButton>
        </p>
        <Button look="outline" onClick={() => setSentAt(null)}>
          Use another email
        </Button>
      </div>
    )
  }
  return (
    <EmailForm email={email} setEmail={setEmail} action="Get login link" mutation={send}>
      No password needed. We'll email you a link.
    </EmailForm>
  )
}

function Register({ email, setEmail, onSwitch }: FormProps) {
  const [codeSent, setCodeSent] = useState(false)
  const [code, setCode] = useState('')
  const refreshSession = useRefreshSession()

  const send = useMutation({
    mutationFn: () => api('/auth/register', 'POST', { email }),
    meta: { silent: true },
    onSuccess: () => setCodeSent(true),
  })
  const verify = useMutation({
    mutationFn: async () => {
      await api('/auth/register/verify', 'POST', { email, code })
      await refreshSession()
    },
    meta: { silent: true },
    onSuccess: () => showToast('Your account is ready, you are logged in'),
  })

  if (!codeSent) {
    return (
      <EmailForm email={email} setEmail={setEmail} action="Continue with email" mutation={send}>
        No password needed. We'll send a code to your email.
      </EmailForm>
    )
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    verify.mutate()
  }
  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <p className="leading-relaxed">
        Enter the 6-digit code we sent to <b>{email}</b>.
      </p>
      <input
        className={`${field} text-center text-xl tracking-[0.4em]`}
        aria-label="Code"
        inputMode="numeric"
        autoComplete="one-time-code"
        autoFocus
        required
        pattern="[0-9]{6}"
        title="6 digits"
        maxLength={6}
        value={code}
        onChange={(event) => setCode(event.target.value.replace(/\D/g, ''))}
      />
      <FormError error={verify.error ?? send.error} />
      <Button type="submit" busy={verify.isPending}>
        Create account
      </Button>
      <p className="text-xs leading-relaxed text-muted">
        No code? You may already have an account. <TextButton onClick={onSwitch}>Log in</TextButton>
        <br />
        <TextButton
          onClick={() => {
            verify.reset()
            send.mutate(undefined, { onSuccess: () => showToast('We sent a new code') })
          }}
        >
          Send a new code
        </TextButton>{' '}
        or <TextButton onClick={() => setCodeSent(false)}>use another email</TextButton>
      </p>
    </form>
  )
}

function EmailForm({ email, setEmail, action, mutation, children }: {
  email: string
  setEmail: (email: string) => void
  action: string
  mutation: { mutate: () => void; isPending: boolean; error: Error | null }
  children: ReactNode
}) {
  function submit(event: FormEvent) {
    event.preventDefault()
    mutation.mutate()
  }
  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <input
        className={field}
        type="email"
        name="email"
        aria-label="Email"
        placeholder="Email"
        autoComplete="email"
        required
        value={email}
        onChange={(event) => setEmail(event.target.value.trim())}
      />
      <p className="text-xs text-muted">{children}</p>
      <FormError error={mutation.error} />
      <Button type="submit" busy={mutation.isPending}>
        {action}
      </Button>
    </form>
  )
}

function FormError({ error }: { error: Error | null }) {
  return error && <p role="alert" className="font-semibold text-danger">{sentence(error.message)}</p>
}

function TextButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" className="font-bold text-accent hover:underline" onClick={onClick}>
      {children}
    </button>
  )
}
