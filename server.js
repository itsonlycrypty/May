import express from 'express'
import cors from 'cors'
import 'dotenv/config'
import { startMay } from './bot.js'
import { requestPairingCode } from './pairManager.js'

const app = express()

app.use(cors())
app.use(express.json())
app.use(express.static('public'))

app.get('/', (req, res) => {
  res.redirect('/login.html')
})

app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    bot: 'May',
    createdBy: 'Crypty'
  })
})

app.post('/api/login', async (req, res) => {
  try {
    const { username, password } = req.body

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        error: 'Username and password required'
      })
    }

    if (
      username === process.env.ADMIN_USER &&
      password === process.env.ADMIN_PASS
    ) {
      return res.json({
        success: true,
        message: 'Login successful'
      })
    }

    return res.status(401).json({
      success: false,
      error: 'Invalid username or password'
    })

  } catch (err) {
    console.error('Login error:', err)
    return res.status(500).json({
      success: false,
      error: err.message
    })
  }
})

app.post('/api/request-code', async (req, res) => {
  try {
    let { phoneNumber } = req.body

    if (!phoneNumber) {
      return res.status(400).json({
        success: false,
        error: 'Phone number required'
      })
    }

    phoneNumber = String(phoneNumber).replace(/[^0-9]/g, '')

    if (phoneNumber.length < 10) {
      return res.status(400).json({
        success: false,
        error: 'Enter a valid phone number'
      })
    }

    console.log('Requesting pairing code for:', phoneNumber)

    const code = await requestPairingCode(phoneNumber)

    if (!code) {
      return res.status(500).json({
        success: false,
        error: 'WhatsApp did not return a pairing code'
      })
    }

    return res.json({
      success: true,
      phoneNumber,
      code
    })

  } catch (err) {
    console.error('Pairing error:', err)
    return res.status(400).json({
      success: false,
      error: err.message
    })
  }
})

const PORT = process.env.PORT || 8080
const HOST = '0.0.0.0'

const server = app.listen(PORT, HOST, () => {
  console.log(`May running on http://${HOST}:${PORT}`)
})

startMay('main')
  .then(() => {
    console.log('May bot started successfully')
  })
  .catch((err) => {
    console.error('May failed to start:', err)
  })

process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down')
  server.close(() => {
    process.exit(0)
  })
})

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down')
  server.close(() => {
    process.exit(0)
  })
})
