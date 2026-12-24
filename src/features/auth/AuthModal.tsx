import { useEffect, useRef, useState } from 'react'
import type { ConfirmationResult } from 'firebase/auth'
import { friendlyAuthError, normalizePhoneNumber, useAuth } from './authContext'

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1Z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23Z" />
      <path fill="#FBBC05" d="M5.84 14.09a7.12 7.12 0 0 1 0-4.18V7.07H2.18a11.01 11.01 0 0 0 0 9.86l3.66-2.84Z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53Z" />
    </svg>
  )
}

function GitHubIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 1.5C6.2 1.5 1.5 6.2 1.5 12c0 4.64 3.01 8.58 7.18 9.97.53.1.72-.23.72-.5 0-.25-.01-1.08-.01-1.96-2.92.63-3.54-1.24-3.54-1.24-.48-1.21-1.17-1.54-1.17-1.54-.95-.65.07-.64.07-.64 1.06.07 1.61 1.08 1.61 1.08.94 1.61 2.46 1.15 3.06.88.1-.68.37-1.15.67-1.41-2.33-.26-4.78-1.17-4.78-5.19 0-1.15.41-2.08 1.08-2.82-.11-.27-.47-1.34.1-2.78 0 0 .88-.28 2.89 1.08a10.1 10.1 0 0 1 5.26 0c2-1.36 2.89-1.08 2.89-1.08.57 1.44.21 2.51.1 2.78.67.74 1.08 1.67 1.08 2.82 0 4.03-2.46 4.92-4.8 5.18.38.33.72.97.72 1.96 0 1.42-.01 2.56-.01 2.91 0 .28.19.61.73.5A10.51 10.51 0 0 0 22.5 12c0-5.8-4.7-10.5-10.5-10.5Z" />
    </svg>
  )
}

function AppleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.53 4.08ZM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25Z" />
    </svg>
  )
}

function PhoneIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="6" y="2" width="12" height="20" rx="2" />
      <line x1="12" y1="18" x2="12.01" y2="18" />
    </svg>
  )
}

export default function AuthModal() {
  const { modalOpen } = useAuth()
  if (!modalOpen) return null
  return <AuthModalDialog />
}

