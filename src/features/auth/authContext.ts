import { createContext, useContext } from 'react'
import type { ConfirmationResult, User } from 'firebase/auth'

export type AuthModalMode = 'signin' | 'signup'

export interface AuthUser {
  uid: string
  email: string | null
  phoneNumber: string | null
  displayName: string | null
  photoURL: string | null
  isAnonymous: boolean
  providerIds: string[]
  createdAt: string | null
}

export interface AuthContextValue {
  user: AuthUser | null
  loading: boolean
  isConfigured: boolean
  modalOpen: boolean
  modalMode: AuthModalMode
  openAuth: (mode?: AuthModalMode) => void
  closeAuth: () => void
  setModalMode: (mode: AuthModalMode) => void
  signInWithEmail: (email: string, password: string) => Promise<void>
  signUpWithEmail: (email: string, password: string, displayName?: string) => Promise<void>
  signInWithGoogle: () => Promise<void>
  signInWithGitHub: () => Promise<void>
  signInWithFacebook: () => Promise<void>
  signInWithApple: () => Promise<void>
  sendPhoneCode: (phoneNumber: string, recaptchaContainer: HTMLElement) => Promise<ConfirmationResult>
  confirmPhoneCode: (confirmation: ConfirmationResult, code: string) => Promise<void>
  clearPhoneVerifier: () => void
  continueAsGuest: () => void
  sendPasswordReset: (email: string) => Promise<void>
  updateDisplayName: (displayName: string) => Promise<void>
  signOut: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}

export function toAuthUser(u: User): AuthUser {
  return {
    uid: u.uid,
    email: u.email,
    phoneNumber: u.phoneNumber,
    displayName: u.displayName,
    photoURL: u.photoURL,
    isAnonymous: u.isAnonymous,
    providerIds: u.providerData.map((p) => p.providerId),
    createdAt: u.metadata.creationTime ?? null,
  }
}

export function userDisplayLabel(user: AuthUser): string {
  if (user.displayName?.trim()) return user.displayName.trim()
  if (user.email) return user.email.split('@')[0]
  if (user.phoneNumber) return user.phoneNumber
  return 'SnapCast Fan'
}

export function userInitials(user: AuthUser): string {
  if (user.displayName?.trim() || user.email) {
    const label = user.displayName?.trim() || user.email!.split('@')[0]
    const parts = label.split(/[\s._-]+/).filter(Boolean)
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
    return label.slice(0, 2).toUpperCase()
  }
  if (user.phoneNumber) {
    const digits = user.phoneNumber.replace(/\D/g, '')
    if (digits.length >= 2) return digits.slice(-2)
  }
  return 'SC'
}

export function normalizePhoneNumber(raw: string): string {
  const trimmed = raw.trim()
  const digits = trimmed.replace(/\D/g, '')
  if (trimmed.startsWith('+')) return `+${digits}`
  if (digits.length === 10) return `+1${digits}`
  if (digits.length === 11 && digits.startsWith('1')) return `+${digits}`
  return trimmed.replace(/[\s\-().]/g, '')
}

export function friendlyAuthError(err: unknown): string {
  const code = typeof err === 'object' && err && 'code' in err ? String((err as { code: unknown }).code) : ''
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email or password.'
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.'
    case 'auth/account-exists-with-different-credential':
      return 'An account already exists with the same email using a different sign-in method. Sign in with that method instead.'
    case 'auth/weak-password':
      return 'Password must be at least 6 characters.'
    case 'auth/invalid-email':
      return 'Enter a valid email address.'
    case 'auth/invalid-phone-number':
      return 'Enter a valid phone number with country code (e.g. +1 555 123 4567).'
    case 'auth/missing-phone-number':
      return 'Enter your phone number.'
    case 'auth/invalid-verification-code':
      return 'Invalid verification code. Double-check the 6-digit SMS code and try again.'
    case 'auth/code-expired':
      return 'That verification code expired. Request a new code and try again.'
    case 'auth/captcha-check-failed':
      return 'reCAPTCHA verification failed. Please try again.'
    case 'auth/billing-not-enabled':
      return 'SMS sign-in requires the Firebase Blaze plan (or add a test phone number in Firebase Console → Authentication → Phone).'
    case 'auth/quota-exceeded':
      return 'SMS quota exceeded for this project. Try again later or use a test phone number.'
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Sign-in popup was closed before finishing.'
    case 'auth/popup-blocked':
      return 'Your browser blocked the sign-in popup. Please allow popups and try again.'
    case 'auth/operation-not-allowed':
      return 'This sign-in method is not enabled in your Firebase project yet.'
    case 'auth/unauthorized-domain':
      return 'This domain is not authorized in your Firebase Auth settings.'
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.'
    case 'auth/network-request-failed':
      return 'Network error. Check your connection and try again.'
    default:
      if (err instanceof Error && err.message) return err.message
      return 'Something went wrong. Please try again.'
  }
}
