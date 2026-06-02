import { createContext, useEffect, useReducer } from 'react'
import { onAuthStateChanged } from '../firebase/auth'
import { getUserProfile } from '../firebase/auth'

export const AuthContext = createContext(null)

const initialState = {
  user: null,
  profile: null,
  role: null,
  loading: true,
  error: null,
}

function authReducer(state, action) {
  switch (action.type) {
    case 'AUTH_LOADING':
      return { ...state, loading: true, error: null }
    case 'AUTH_SUCCESS':
      return { ...state, user: action.user, profile: action.profile, role: action.role, loading: false, error: null }
    case 'AUTH_ERROR':
      return { ...state, loading: false, error: action.error }
    case 'SIGN_OUT':
      return { ...initialState, loading: false }
    case 'PROFILE_UPDATED':
      // role is NOT updated from profile — it only comes from verified token claims
      return { ...state, profile: action.profile }
    default:
      return state
  }
}

export function AuthProvider({ children }) {
  const [state, dispatch] = useReducer(authReducer, initialState)

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(async (firebaseUser) => {
      if (firebaseUser) {
        try {
          const [profile, tokenResult] = await Promise.all([
            getUserProfile(firebaseUser.uid),
            // Force-refresh to pick up custom claims set by setUserRole Cloud Function
            firebaseUser.getIdTokenResult(true),
          ])
          // Role must come from the verified token claims, NOT from the user-writable
          // Firestore profile (a user could change their profile.role to escalate privileges)
          const role = tokenResult.claims.role ?? profile?.role ?? null
          dispatch({ type: 'AUTH_SUCCESS', user: firebaseUser, profile, role })
        } catch (err) {
          dispatch({ type: 'AUTH_ERROR', error: err.message })
        }
      } else {
        dispatch({ type: 'SIGN_OUT' })
      }
    })
    return unsubscribe
  }, [])

  function updateProfile(profile) {
    dispatch({ type: 'PROFILE_UPDATED', profile })
  }

  return (
    <AuthContext.Provider value={{ ...state, updateProfile }}>
      {children}
    </AuthContext.Provider>
  )
}
