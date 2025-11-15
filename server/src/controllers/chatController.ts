/**
 * Chat Controller
 * 
 * HTTP Controller für Chat-Endpoints
 * Nutzt Conversation Service für die eigentliche Logik
 */

import { getServices } from '../services/serviceFactory.js'
import { logger } from '../core/logger.js'
import { handleError } from '../core/errors.js'

export const chatController = {
  async handleMessage(message: string, context?: Record<string, any>) {
    try {
      const services = getServices()
      
      // Erstelle Conversation Context
      const conversationContext = {
        sessionId: context?.sessionId || `session-${Date.now()}`,
        messages: [],
        currentTask: undefined,
        metadata: context,
      }

      // Verarbeite Nachricht über Conversation Service
      const responseMessage = await services.conversationService.handleMessage(
        message,
        conversationContext
      )

      return responseMessage.content
    } catch (error: any) {
      logger.error('chat-controller', 'Fehler bei Message-Handling', error, { stack: error.stack })
      const elliError = handleError(error)
      return `Entschuldigung, es ist ein Fehler aufgetreten: ${elliError.message}`
    }
  },
}
