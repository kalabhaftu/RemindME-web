'use client'

import { useState } from 'react'
import { createClient } from '@/utils/supabase/client'
import { useRouter } from 'next/navigation'
import { BellRing, Eye, EyeOff, LockKeyhole, Mail } from 'lucide-react'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [magicLinkSent, setMagicLinkSent] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim() || !password.trim()) {
      setErrorMsg('Please enter both email and password.')
      return
    }
    setLoading(true)
    setErrorMsg('')
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })
    setLoading(false)
    if (error) {
      setErrorMsg(error.message)
    } else {
      router.push('/')
      router.refresh()
    }
  }

  const handleSignUp = async (e: React.FormEvent | React.MouseEvent) => {
    e.preventDefault()
    if (!email.trim() || !password.trim()) {
      setErrorMsg('Please enter both email and password.')
      return
    }
    setLoading(true)
    setErrorMsg('')
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    })
    setLoading(false)
    if (error) {
      setErrorMsg(error.message)
    } else {
      setErrorMsg('Account created! Please check your email to verify your account before signing in.')
    }
  }

  const handleGoogleLogin = async () => {
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    })
  }

  const handleMagicLink = async () => {
    if (!email.trim()) {
      setErrorMsg('Enter your email first.')
      return
    }
    setLoading(true)
    setErrorMsg('')
    setMagicLinkSent(false)
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim().toLowerCase(),
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    })
    setLoading(false)
    if (error) setErrorMsg(error.message)
    else setMagicLinkSent(true)
  }

  return (
    <main className="flex min-h-screen w-full items-center justify-center bg-background px-4 py-8 text-on-background sm:px-6">
      <section className="m3-card w-full max-w-md p-6 sm:p-8" aria-labelledby="auth-heading">
        <div className="mb-7 flex flex-col items-center text-center">
          <span className="mb-4 grid size-14 place-items-center rounded-2xl bg-primary-container text-on-primary-container" aria-hidden="true">
            <BellRing size={28} strokeWidth={1.9} />
          </span>
          <h1 id="auth-heading" className="m-0 text-3xl font-bold tracking-tight text-on-surface">Welcome to RemindME</h1>
          <p className="mt-2 text-sm text-on-surface-variant">Sign in or create an account to manage your reminders.</p>
        </div>

        {errorMsg && (
          <div className="mb-5 rounded-2xl border border-error bg-error-container px-4 py-3 text-sm font-medium text-on-error-container" role="alert" aria-live="assertive">
            {errorMsg}
          </div>
        )}

        {magicLinkSent && (
          <div className="mb-5 rounded-2xl border border-outline bg-secondary-container px-4 py-3 text-sm font-medium text-on-secondary-container" role="status" aria-live="polite">
            Check your email and open the link to sign in.
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="email" className="block text-sm font-semibold text-on-surface">Email address</label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant" size={19} aria-hidden="true" />
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="m3-field w-full px-4 py-3 pl-12 text-sm"
                placeholder="you@example.com"
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="password" className="block text-sm font-semibold text-on-surface">Password</label>
            <div className="relative">
              <LockKeyhole className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant" size={19} aria-hidden="true" />
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="m3-field w-full px-4 py-3 pl-12 pr-12 text-sm"
                placeholder="Enter your password"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="m3-icon-button absolute right-2 top-1/2 size-10 -translate-y-1/2"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
              >
                {showPassword ? <EyeOff size={19} aria-hidden="true" /> : <Eye size={19} aria-hidden="true" />}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-2">
            <button type="submit" disabled={loading} className="m3-button w-full">
              {loading ? 'Signing in…' : 'Sign in'}
            </button>
            <button type="button" onClick={handleSignUp} disabled={loading} className="m3-button m3-button-outlined w-full">
              Create account
            </button>
          </div>
        </form>

        <div className="my-6 flex items-center gap-3" aria-hidden="true">
          <hr className="m3-divider flex-1" />
          <span className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">or</span>
          <hr className="m3-divider flex-1" />
        </div>

        <button type="button" onClick={handleGoogleLogin} className="m3-button m3-button-outlined w-full justify-center">
          <svg className="size-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path
                fill="#4285F4"
                style={{ fill: '#4285F4' }}
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                style={{ fill: '#34A853' }}
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                style={{ fill: '#FBBC05' }}
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                style={{ fill: '#EA4335' }}
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
          </svg>
          Continue with Google
        </button>

        <button type="button" onClick={handleMagicLink} disabled={loading} className="m3-button m3-button-tonal mt-3 w-full justify-center">
          <Mail size={19} aria-hidden="true" />
          Send magic link
        </button>
      </section>
    </main>
  )
}
