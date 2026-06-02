import { useState, useEffect, useRef } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMessages } from '../../hooks/useMessages'
import { sendMessage } from '../../firebase/messages'
import { getApplication } from '../../firebase/applications'
import { messageSchema } from '../../utils/validators'
import { Button } from '../../components/ui/Button'
import { useAuth } from '../../hooks/useAuth'
import { useApp } from '../../hooks/useApp'
import { formatRelativeDate } from '../../utils/formatters'

export function MessageThread() {
  const { applicationId } = useParams()
  const { user, role } = useAuth()
  const { addToast } = useApp()
  const { messages, loading } = useMessages(applicationId)
  const [application, setApplication] = useState(null)
  const bottomRef = useRef(null)

  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm({
    resolver: zodResolver(messageSchema),
  })

  useEffect(() => {
    getApplication(applicationId).then(setApplication)
  }, [applicationId])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function onSubmit({ body }) {
    try {
      await sendMessage(applicationId, user.uid, role, body)
      reset()
    } catch {
      addToast({ message: 'Failed to send message.', type: 'error' })
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 sm:px-6 py-8 flex flex-col h-[calc(100vh-5rem)]">
      <div className="flex items-center gap-3 mb-4">
        <Link to="/manager/inbox" className="text-sm text-blue-700 hover:text-blue-800">← Inbox</Link>
        {application && (
          <h1 className="text-lg font-semibold text-gray-900 truncate">
            {application.fullName}
          </h1>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-4 py-4">
        {loading ? (
          <div className="flex justify-center"><div className="h-6 w-6 animate-spin rounded-full border-4 border-blue-700 border-t-transparent" /></div>
        ) : messages.length === 0 ? (
          <p className="text-center text-sm text-gray-500">No messages yet. Start the conversation.</p>
        ) : (
          messages.map(msg => {
            const isMine = msg.senderId === user.uid
            return (
              <div key={msg.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm ${
                  isMine ? 'bg-blue-700 text-white rounded-tr-sm' : 'bg-gray-100 text-gray-900 rounded-tl-sm'
                }`}>
                  <p className="leading-relaxed">{msg.body}</p>
                  <p className={`text-xs mt-1 ${isMine ? 'text-blue-200' : 'text-gray-400'}`}>
                    {formatRelativeDate(msg.sentAt)}
                  </p>
                </div>
              </div>
            )
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Compose */}
      <form onSubmit={handleSubmit(onSubmit)} className="flex gap-2 border-t border-gray-200 pt-4">
        <input
          placeholder="Type a message…"
          className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          {...register('body')}
        />
        <Button type="submit" loading={isSubmitting}>Send</Button>
      </form>
    </div>
  )
}
