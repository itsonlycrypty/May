import makeWASocket, {
  useMultiFileAuthState,
  DisconnectReason
} from 'baileys'
import { askMay } from './ai.js'
import { confirmPairing } from './pairManager.js'
import { getSession, saveSession } from './database.js'
import { handleFeature } from './features.js'

const activeSessions = new Map()

export async function startMay(userId) {
  if (activeSessions.has(userId)) return activeSessions.get(userId)

  const { state, saveCreds } = await useMultiFileAuthState(`./sessions/${userId}`)

  const sock = makeWASocket({
    auth: state,
    printQRInTerminal: false
  })

  activeSessions.set(userId, sock)

  sock.ev.on('connection.update', async (update) => {
    const { connection, lastDisconnect } = update

    if (connection === 'close') {
      const shouldReconnect =
        lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut

      if (shouldReconnect) {
        startMay(userId)
      } else {
        await saveSession(userId, {
          paired: false,
          authorized: false,
          disconnectedAt: Date.now()
        })

        activeSessions.delete(userId)
      }
    }

    if (connection === 'open') {
      console.log(`May connected for ${userId}`)

      await saveSession(userId, {
        paired: true,
        authorized: false,
        female: true,
        createdBy: 'Crypty',
        connectedAt: Date.now()
      })
    }
  })

  sock.ev.on('creds.update', saveCreds)

  sock.ev.on('messages.upsert', async ({ messages }) => {
    const msg = messages[0]
    if (!msg.message) return

    const text =
      msg.message.conversation ||
      msg.message.extendedTextMessage?.text ||
      ''

    const from = msg.key.remoteJid
    const prefix = process.env.PREFIX || '>'
    const trimmed = text.trim()

    if (/^\d{6}$/.test(trimmed)) {
      try {
        const record = await confirmPairing(trimmed)

        await saveSession(record.userId, {
          paired: true,
          authorized: false,
          female: true,
          createdBy: 'Crypty',
          pairedAt: Date.now()
        })

        await startMay(record.userId)

        await sock.sendMessage(from, {
          text: 'Paired successfully! I am May, created by Crypty. Chat with me using >'
        })
      } catch {
        await sock.sendMessage(from, {
          text: 'Invalid or expired pairing code.'
        })
      }

      return
    }

    if (trimmed.toLowerCase() === 'unpair') {
      await saveSession(from, {
        paired: false,
        authorized: false,
        unpairAt: Date.now()
      })

      await sock.sendMessage(from, {
        text: 'Unpaired. May’s access has been removed.'
      })

      return
    }

    if (!trimmed.startsWith(prefix)) return

    const clean = trimmed.replace(prefix, '').trim()

    if (!clean) {
      await sock.sendMessage(from, {
        text: 'Yes? Type: > May how are you?'
      })
      return
    }

    await sock.sendMessage(from, { text: 'May is thinking...' })

    const featureReply = await handleFeature(clean, from)

    if (featureReply) {
      await sock.sendMessage(from, { text: featureReply })
      return
    }

    const reply = await askMay(clean, from)

    await sock.sendMessage(from, { text: reply })
  })

  return sock
}
