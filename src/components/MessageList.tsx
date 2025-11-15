import { Message } from '../App'
import { Loader2, User, Sparkles } from 'lucide-react'
import { format } from 'date-fns'

interface MessageListProps {
  messages: Message[]
}

export default function MessageList({ messages }: MessageListProps) {
  return (
    <div className="max-w-4xl mx-auto space-y-4">
      {messages.map((message) => (
        <div
          key={message.id}
          className={`flex gap-3 ${
            message.role === 'user' ? 'justify-end' : 'justify-start'
          }`}
        >
          {message.role === 'elli' && (
            <div className="w-8 h-8 bg-stark rounded-full flex items-center justify-center flex-shrink-0 shadow-md">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
          )}
          
          <div className={`flex flex-col ${message.role === 'user' ? 'items-end' : 'items-start'} max-w-[80%]`}>
            <div
              className={`chat-message ${
                message.role === 'user'
                  ? 'chat-message-user'
                  : 'chat-message-elli'
              }`}
            >
              {message.isLoading ? (
                <div className="flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span className="text-sm">Elli denkt nach...</span>
                </div>
              ) : (
                <div className="prose prose-sm max-w-none">
                  <p className="whitespace-pre-wrap m-0">{message.content}</p>
                </div>
              )}
            </div>
            <span className="text-xs text-gray-500 mt-1 px-2">
              {format(message.timestamp, 'HH:mm')}
            </span>
          </div>

          {message.role === 'user' && (
            <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center flex-shrink-0">
              <User className="w-4 h-4 text-gray-600" />
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

