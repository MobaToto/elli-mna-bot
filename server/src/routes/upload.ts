/**
 * File Upload Routes
 * 
 * Handles logo and banner uploads
 */

import express from 'express'
import multer from 'multer'
import path from 'path'
import fs from 'fs'
import { logger } from '../core/logger.js'

const router = express.Router()

// Konfiguriere Multer für File-Uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    // Prüfe ob wir im server-Verzeichnis sind oder im Root
    const isInServerDir = process.cwd().endsWith('server')
    const uploadPath = isInServerDir
      ? path.join(process.cwd(), '..', 'public', 'assets')
      : path.join(process.cwd(), 'public', 'assets')
    
    // Erstelle Verzeichnis falls es nicht existiert
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true })
    }
    
    cb(null, uploadPath)
  },
  filename: (req, file, cb) => {
    // Behalte Original-Dateinamen, aber normalisiere
    const ext = path.extname(file.originalname)
    const name = file.fieldname === 'logo' ? 'logo' : 'banner'
    cb(null, `${name}${ext}`)
  },
})

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB max
  },
  fileFilter: (req, file, cb) => {
    // Erlaube nur Bilder
    const allowedMimes = ['image/jpeg', 'image/jpg', 'image/png', 'image/svg+xml', 'image/gif', 'image/webp']
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true)
    } else {
      cb(new Error('Nur Bilddateien sind erlaubt (JPEG, PNG, SVG, GIF, WebP)'))
    }
  },
})

/**
 * POST /api/upload/logo
 * Upload Logo
 */
router.post('/logo', upload.single('logo'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ 
        success: false, 
        error: 'Keine Datei hochgeladen' 
      })
    }

    logger.info('upload', 'Logo hochgeladen', {
      filename: req.file.filename,
      size: req.file.size,
      mimetype: req.file.mimetype,
    })

    res.json({
      success: true,
      message: 'Logo erfolgreich hochgeladen',
      filename: req.file.filename,
      path: `/assets/${req.file.filename}`,
    })
  } catch (error: any) {
    logger.error('upload', 'Fehler beim Logo-Upload', error)
    res.status(500).json({
      success: false,
      error: error.message || 'Fehler beim Hochladen des Logos',
    })
  }
})

/**
 * POST /api/upload/banner
 * Upload Banner
 */
router.post('/banner', upload.single('banner'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ 
        success: false, 
        error: 'Keine Datei hochgeladen' 
      })
    }

    logger.info('upload', 'Banner hochgeladen', {
      filename: req.file.filename,
      size: req.file.size,
      mimetype: req.file.mimetype,
    })

    res.json({
      success: true,
      message: 'Banner erfolgreich hochgeladen',
      filename: req.file.filename,
      path: `/assets/${req.file.filename}`,
    })
  } catch (error: any) {
    logger.error('upload', 'Fehler beim Banner-Upload', error)
    res.status(500).json({
      success: false,
      error: error.message || 'Fehler beim Hochladen des Banners',
    })
  }
})

/**
 * DELETE /api/upload/logo
 * Lösche Logo
 */
router.delete('/logo', async (req, res, next) => {
  try {
    const isInServerDir = process.cwd().endsWith('server')
    const assetsPath = isInServerDir
      ? path.join(process.cwd(), '..', 'public', 'assets')
      : path.join(process.cwd(), 'public', 'assets')
    const possibleFiles = ['logo.svg', 'logo.png', 'logo.jpg', 'logo.jpeg', 'logo.gif', 'logo.webp']
    
    let deleted = false
    for (const file of possibleFiles) {
      const filePath = path.join(assetsPath, file)
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath)
        deleted = true
        logger.info('upload', 'Logo gelöscht', { file })
      }
    }

    if (deleted) {
      res.json({ success: true, message: 'Logo gelöscht' })
    } else {
      res.status(404).json({ success: false, error: 'Logo nicht gefunden' })
    }
  } catch (error: any) {
    logger.error('upload', 'Fehler beim Löschen des Logos', error)
    res.status(500).json({ success: false, error: error.message })
  }
})

/**
 * DELETE /api/upload/banner
 * Lösche Banner
 */
router.delete('/banner', async (req, res, next) => {
  try {
    const isInServerDir = process.cwd().endsWith('server')
    const assetsPath = isInServerDir
      ? path.join(process.cwd(), '..', 'public', 'assets')
      : path.join(process.cwd(), 'public', 'assets')
    const possibleFiles = ['banner.svg', 'banner.png', 'banner.jpg', 'banner.jpeg', 'banner.gif', 'banner.webp']
    
    let deleted = false
    for (const file of possibleFiles) {
      const filePath = path.join(assetsPath, file)
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath)
        deleted = true
        logger.info('upload', 'Banner gelöscht', { file })
      }
    }

    if (deleted) {
      res.json({ success: true, message: 'Banner gelöscht' })
    } else {
      res.status(404).json({ success: false, error: 'Banner nicht gefunden' })
    }
  } catch (error: any) {
    logger.error('upload', 'Fehler beim Löschen des Banners', error)
    res.status(500).json({ success: false, error: error.message })
  }
})

export default router

