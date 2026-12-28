import express from 'express'
import cors from 'cors'
import 'dotenv/config'
import { startMay } from './bot.js'
import { requestPairingCode } from './pairManager.js'
import { saveSession } from './database.js'

const app = express()

app.use(cors())
app.use(express.json())
app.use(express.static('public'))

app.get('/', (req, res) => {
  res.sendFile('index.html', { root: 'public' })
})

app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    bot: 'May',
    createdBy: 'Crypty'
  })
})

app.post('/request-code', async (req, res) => {
  try {
    const { userId, secret } = req.body

    if (secret !== process.env.PAIR_SECRET) {
      return res.status(401).json({ error: 'Unauthorized' })
    }

    if (!userId) {
      return res.status(400).json({ error: 'userId required' })
    }

    const code = await requestPairingCode(userId)

    res.json({
      success: true,
      code,
      message: 'Send this 6-digit code to WhatsApp to pair May'
    })
  } catch (err) {
    console.error('Request code error:', err)
    res.status(400).json({ error: err.message })
  }
})

app.post('/unpair', async (req, res) => {
  try {
    const { userId, secret } = req.body

    if (secret !== process.env.PAIR_SECRET) {
      return res.status(401).json({ error: 'Unauthorized' })
    }

    if (!userId) {
      return res.status(400).json({ error: 'userId required' })
    }

    await saveSession(userId, {
      paired: false,
      authorized: false,
      unpairAt: Date.now()
    })

    res.json({
      success: true,
      message: 'Unpaired. May’s access has been removed.'
    })
  } catch (err) {
    console.error('Unpair error:', err)
    res.status(400).json({ error: err.message })
  }
})

const PORT = process.env.PORT || 8080
const HOST = '0.0.0.0'

app.listen(PORT, HOST, () => {
  console.log(`May running on http://${HOST}:${PORT}`)

  startMay('main').catch((err) => {
    console.error('May failed to start:', err)
  })
})
