import { useState, useEffect } from 'react'
import { subscribeToManagerProperties, searchProperties } from '../firebase/properties'
import { useAuth } from './useAuth'

export function useManagerProperties() {
  const { user } = useAuth()
  const [properties, setProperties] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!user) return
    setLoading(true)
    const unsubscribe = subscribeToManagerProperties(user.uid, (data) => {
      setProperties(data)
      setLoading(false)
    })
    return unsubscribe
  }, [user])

  return { properties, loading, error }
}

export function usePropertySearch(filters) {
  const [properties, setProperties] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)

    searchProperties(filters)
      .then(data => { if (!cancelled) { setProperties(data); setLoading(false) } })
      .catch(err => { if (!cancelled) { setError(err.message); setLoading(false) } })

    return () => { cancelled = true }
  }, [filters.city, filters.minRent, filters.maxRent, filters.bedrooms])

  return { properties, loading, error }
}
