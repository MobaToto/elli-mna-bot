/**
 * Zentrale Logging-Funktionalität für Elli AI
 */

export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
}

interface LogEntry {
  timestamp: Date
  level: LogLevel
  module: string
  message: string
  data?: any
  error?: Error
}

class Logger {
  private logLevel: LogLevel = LogLevel.INFO

  setLogLevel(level: LogLevel): void {
    this.logLevel = level
  }

  private log(level: LogLevel, module: string, message: string, data?: any, error?: Error): void {
    if (level < this.logLevel) {
      return
    }

    const entry: LogEntry = {
      timestamp: new Date(),
      level,
      module,
      message,
      data,
      error,
    }

    const levelName = LogLevel[level]
    const timestamp = entry.timestamp.toISOString()
    const prefix = `[${timestamp}] [${levelName}] [${module}]`

    switch (level) {
      case LogLevel.DEBUG:
        console.debug(prefix, message, data || '')
        break
      case LogLevel.INFO:
        console.info(prefix, message, data || '')
        break
      case LogLevel.WARN:
        console.warn(prefix, message, data || '')
        break
      case LogLevel.ERROR:
        console.error(prefix, message, data || '', error || '')
        break
    }
  }

  debug(module: string, message: string, data?: any): void {
    this.log(LogLevel.DEBUG, module, message, data)
  }

  info(module: string, message: string, data?: any): void {
    this.log(LogLevel.INFO, module, message, data)
  }

  warn(module: string, message: string, data?: any): void {
    this.log(LogLevel.WARN, module, message, data)
  }

  error(module: string, message: string, error?: Error, data?: any): void {
    this.log(LogLevel.ERROR, module, message, data, error)
  }
}

export const logger = new Logger()

// Setze Log-Level basierend auf Umgebungsvariable
if (process.env.LOG_LEVEL) {
  const level = LogLevel[process.env.LOG_LEVEL.toUpperCase() as keyof typeof LogLevel]
  if (level !== undefined) {
    logger.setLogLevel(level)
  }
}