function AuthModalDialog() {
  const {
    modalMode,
    isConfigured,
    closeAuth,
    setModalMode,
    signInWithEmail,
    signUpWithEmail,
    signInWithGoogle,
    signInWithGitHub,
    signInWithApple,
    sendPhoneCode,
    confirmPhoneCode,
    clearPhoneVerifier,
    continueAsGuest,
    sendPasswordReset,
  } = useAuth()

  const [view, setView] = useState<'main' | 'phone'>('main')
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [phone, setPhone] = useState('')
  const [smsCode, setSmsCode] = useState('')
  const [confirmation, setConfirmation] = useState<ConfirmationResult | null>(null)
  const [busy, setBusy] = useState<'email' | 'google' | 'github' | 'apple' | 'phone-send' | 'phone-verify' | 'reset' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const emailRef = useRef<HTMLInputElement>(null)
  const phoneRef = useRef<HTMLInputElement>(null)
  const codeRef = useRef<HTMLInputElement>(null)
  const recaptchaRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeAuth()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [closeAuth])

  useEffect(() => {
    const id = window.setTimeout(() => {
      if (view === 'main') emailRef.current?.focus()
      else if (confirmation) codeRef.current?.focus()
      else phoneRef.current?.focus()
    }, 0)
    return () => window.clearTimeout(id)
  }, [view, confirmation])

  const isSignUp = modalMode === 'signup'

  const switchMode = (next: 'signin' | 'signup') => {
    setModalMode(next)
    setError(null)
    setNotice(null)
  }

  const openPhoneView = () => {
    setView('phone')
    setConfirmation(null)
    setSmsCode('')
    setError(null)
    setNotice(null)
  }

  const backToMain = () => {
    clearPhoneVerifier()
    setView('main')
    setConfirmation(null)
    setSmsCode('')
    setError(null)
    setNotice(null)
  }

  const runSocial = async (kind: 'google' | 'github' | 'apple', fn: () => Promise<void>) => {
    setError(null)
    setNotice(null)
    setBusy(kind)
    try {
      await fn()
    } catch (err) {
      setError(friendlyAuthError(err))
    } finally {
      setBusy(null)
    }
  }

  const onSubmitEmail = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setNotice(null)
    setBusy('email')
    try {
      if (isSignUp) {
        await signUpWithEmail(email, password, displayName)
      } else {
        await signInWithEmail(email, password)
      }
      setPassword('')
    } catch (err) {
      setError(friendlyAuthError(err))
    } finally {
      setBusy(null)
    }
  }

  const onForgot = async () => {
    setError(null)
    setNotice(null)
    if (!email.trim()) {
      setError('Enter your email address first to reset your password.')
      emailRef.current?.focus()
      return
    }
    setBusy('reset')
    try {
      await sendPasswordReset(email)
      setNotice(`Password reset link sent to ${email.trim()}.`)
    } catch (err) {
      setError(friendlyAuthError(err))
    } finally {
      setBusy(null)
    }
  }

  const onSendPhone = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setNotice(null)
    if (!recaptchaRef.current) return
    setBusy('phone-send')
    try {
      const result = await sendPhoneCode(phone, recaptchaRef.current)
      setConfirmation(result)
      setSmsCode('')
      setNotice(`Verification code sent to ${normalizePhoneNumber(phone)}.`)
    } catch (err) {
      setError(friendlyAuthError(err))
    } finally {
      setBusy(null)
    }
  }

  const onVerifyPhone = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!confirmation) return
    setError(null)
    setBusy('phone-verify')
    try {
      await confirmPhoneCode(confirmation, smsCode)
    } catch (err) {
      setError(friendlyAuthError(err))
    } finally {
      setBusy(null)
    }
  }

  const title = view === 'phone'
    ? 'Sign in with phone'
    : (isSignUp ? 'Create your account' : 'Welcome back')

  return (
    <div className="auth-backdrop" onMouseDown={closeAuth}>
      <div
        className="auth-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="auth-head">
          <div>
            <div className="brand auth-brand">NFL<span>Hub</span></div>
            <h2 id="auth-modal-title">{title}</h2>
          </div>
          <button type="button" className="auth-close" onClick={closeAuth} aria-label="Close sign-in dialog">×</button>
        </div>

        {!isConfigured && (
          <div className="auth-alert warn" role="status">
            Firebase is not configured yet. Copy <code>.env.example</code> to <code>.env.local</code> and add your Firebase web config to enable sign-in.
          </div>
        )}

        {view === 'phone' ? (
          <div className="auth-phone-flow">
            <button type="button" className="auth-back" onClick={backToMain} disabled={busy !== null}>
              ‹ All sign-in options
            </button>

            {!confirmation ? (
              <form className="auth-form" onSubmit={onSendPhone}>
                <label className="auth-field">
                  <span>Phone number</span>
                  <input
                    ref={phoneRef}
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+1 555 123 4567"
                    autoComplete="tel"
                    required
                  />
                </label>
                <p className="auth-phone-hint">
                  US/Canada numbers default to +1. Include a country code (e.g. +44) for other regions.
                </p>

                {error && <div className="auth-alert err" role="alert">{error}</div>}

                <button type="submit" className="auth-submit" disabled={busy !== null}>
                  {busy === 'phone-send' ? 'Sending code…' : 'Send verification code'}
                </button>
              </form>
            ) : (
              <form className="auth-form" onSubmit={onVerifyPhone}>
                {notice && <div className="auth-alert ok" role="status">{notice}</div>}

                <label className="auth-field">
                  <span>6-digit SMS code</span>
                  <input
                    ref={codeRef}
                    className="auth-code-input"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    value={smsCode}
                    onChange={(e) => setSmsCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="123456"
                    minLength={6}
                    maxLength={6}
                    required
                  />
                </label>

                {error && <div className="auth-alert err" role="alert">{error}</div>}

                <button type="submit" className="auth-submit" disabled={busy !== null || smsCode.length < 6}>
                  {busy === 'phone-verify' ? 'Verifying…' : 'Verify & sign in'}
                </button>

                <button
                  type="button"
                  className="auth-link auth-center-link"
                  disabled={busy !== null}
                  onClick={() => {
                    clearPhoneVerifier()
                    setConfirmation(null)
                    setSmsCode('')
                    setError(null)
                    setNotice(null)
                  }}
                >
                  Use a different phone number
                </button>
              </form>
            )}
          </div>
        ) : (
          <>
            <div className="auth-switch" role="tablist" aria-label="Authentication mode">
              <button
                type="button"
                role="tab"
                aria-selected={!isSignUp}
                className={!isSignUp ? 'on' : ''}
                onClick={() => switchMode('signin')}
              >
                Sign in
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={isSignUp}
                className={isSignUp ? 'on' : ''}
                onClick={() => switchMode('signup')}
              >
                Create account
              </button>
            </div>

            <div className="auth-socials">
              <button
                type="button"
                className="auth-social"
                disabled={busy !== null}
                onClick={() => runSocial('google', signInWithGoogle)}
              >
                <GoogleIcon />
                <span>{busy === 'google' ? 'Connecting to Google…' : 'Continue with Google'}</span>
              </button>
              <button
                type="button"
                className="auth-social"
                disabled={busy !== null}
                onClick={() => runSocial('github', signInWithGitHub)}
              >
                <GitHubIcon />
                <span>{busy === 'github' ? 'Connecting to GitHub…' : 'Continue with GitHub'}</span>
              </button>
              <button
                type="button"
                className="auth-social"
                disabled={busy !== null}
                onClick={() => runSocial('apple', signInWithApple)}
              >
                <AppleIcon />
                <span>{busy === 'apple' ? 'Connecting to Apple…' : 'Continue with Apple'}</span>
              </button>
              <button
                type="button"
                className="auth-social"
                disabled={busy !== null}
                onClick={openPhoneView}
              >
                <PhoneIcon />
                <span>Continue with Phone</span>
              </button>
            </div>

            <div className="auth-divider"><span>or with email</span></div>

            <form className="auth-form" onSubmit={onSubmitEmail}>
              {isSignUp && (
                <label className="auth-field">
                  <span>Display name <small>(optional)</small></span>
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="e.g. Jordan"
                    autoComplete="name"
                    maxLength={40}
                  />
                </label>
              )}

              <label className="auth-field">
                <span>Email</span>
                <input
                  ref={emailRef}
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  required
                />
              </label>

              <label className="auth-field">
                <span className="auth-field-row">
                  <span>Password</span>
                  {!isSignUp && (
                    <button
                      type="button"
                      className="auth-link"
                      disabled={busy !== null}
                      onClick={onForgot}
                    >
                      {busy === 'reset' ? 'Sending…' : 'Forgot password?'}
                    </button>
                  )}
                </span>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={isSignUp ? 'At least 6 characters' : '••••••••'}
                  autoComplete={isSignUp ? 'new-password' : 'current-password'}
                  minLength={6}
                  required
                />
              </label>

              {error && <div className="auth-alert err" role="alert">{error}</div>}
              {notice && <div className="auth-alert ok" role="status">{notice}</div>}

              <button type="submit" className="auth-submit" disabled={busy !== null}>
                {busy === 'email'
                  ? (isSignUp ? 'Creating account…' : 'Signing in…')
                  : (isSignUp ? 'Create account' : 'Sign in')}
              </button>
            </form>
          </>
        )}

        <div ref={recaptchaRef} />

        <div className="auth-footer">
          <button type="button" className="auth-guest" onClick={continueAsGuest}>
            Continue as guest
          </button>
        </div>
      </div>
    </div>
  )
}
