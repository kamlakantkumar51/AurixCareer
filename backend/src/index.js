import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'
import dotenv from 'dotenv'
import path from 'path'
import { fileURLToPath } from 'url'

import authRoutes from './routes/authRoutes.js'
import studentRoutes from './routes/studentRoutes.js'
import resumeRoutes from './routes/resumeRoutes.js'
import jobRoutes from './routes/jobRoutes.js'
import assessmentRoutes from './routes/assessmentRoutes.js'
import recruiterRoutes from './routes/recruiterRoutes.js'
import practiceRoutes from './routes/practiceRoutes.js'

dotenv.config()

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) {
  console.warn('WARNING: JWT_SECRET is not set in production environment.')
}

const app = express()

// Smart CORS configuration for local dev + Vercel production/preview deployments
const allowedOrigins = (process.env.FRONTEND_URL || '')
  .split(',')
  .map((origin) => origin.trim().replace(/\/$/, ''))
  .filter(Boolean)

const corsOptions = {
  origin: (origin, callback) => {
    // Allow non-browser requests (curl, health checks, server-to-server)
    if (!origin) return callback(null, true)
    // Open CORS when FRONTEND_URL is not configured yet
    if (allowedOrigins.length === 0) return callback(null, true)

    const cleanOrigin = origin.replace(/\/$/, '')
    const isExplicit = allowedOrigins.includes(cleanOrigin)
    const isLocal = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(cleanOrigin)
    const isVercelPreview = /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(cleanOrigin)

    if (isExplicit || isLocal || isVercelPreview) {
      return callback(null, true)
    }
    return callback(new Error(`CORS blocked for origin: ${origin}`))
  },
  credentials: true,
}

// Middleware
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))
app.use(cors(corsOptions))
app.use(
  helmet({
    crossOriginResourcePolicy: false,
    crossOriginEmbedderPolicy: false,
    frameguard: false,
    contentSecurityPolicy: false,
  })
) // Allow serving static images/files and iframes
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'))

// Serve static files from uploads folder
app.use('/uploads', express.static(path.join(__dirname, '../uploads')))

// Health check & root endpoints (used by Render)
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'aurixcareer-api',
    uptime: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  })
})

app.get('/', (req, res) => {
  res.json({ message: 'CareerAI API is running' })
})

// API Routes
app.use('/api/auth', authRoutes)
app.use('/api/students', studentRoutes)
app.use('/api/resumes', resumeRoutes)
app.use('/api/jobs', jobRoutes)
app.use('/api/assessment', assessmentRoutes)
app.use('/api/recruiter', recruiterRoutes)
app.use('/api/practice', practiceRoutes)

// Error Handling Middleware
app.use((err, req, res, next) => {
  const statusCode = err.status || err.statusCode || (res.statusCode === 200 ? 500 : res.statusCode)
  res.status(statusCode).json({
    success: false,
    message: err.message,
    stack: process.env.NODE_ENV === 'production' ? null : err.stack,
  })
})

const PORT = process.env.PORT || 5000

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server is successfully running on port ${PORT}`)
})
