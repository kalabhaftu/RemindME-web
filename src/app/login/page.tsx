'use client'

import { useState } from 'react'
import { createClient } from '@/utils/supabase/client'
import { useRouter } from 'next/navigation'
import { symbolMarkup } from '@/components/dashboard-icons'
import { MaterialSymbol } from '@/components/ui/MaterialSymbol'
import { Button, Card, Divider, TextField } from 'material/react'
import { getSafeInternalRedirectPath } from '@/lib/auth-redirect'

const GOOGLE_ICON_MARKUP = `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>`

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [magicLinkSent, setMagicLinkSent] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  const getPostAuthPath = () => getSafeInternalRedirectPath(
    new URLSearchParams(window.location.search).get('next'),
  )

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim() || !password.trim()) {
      setErrorMsg('Please enter both email and password.')
      return
    }
    setLoading(true)
    setErrorMsg('')
    const nextPath = getPostAuthPath()
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })
    setLoading(false)
    if (error) {
      setErrorMsg(error.message)
    } else {
      router.push(nextPath)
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
    const nextPath = getPostAuthPath()
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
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
    const nextPath = getPostAuthPath()
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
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
    const nextPath = getPostAuthPath()
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim().toLowerCase(),
      options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}` },
    })
    setLoading(false)
    if (error) setErrorMsg(error.message)
    else setMagicLinkSent(true)
  }

  return (
    <main className="flex min-h-screen w-full items-center justify-center bg-background px-4 py-8 text-on-background sm:px-6">
      <Card className="w-full max-w-md p-6 sm:p-8" variant="filled" aria-labelledby="auth-heading">
        <div className="mb-7 flex flex-col items-center text-center">
          <span className="mb-4 grid size-14 place-items-center rounded-2xl bg-primary-container text-on-primary-container" aria-hidden="true">
            <MaterialSymbol name="notifications_active" size={28} />
          </span>
          <h1 id="auth-heading" className="m3-type-headline-large-emphasized m-0 text-on-surface">Welcome to RemindME</h1>
          <p className="mt-2 text-sm text-on-surface-variant">Sign in or create an account to manage your reminders.</p>
        </div>

        {errorMsg && (
          <div className="m3-type-body-medium-emphasized mb-5 rounded-2xl border border-error bg-error-container px-4 py-3 text-on-error-container" role="alert" aria-live="assertive">
            {errorMsg}
          </div>
        )}

        {magicLinkSent && (
          <div className="m3-type-body-medium-emphasized mb-5 rounded-2xl border border-outline-variant bg-secondary-container px-4 py-3 text-on-secondary-container" role="status" aria-live="polite">
            Check your email and open the link to sign in.
          </div>
        )}

        <form onSubmit={handleLogin} className="flex flex-col gap-4">
          <TextField
            className="w-full"
            variant="outlined"
            id="email"
            name="email"
            label="Email address"
            type="email"
            autocomplete="email"
            value={email}
            onInput={(e) => setEmail(e.detail.value)}
            placeholder="you@example.com"
            required
            leadingIcon={symbolMarkup('mail')}
          />

          <TextField
            className="w-full"
            variant="outlined"
            id="password"
            name="password"
            label="Password"
            type={showPassword ? 'text' : 'password'}
            autocomplete="current-password"
            value={password}
            onInput={(e) => setPassword(e.detail.value)}
            required
            leadingIcon={symbolMarkup('lock')}
            trailingIcon={symbolMarkup(showPassword ? 'visibility_off' : 'visibility')}
            trailingIconLabel={showPassword ? 'Hide password' : 'Show password'}
            onTrailing={() => setShowPassword(!showPassword)}
          />

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Button type="submit" variant="filled" loading={loading} disabled={loading}>
              {loading ? 'Signing in…' : 'Sign in'}
            </Button>
            <Button type="button" variant="outlined" onClick={handleSignUp} disabled={loading}>
              Create account
            </Button>
          </div>
        </form>

        <div className="my-6 flex items-center gap-3" aria-hidden="true">
          <Divider className="flex-1" />
          <span className="m3-type-label-medium-emphasized text-on-surface-variant">or</span>
          <Divider className="flex-1" />
        </div>

        <div className="flex flex-col items-center gap-3">
          <Button type="button" variant="outlined" icon={GOOGLE_ICON_MARKUP} onClick={handleGoogleLogin}>
            Continue with Google
          </Button>

          <Button type="button" variant="tonal" icon={symbolMarkup('mail', 20)} onClick={handleMagicLink} disabled={loading}>
            Send magic link
          </Button>
        </div>
      </Card>
    </main>
  )
}
