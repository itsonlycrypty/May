import { JSONFilePreset } from 'lowdb/node'

const defaultData = {
  sessions: {},
  pairingCodes: {},
  users: {},
  jobs: {}
}

const db = await JSONFilePreset('db.json', defaultData)

export async function getSession(userId) {
  if (!db.data.sessions[userId]) {
    db.data.sessions[userId] = {
      paired: false,
      authorized: false,
      female: true,
      createdBy: 'Crypty',
      createdAt: Date.now()
    }
  }

  return db.data.sessions[userId]
}

export async function saveSession(userId, data) {
  db.data.sessions[userId] = {
    ...db.data.sessions[userId],
    ...data
  }

  await db.write()
}

export async function createPairingCode(userId) {
  const code = Math.floor(100000 + Math.random() * 900000).toString()

  db.data.pairingCodes[code] = {
    userId,
    used: false,
    expires: Date.now() + 10 * 60 * 1000
  }

  await db.write()
  return code
}

export async function verifyPairingCode(code) {
  const record = db.data.pairingCodes[code]

  if (!record) return null
  if (record.used) return null
  if (record.expires < Date.now()) return null

  record.used = true
  await db.write()

  return record
}

export async function createJob(jobId, data) {
  db.data.jobs[jobId] = {
    ...data,
    status: 'pending',
    createdAt: Date.now()
  }

  await db.write()
}

export async function updateJob(jobId, data) {
  if (!db.data.jobs[jobId]) return

  db.data.jobs[jobId] = {
    ...db.data.jobs[jobId],
    ...data
  }

  await db.write()
}

export async function getJob(jobId) {
  return db.data.jobs[jobId] || null
}
