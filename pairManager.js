import { createPairingCode, verifyPairingCode } from './database.js'

export async function requestPairingCode(userId) {
  if (!userId) throw new Error('User ID required')
  return await createPairingCode(userId)
}

export async function confirmPairing(code) {
  const record = await verifyPairingCode(code)
  if (!record) throw new Error('Invalid or expired code')
  return record
}
