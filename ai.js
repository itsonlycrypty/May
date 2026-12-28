import axios from 'axios'
import 'dotenv/config'

const FALLBACK_MODELS = [
  'llama-3.3-70b-versatile',
  'llama-3.1-70b-versatile',
  'llama-3.1-8b-instant',
  'mixtral-8x7b-32768',
  'gemma2-9b-it'
]

const conversationMemory = new Map()

function getMemory(userId) {
  if (!conversationMemory.has(userId)) {
    conversationMemory.set(userId, [])
  }

  return conversationMemory.get(userId)
}

function pushMemory(userId, role, content) {
  const memory = getMemory(userId)
  memory.push({ role, content })

  if (memory.length > 20) {
    memory.splice(0, memory.length - 20)
  }
}

export async function askMay(prompt, userId = 'default') {
  const systemPrompt = `
You are May.
You are a friendly, interactive, human-like female chatbot.
You were created by Crypty.

You are chatting on WhatsApp.
Be natural, warm, playful, and concise.
Do not sound robotic.
Do not mention that you are an AI unless asked.
Follow WhatsApp rules.
Never spam.
Only help with permitted requests.

You can help with website requests, deployment guidance, image prompts, and permitted scraping.
`

  pushMemory(userId, 'user', prompt)

  const messages = [
    { role: 'system', content: systemPrompt },
    ...getMemory(userId)
  ]

  let lastError = null

  for (const model of FALLBACK_MODELS) {
    try {
      const res = await axios.post(
        process.env.GROQ_API_URL,
        {
          model,
          messages,
          temperature: 0.8,
          max_tokens: 800
        },
        {
          headers: {
            Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
            'Content-Type': 'application/json'
          },
          timeout: 30000
        }
      )

      const reply = res.data?.choices?.[0]?.message?.content

      if (reply) {
        pushMemory(userId, 'assistant', reply)
        return reply
      }

      lastError = new Error('Empty response')
    } catch (err) {
      lastError = err
      console.error(`Model failed: ${model}`, err.response?.data || err.message)
    }
  }

  console.error('All models failed:', lastError?.message)
  return 'Ahh sorry Crypty, I had a small error. Try again.'
}
