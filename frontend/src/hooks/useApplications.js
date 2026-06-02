import { useState, useEffect } from 'react'
import {
  subscribeToRenterApplications,
  subscribeToManagerApplications,
} from '../firebase/applications'
import { useAuth } from './useAuth'

export function useRenterApplications() {
  const { user } = useAuth()
  const [applications, setApplications] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!user) return
    setLoading(true)
    const unsubscribe = subscribeToRenterApplications(user.uid, (data) => {
      setApplications(data)
      setLoading(false)
    })
    return unsubscribe
  }, [user])

  return { applications, loading, error }
}

export function useManagerApplications(statusFilter = 'all') {
  const { user } = useAuth()
  const [applications, setApplications] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!user) return
    setLoading(true)
    const unsubscribe = subscribeToManagerApplications(user.uid, statusFilter, (data) => {
      setApplications(data)
      setLoading(false)
    })
    return unsubscribe
  }, [user, statusFilter])

  return { applications, loading, error }
}
