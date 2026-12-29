import { getPairingCode } from './bot.js'

// Store active pairing requests
const activeRequests = new Map()

export async function requestPairingCode(phoneNumber) {
  try {
    if (!phoneNumber) {
      throw new Error('Phone number is required')
    }

    // Clean number
    const cleanNumber = String(phoneNumber).replace(/[^0-9]/g, '')

    if (cleanNumber.length < 10) {
      throw new Error('Invalid phone number')
    }

    console.log('PairManager: requesting code for', cleanNumber)

    // Prevent duplicate request
    if (activeRequests.has(cleanNumber)) {
      const existing = activeRequests.get(cleanNumber)

      if (Date.now() - existing.time < 60000) {
        throw new Error('Please wait before requesting another code')
      }
    }

    activeRequests.set(cleanNumber, {
      time: Date.now(),
      status: 'pending'
    })

    // Call Baileys from bot.js
    const code = await getPairingCode(cleanNumber)

    if (!code) {
      activeRequests.delete(cleanNumber)
      throw new Error('WhatsApp did not return a pairing code')
    }

    // Ensure it is 8 digits
    const finalCode = String(code).replace(/\s/g, '')

    if (finalCode.length !== 8) {
      console.warn('Returned code is not 8 digits:', finalCode)
    }

    activeRequests.set(cleanNumber, {
      time: Date.now(),
      status: 'success',
      code: finalCode
    })

    // Auto clear after 2 minutes
    setTimeout(() => {
      activeRequests.delete(cleanNumber)
    }, 120000)

    return finalCode

  } catch (error) {
    console.error('PairManager error:', error)
    throw error
  }
}

export function clearPairing(phoneNumber) {
  const cleanNumber = String(phoneNumber).replace(/[^0-9]/g, '')
  activeRequests.delete(cleanNumber)
}
