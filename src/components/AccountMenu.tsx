import { CircleUserRound, User } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { useIsLoggedIn, useLogout } from '../api/session'
import { loginPath } from '../lib/next'

export function AccountMenu() {
  const isLoggedIn = useIsLoggedIn()
  const logout = useLogout()
  const navigate = useNavigate()
  const { pathname, search } = useLocation()
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  if (isLoggedIn === undefined) return <div className="size-10" />
  if (!isLoggedIn) {
    return (
      <Link to={loginPath(pathname + search)} className="flex items-center gap-2 p-2 font-semibold hover:underline">
        <User size={22} aria-hidden />
        <span className="max-sm:sr-only">Log in</span>
      </Link>
    )
  }

  const item = 'block w-full px-4 py-3 text-left font-semibold hover:bg-white/10'
  return (
    <div className="relative">
      <button type="button" className="p-2" aria-label="Account" aria-expanded={open} onClick={() => setOpen(!open)}>
        <CircleUserRound size={26} className="text-step" />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} aria-hidden />
          <div className="absolute top-full right-0 z-40 w-44 bg-raised shadow-2xl">
            <Link to="/orders" className={item} onClick={() => setOpen(false)}>
              My orders
            </Link>
            <button
              type="button"
              className={item}
              disabled={logout.isPending}
              onClick={() => logout.mutate(undefined, { onSuccess: () => navigate('/') })}
            >
              Log out
            </button>
          </div>
        </>
      )}
    </div>
  )
}
