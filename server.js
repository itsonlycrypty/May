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

app.post('/request-code', async (req, res) => {
  try {
    const { userId, secret } = req.body

    if (secret !== process.env.PAIR_SECRET) {
      return res.status(401).json({ error: 'Unauthorized' })
    }

    const code = await requestPairingCode(userId)

    res.json({
      success: true,
      code,
      message: 'Send this 6-digit code to WhatsApp to pair May'
    })
  } catch (err) {
    res.status(400).json({ error: err.message })
  }
})

app.post('/unpair', async (req, res) => {
  try {
    const { userId, secret } = req.body

    if (secret !== process.env.PAIR_SECRET) {
      return res.status(401).json({ error: 'Unauthorized' })
    }

    await saveSession(userId, {
      paired: false,
      authorized: false,
      unpairAt: Date.now()
    })

    res.json({ success: true, message: 'Unpaired' })
  } catch (err) {
    res.status(400).json({ error: err.message })
  }
})

const PORT = process.env.PORT || 3000

app.listen(PORT, () => {
  console.log(`May running on port ${PORT}`)
  startMay('main')
})
