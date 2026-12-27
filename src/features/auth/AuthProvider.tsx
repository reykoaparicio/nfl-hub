import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  FacebookAuthProvider,
  GithubAuthProvider,
  GoogleAuthProvider,
  OAuthProvider,
  RecaptchaVerifier,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPhoneNumber,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
  type ConfirmationResult,
} from 'firebase/auth'
import { auth, isFirebaseConfigured } from '../../lib/firebase'
import { claimSessionAchievements } from '../../lib/achievements'
import { syncUserFromCloud } from '../../lib/cloudSync'
import { AuthContext, normalizePhoneNumber, toAuthUser, type AuthModalMode, type AuthUser } from './authContext'

function requireAuth() {
  if (!auth) {
    throw new Error('Firebase is not configured yet. Add your VITE_FIREBASE_* keys to .env.local.')
  }
  return auth
}

export default function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [loading, setLoading] = useState<boolean>(Boolean(auth))
  const [modalOpen, setModalOpen] = useState(false)
  const [modalMode, setModalMode] = useState<AuthModalMode>('signin')
  const verifierRef = useRef<RecaptchaVerifier | null>(null)

  const clearPhoneVerifier = useCallback(() => {
    if (verifierRef.current) {
      try {
        verifierRef.current.clear()
      } catch {
        // ignore cleanup errors if container already unmounted
      }
      verifierRef.current = null
    }
  }, [])

  useEffect(() => {
    if (!auth) return
    return onAuthStateChanged(auth, (fbUser) => {
      if (fbUser) {
        claimSessionAchievements(fbUser.uid)
        void syncUserFromCloud(fbUser.uid)
      }
      setUser(fbUser ? toAuthUser(fbUser) : null)
      setLoading(false)
    })
  }, [])

  useEffect(() => clearPhoneVerifier, [clearPhoneVerifier])

  const openAuth = useCallback((mode: AuthModalMode = 'signin') => {
    setModalMode(mode)
    setModalOpen(true)
  }, [])

  const closeAuth = useCallback(() => {
    clearPhoneVerifier()
    setModalOpen(false)
  }, [clearPhoneVerifier])

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    const a = requireAuth()
    const cred = await signInWithEmailAndPassword(a, email.trim(), password)
    setUser(toAuthUser(cred.user))
    setModalOpen(false)
  }, [])

  const signUpWithEmail = useCallback(async (email: string, password: string, displayName?: string) => {
    const a = requireAuth()
    const cred = await createUserWithEmailAndPassword(a, email.trim(), password)
    const trimmed = displayName?.trim()
    if (trimmed) {
      await updateProfile(cred.user, { displayName: trimmed })
    }
    setUser(toAuthUser(cred.user))
    setModalOpen(false)
  }, [])

  const signInWithGoogle = useCallback(async () => {
    const a = requireAuth()
    const provider = new GoogleAuthProvider()
    provider.setCustomParameters({ prompt: 'select_account' })
    const cred = await signInWithPopup(a, provider)
    setUser(toAuthUser(cred.user))
    setModalOpen(false)
  }, [])

  const signInWithGitHub = useCallback(async () => {
    const a = requireAuth()
    const provider = new GithubAuthProvider()
    const cred = await signInWithPopup(a, provider)
    setUser(toAuthUser(cred.user))
    setModalOpen(false)
  }, [])

  const signInWithFacebook = useCallback(async () => {
    const a = requireAuth()
    const provider = new FacebookAuthProvider()
    const cred = await signInWithPopup(a, provider)
    setUser(toAuthUser(cred.user))
    setModalOpen(false)
  }, [])

  const signInWithApple = useCallback(async () => {
    const a = requireAuth()
    const provider = new OAuthProvider('apple.com')
    provider.addScope('email')
    provider.addScope('name')
    const cred = await signInWithPopup(a, provider)
    setUser(toAuthUser(cred.user))
    setModalOpen(false)
  }, [])

  const sendPhoneCode = useCallback(
    async (phoneNumber: string, recaptchaContainer: HTMLElement): Promise<ConfirmationResult> => {
      const a = requireAuth()
      clearPhoneVerifier()
      recaptchaContainer.replaceChildren()
      const verifier = new RecaptchaVerifier(a, recaptchaContainer, { size: 'invisible' })
      verifierRef.current = verifier
      try {
        const normalized = normalizePhoneNumber(phoneNumber)
        return await signInWithPhoneNumber(a, normalized, verifier)
      } catch (err) {
        clearPhoneVerifier()
        throw err
      }
    },
    [clearPhoneVerifier],
  )

  const confirmPhoneCode = useCallback(
    async (confirmation: ConfirmationResult, code: string) => {
      const cred = await confirmation.confirm(code.trim())
      setUser(toAuthUser(cred.user))
      clearPhoneVerifier()
      setModalOpen(false)
    },
    [clearPhoneVerifier],
  )

  const continueAsGuest = useCallback(() => {
    clearPhoneVerifier()
    setModalOpen(false)
  }, [clearPhoneVerifier])

  const sendPasswordReset = useCallback(async (email: string) => {
    const a = requireAuth()
    await sendPasswordResetEmail(a, email.trim())
  }, [])

  const updateDisplayName = useCallback(async (displayName: string) => {
    const a = requireAuth()
    if (!a.currentUser) throw new Error('You must be signed in to update your profile.')
    await updateProfile(a.currentUser, { displayName: displayName.trim() })
    setUser(toAuthUser(a.currentUser))
  }, [])

  const signOut = useCallback(async () => {
    if (!auth) return
    await firebaseSignOut(auth)
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({
      user,
      loading,
      isConfigured: isFirebaseConfigured,
      modalOpen,
      modalMode,
      openAuth,
      closeAuth,
      setModalMode,
      signInWithEmail,
      signUpWithEmail,
      signInWithGoogle,
      signInWithGitHub,
      signInWithFacebook,
      signInWithApple,
      sendPhoneCode,
      confirmPhoneCode,
      clearPhoneVerifier,
      continueAsGuest,
      sendPasswordReset,
      updateDisplayName,
      signOut,
    }),
    [
      user,
      loading,
      modalOpen,
      modalMode,
      openAuth,
      closeAuth,
      signInWithEmail,
      signUpWithEmail,
      signInWithGoogle,
      signInWithGitHub,
      signInWithFacebook,
      signInWithApple,
      sendPhoneCode,
      confirmPhoneCode,
      clearPhoneVerifier,
      continueAsGuest,
      sendPasswordReset,
      updateDisplayName,
      signOut,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
