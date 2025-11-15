import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import chatRoutes from './routes/chat.js'
import investorsRoutes from './routes/investors.js'
import companiesRoutes from './routes/companies.js'
import crmRoutes from './routes/crm.js'
import dynamicsRoutes from './routes/dynamics.js'
import secretsRoutes from './routes/secrets.js'
import testRoutes from './routes/test.js'
import settingsRoutes from './routes/settings.js'
import uploadRoutes from './routes/upload.js'
import { loadConfig } from './config/secrets.js'

dotenv.config()

// Lade Secrets beim Start
loadConfig().then(() => {
  console.log('✅ Konfiguration geladen')
}).catch((error) => {
  console.error('⚠️  Fehler beim Laden der Konfiguration:', error)
})

const app = express()
const PORT = process.env.PORT || 3001

// Middleware
app.use(cors())
app.use(express.json())

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'Elli AI Backend' })
})

// Routes
app.use('/api/chat', chatRoutes)
app.use('/api/investors', investorsRoutes)
app.use('/api/companies', companiesRoutes)
app.use('/api/crm', crmRoutes)
app.use('/api/dynamics', dynamicsRoutes)
app.use('/api/secrets', secretsRoutes)
app.use('/api/test', testRoutes)
app.use('/api/settings', settingsRoutes)
app.use('/api/upload', uploadRoutes)

// Error handling
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Error:', err)
  res.status(err.status || 500).json({
    error: err.message || 'Internal Server Error',
  })
})

app.listen(PORT, () => {
  console.log(`🚀 Elli AI Backend läuft auf Port ${PORT}`)
  console.log(`📡 Health Check: http://localhost:${PORT}/health`)
})

