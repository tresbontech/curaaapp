import { useState, useEffect } from 'react'
import { subscribeToMessages } from '../firebase/messages'

export function useMessages(applicationId) {
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!applicationId) return
    setLoading(true)
    const unsubscribe = subscribeToMessages(applicationId, (data) => {
      setMessages(data)
      setLoading(false)
    })
    return unsubscribe
  }, [applicationId])

  return { messages, loading, error }
}
