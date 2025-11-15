import { useState, useRef, useEffect } from 'react'
import { Send, Loader2 } from 'lucide-react'
import MessageList from './MessageList'
import PromptSuggestions from './PromptSuggestions'
import { Message } from '../App'

interface ChatInterfaceProps {
  messages: Message[]
  onSendMessage: (content: string) => void
}

export default function ChatInterface({ messages, onSendMessage }: ChatInterfaceProps) {
  const [input, setInput] = useState('')
  const [showSuggestions, setShowSuggestions] = useState(messages.length === 0)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  useEffect(() => {
    setShowSuggestions(messages.length === 0)
  }, [messages.length])

  const handleSend = () => {
    if (input.trim() && !messages.some(m => m.isLoading)) {
      onSendMessage(input.trim())
      setInput('')
      setShowSuggestions(false)
      inputRef.current?.focus()
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const handleSuggestionClick = (prompt: string) => {
    setInput(prompt)
    inputRef.current?.focus()
  }

  return (
    <div className="flex flex-col h-full bg-white">
      <div className="flex-1 overflow-y-auto px-6 py-6">
        {messages.length === 0 ? (
          <div className="max-w-3xl mx-auto">
            <div className="text-center mb-8">
              <div className="w-20 h-20 bg-stark rounded-3xl flex items-center justify-center mx-auto mb-4 shadow-xl">
                <span className="text-4xl font-bold text-white">E</span>
              </div>
              <h2 className="text-3xl font-bold text-partners mb-2">
                Willkommen bei Elli
              </h2>
              <p className="text-partners-600">
                Ihr intelligenter Assistent für M&A Datenrecherche
              </p>
            </div>
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-6 text-center">
              <p className="text-sm text-blue-800">
                💡 <strong>Tipp:</strong> Wählen Sie einen Haupt-Prompt aus der linken Spalte und dann eine spezifische Frage aus der mittleren Spalte, um zu beginnen.
              </p>
            </div>
          </div>
        ) : (
          <MessageList messages={messages} />
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="border-t border-gray-200 bg-white/80 backdrop-blur-lg p-4">
        <div className="max-w-3xl mx-auto">
          <div className="flex items-end gap-3">
            <div className="flex-1 relative">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Fragen Sie Elli..."
                className="w-full px-4 py-3 pr-12 border border-gray-300 rounded-2xl focus:outline-none focus:ring-2 focus:ring-stark focus:border-transparent resize-none max-h-64 bg-white text-partners placeholder-gray-400"
                rows={3}
                style={{
                  minHeight: '96px',
                  maxHeight: '256px',
                }}
                onInput={(e) => {
                  const target = e.target as HTMLTextAreaElement
                  target.style.height = 'auto'
                  target.style.height = `${Math.min(target.scrollHeight, 256)}px`
                }}
              />
            </div>
            <button
              onClick={handleSend}
              disabled={!input.trim() || messages.some(m => m.isLoading)}
              className="p-3 bg-stark text-white rounded-2xl hover:bg-stark-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-105 active:scale-95"
              aria-label="Nachricht senden"
            >
              {messages.some(m => m.isLoading) ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Send className="w-5 h-5" />
              )}
            </button>
          </div>
          <p className="text-xs text-gray-500 mt-2 text-center">
            Elli kann Fehler machen. Bitte überprüfen Sie wichtige Informationen.
          </p>
        </div>
      </div>
    </div>
  )
}

