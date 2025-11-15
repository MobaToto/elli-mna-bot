/**
 * Zentrale Error-Klassen für Elli AI
 */

// ============================================================================
// Base Error Classes
// ============================================================================

export class ElliError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode: number = 500,
    public details?: any
  ) {
    super(message)
    this.name = this.constructor.name
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor)
    }
  }
}

// ============================================================================
// Module-Specific Errors
// ============================================================================

export class ConversationError extends ElliError {
  constructor(message: string, details?: any) {
    super(message, 'CONVERSATION_ERROR', 400, details)
  }
}

export class AIError extends ElliError {
  constructor(message: string, details?: any) {
    super(message, 'AI_ERROR', 500, details)
  }
}

export class InvestorResearchError extends ElliError {
  constructor(message: string, details?: any) {
    super(message, 'INVESTOR_RESEARCH_ERROR', 500, details)
  }
}

export class CompanyResearchError extends ElliError {
  constructor(message: string, details?: any) {
    super(message, 'COMPANY_RESEARCH_ERROR', 500, details)
  }
}

export class CRMEnrichmentError extends ElliError {
  constructor(message: string, details?: any) {
    super(message, 'CRM_ENRICHMENT_ERROR', 500, details)
  }
}

export class PromptLearningError extends ElliError {
  constructor(message: string, details?: any) {
    super(message, 'PROMPT_LEARNING_ERROR', 500, details)
  }
}

export class Dynamics365Error extends ElliError {
  constructor(message: string, details?: any) {
    super(message, 'DYNAMICS365_ERROR', 500, details)
  }
}

export class WebCrawlerError extends ElliError {
  constructor(message: string, details?: any) {
    super(message, 'WEB_CRAWLER_ERROR', 500, details)
  }
}

export class OrbisError extends ElliError {
  constructor(message: string, details?: any) {
    super(message, 'ORBIS_ERROR', 500, details)
  }
}

export class ValidationError extends ElliError {
  constructor(message: string, public field?: string, details?: any) {
    super(message, 'VALIDATION_ERROR', 400, details)
  }
}

export class ConfigurationError extends ElliError {
  constructor(message: string, details?: any) {
    super(message, 'CONFIGURATION_ERROR', 500, details)
  }
}

// ============================================================================
// Error Factory
// ============================================================================

export function createError(
  module: string,
  message: string,
  details?: any
): ElliError {
  const errorMap: Record<string, new (message: string, details?: any) => ElliError> = {
    conversation: ConversationError,
    ai: AIError,
    'investor-research': InvestorResearchError,
    'company-research': CompanyResearchError,
    'crm-enrichment': CRMEnrichmentError,
    'prompt-learning': PromptLearningError,
    dynamics365: Dynamics365Error,
    'web-crawler': WebCrawlerError,
    orbis: OrbisError,
  }

  const ErrorClass = errorMap[module] || ElliError
  return new ErrorClass(message, details)
}

// ============================================================================
// Error Handler
// ============================================================================

export function handleError(error: unknown): ElliError {
  if (error instanceof ElliError) {
    return error
  }

  if (error instanceof Error) {
    return new ElliError(
      error.message,
      'UNKNOWN_ERROR',
      500,
      { originalError: error.name }
    )
  }

  return new ElliError(
    'Ein unbekannter Fehler ist aufgetreten',
    'UNKNOWN_ERROR',
    500
  )
}

