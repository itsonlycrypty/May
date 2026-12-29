import makeWASocket, {
  DisconnectReason,
  useMultiFileAuthState
} from '@whiskeysockets/baileys'
import pino from 'pino'
import fs from 'fs'
import path from 'path'

const sessionsDir = './sessions'

if (!fs.existsSync(sessionsDir)) {
  fs.mkdirSync(sessionsDir, { recursive: true })
}

let sock = null
let isStarting = false

export async function startMay(sessionId = 'main') {
  if (isStarting) {
    console.log('May is already starting')
    return
  }

  if (sock) {
    console.log('May socket already exists')
    return
  }

  isStarting = true

  try {
    const authFolder = path.join(sessionsDir, sessionId)

    const { state, saveCreds } = await useMultiFileAuthState(authFolder)

    sock = makeWASocket({
      auth: state,
      logger: pino({ level: 'silent' }),
      printQRInTerminal: false,
      browser: ['May', 'Chrome', '1.0.0']
    })

    sock.ev.on('creds.update', saveCreds)

    sock.ev.on('connection.update', async (update) => {
      const { connection, lastDisconnect } = update

      if (connection === 'close') {
        const reason = lastDisconnect?.error?.output?.statusCode

        console.log('May disconnected. Reason:', reason)

        sock = null
        isStarting = false

        if (reason !== DisconnectReason.loggedOut) {
          setTimeout(() => {
            startMay(sessionId).catch(console.error)
          }, 5000)
        }
      }

      if (connection === 'open') {
        console.log('May connected to WhatsApp')
      }
    })

    sock.ev.on('messages.upsert', async ({ messages }) => {
      try {
        const msg = messages[0]

        if (!msg || msg.key.fromMe) return

        const remoteJid = msg.key.remoteJid
        const text = msg.message?.conversation ||
          msg.message?.extendedTextMessage?.text ||
          ''

        console.log('Received:', text, 'from', remoteJid)

        // Basic May response
        if (text.toLowerCase() === 'hi' || text.toLowerCase() === 'hello') {
          await sock.sendMessage(remoteJid, {
            text: 'Hello, I am May. Created by Crypty.'
          })
        }

      } catch (err) {
        console.error('Message handler error:', err)
      }
    })

    console.log('May started')

  } catch (err) {
    console.error('Failed to start May:', err)
    sock = null
  } finally {
    isStarting = false
  }
}

// This is what pairManager calls
export async function getPairingCode(phoneNumber) {
  try {
    if (!phoneNumber) {
      throw new Error('Phone number required')
    }

    // Start socket first if not running
    if (!sock) {
      await startMay('main')
    }

    if (!sock) {
      throw new Error('May socket is not ready')
    }

    console.log('Requesting real pairing code from WhatsApp for:', phoneNumber)

    // Baileys real request
    const code = await sock.requestPairingCode(phoneNumber)

    if (!code) {
      throw new Error('WhatsApp returned empty code')
    }

    return code

  } catch (err) {
    console.error('getPairingCode error:', err)
    throw err
  }
}

export function getSocket() {
  return sock
}
