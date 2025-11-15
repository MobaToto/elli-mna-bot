import { useState } from 'react'
import ChatInterface from './components/ChatInterface'
import Header from './components/Header'
import MainPrompts, { mainPrompts } from './components/MainPrompts'
import SpecificQuestions from './components/SpecificQuestions'
import SettingsModal from './components/SettingsModal'
import { apiService } from './services/api'
import type { MainPrompt } from './components/MainPrompts'

export interface Message {
  id: string
  role: 'user' | 'elli'
  content: string
  timestamp: Date
  isLoading?: boolean
}

function App() {
  const [messages, setMessages] = useState<Message[]>([])
  const [selectedPromptId, setSelectedPromptId] = useState<string | null>(null)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)

  const addMessage = (message: Omit<Message, 'id' | 'timestamp'>) => {
    const newMessage: Message = {
      ...message,
      id: Date.now().toString(),
      timestamp: new Date(),
    }
    setMessages((prev) => [...prev, newMessage])
    return newMessage.id
  }

  const updateMessage = (id: string, updates: Partial<Message>) => {
    setMessages((prev) =>
      prev.map((msg) => (msg.id === id ? { ...msg, ...updates } : msg))
    )
  }

  const handleQuestionSelect = async (question: string) => {
    // Frage direkt an den Agent senden
    await handleSendMessage(question)
  }

  const handleSendMessage = async (content: string) => {
    addMessage({ role: 'user', content })
    
    // Elli's Antwort vom Backend abrufen
    const elliMessageId = addMessage({ 
      role: 'elli', 
      content: '', 
      isLoading: true 
    })
    
    try {
      const response = await apiService.sendMessage(content)
      
      if (response.success && response.data) {
        updateMessage(elliMessageId, {
          content: response.data,
          isLoading: false,
        })
      } else {
        updateMessage(elliMessageId, {
          content: response.error || 'Entschuldigung, es ist ein Fehler aufgetreten.',
          isLoading: false,
        })
      }
    } catch (error) {
      updateMessage(elliMessageId, {
        content: 'Entschuldigung, ich konnte keine Verbindung zum Server herstellen. Bitte stellen Sie sicher, dass der Backend-Server läuft.',
        isLoading: false,
      })
    }
  }

  return (
    <div className="flex flex-col h-screen overflow-hidden">
      {/* Durchgängige Kopfzeile */}
      <Header 
        onMenuClick={() => setIsSettingsOpen(true)} 
      />

      {/* Dreispaltiges Layout */}
      <div className="flex flex-1 overflow-hidden">
        {/* Linke Spalte: Haupt-Prompts */}
        <div className="w-80 flex-shrink-0">
          <MainPrompts
            selectedPromptId={selectedPromptId}
            onPromptSelect={setSelectedPromptId}
          />
        </div>

        {/* Mittlere Spalte: Spezifische Fragen */}
        <div className="w-96 flex-shrink-0">
          <SpecificQuestions
            selectedPrompt={
              selectedPromptId
                ? mainPrompts.find((p: MainPrompt) => p.id === selectedPromptId) || null
                : null
            }
            onQuestionSelect={handleQuestionSelect}
          />
        </div>

        {/* Rechte Spalte: Chat-Interface */}
        <div className="flex-1 min-w-0">
          <ChatInterface
            messages={messages}
            onSendMessage={handleSendMessage}
          />
        </div>
      </div>

      {/* Settings Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
      />
    </div>
  )
}

export default App

