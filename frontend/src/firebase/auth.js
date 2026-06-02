import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut as firebaseSignOut,
  onAuthStateChanged as firebaseOnAuthStateChanged,
  updateProfile,
} from 'firebase/auth'
import { doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore'
import { auth, db } from './config'

const googleProvider = new GoogleAuthProvider()

export async function signUp(email, password, fullName, role) {
  const credential = await createUserWithEmailAndPassword(auth, email, password)
  await updateProfile(credential.user, { displayName: fullName })
  await setDoc(doc(db, 'users', credential.user.uid), {
    uid: credential.user.uid,
    email,
    fullName,
    role,
    profilePictureUrl: '',
    phone: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  return credential.user
}

export async function signIn(email, password) {
  const credential = await signInWithEmailAndPassword(auth, email, password)
  return credential.user
}

export async function signInWithGoogle(role) {
  const credential = await signInWithPopup(auth, googleProvider)
  const userDoc = await getDoc(doc(db, 'users', credential.user.uid))
  if (!userDoc.exists()) {
    await setDoc(doc(db, 'users', credential.user.uid), {
      uid: credential.user.uid,
      email: credential.user.email,
      fullName: credential.user.displayName || '',
      role,
      profilePictureUrl: credential.user.photoURL || '',
      phone: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  }
  return credential.user
}

export async function signOut() {
  await firebaseSignOut(auth)
}

export function onAuthStateChanged(callback) {
  return firebaseOnAuthStateChanged(auth, callback)
}

export async function getUserProfile(uid) {
  const snap = await getDoc(doc(db, 'users', uid))
  return snap.exists() ? { id: snap.id, ...snap.data() } : null
}

export async function updateUserProfile(uid, data) {
  await setDoc(doc(db, 'users', uid), { ...data, updatedAt: serverTimestamp() }, { merge: true })
}

// Role is read from the Firestore user doc; custom claims are set by admin Cloud Function
export function getRoleFromClaims(user) {
  return user?.reloadUserInfo?.customAttributes
    ? JSON.parse(user.reloadUserInfo.customAttributes).role
    : null
}
