import fs from 'fs'
import path from 'path'
import archiver from 'archiver'
import { createJob, updateJob } from './database.js'
import { askMay } from './ai.js'

const downloads = path.join(process.cwd(), 'public', 'downloads')

if (!fs.existsSync(downloads)) {
  fs.mkdirSync(downloads, { recursive: true })
}

function makeJobId() {
  return `job_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
}

export async function handleFeature(text, from) {
  const lower = text.toLowerCase()

  if (lower.startsWith('website ')) {
    const request = text.replace(/^website\s+/i, '').trim()

    if (!request) {
      return 'Tell me what website you want. Example: > website portfolio for Crypty'
    }

    const jobId = makeJobId()

    await createJob(jobId, {
      type: 'website',
      request,
      from
    })

    const plan = await askMay(
      `Create a simple website plan for: ${request}. Include sections, colors, and features.`,
      from
    )

    const siteFolder = path.join(process.cwd(), 'generated', jobId)
    fs.mkdirSync(siteFolder, { recursive: true })

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${request}</title>
<style>
body { margin:0; font-family: Arial; background:#0b0b0f; color:white; }
header { padding:40px; text-align:center; background:#7c3aed; }
main { padding:30px; }
</style>
</head>
<body>
<header>
<h1>${request}</h1>
<p>Built by May</p>
</header>
<main>
<p>${plan}</p>
</main>
</body>
</html>`

    fs.writeFileSync(path.join(siteFolder, 'index.html'), html)

    const zipName = `${jobId}.zip`
    const zipPath = path.join(downloads, zipName)

    const output = fs.createWriteStream(zipPath)
    const archive = archiver('zip', { zlib: { level: 9 } })

    output.on('close', async () => {
      await updateJob(jobId, {
        status: 'completed',
        file: `/downloads/${zipName}`
      })
    })

    archive.pipe(output)
    archive.directory(siteFolder, false)
    await archive.finalize()

    return `Website request received.

${plan}

Your ZIP: /downloads/${zipName}`
  }

  if (lower.startsWith('deploy ')) {
    const request = text.replace(/^deploy\s+/i, '').trim()

    return `Deployment request: ${request}

Send the project files to GitHub, connect your host, add the env variables, then run npm install and npm start.`
  }

  if (lower.startsWith('image ')) {
    const prompt = text.replace(/^image\s+/i, '').trim()

    return `Image request received: ${prompt}

Connect your image generation API, and May can generate or upscale it.`
  }

  if (lower.startsWith('scrape ')) {
    const target = text.replace(/^scrape\s+/i, '').trim()

    return `Scraping request: ${target}

Only use targets you own or have explicit permission to access.`
  }

  if (lower === 'help' || lower === '?') {
    return `Here’s what I can do:

> May chat
> website [request]
> deploy [project]
> image [description]
> scrape [allowed target]
> unpair

Created by Crypty.`
  }

  return null
}
