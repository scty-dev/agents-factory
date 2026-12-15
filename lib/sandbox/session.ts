import { Sandbox } from '@vercel/sandbox'
import { requestOidcToken, sandboxConfigured, sandboxCredentials } from './auth'

const GENERATOR = `import json, urllib.request
brief = open("/vercel/sandbox/brief.txt", encoding="utf-8").read()
payload = {
  "model": "openai/gpt-4o-mini",
  "messages": [
    {
      "role": "system",
      "content": "You are Jarvis. Write one complete landing page as a single HTML document for the brief. Use a hero, a short offer, and one call to action. Return only HTML, starting with <!doctype html>.",
    },
    {"role": "user", "content": brief},
  ],
}
request = urllib.request.Request(
  "https://ai-gateway.vercel.sh/v1/chat/completions",
  data=json.dumps(payload).encode(),
  headers={"Content-Type": "application/json"},
)
with urllib.request.urlopen(request, timeout=90) as response:
  data = json.load(response)
html = data["choices"][0]["message"]["content"].strip()
fence = chr(96) * 3
if html.startswith(fence):
  html = html.split("\\n", 1)[1]
  end = html.rfind(fence)
  if end != -1:
    html = html[:end]
open("/vercel/sandbox/index.html", "w", encoding="utf-8").write(html.strip() + "\\n")
`

async function generateLanding(sandbox: Sandbox, brief: string) {
  await sandbox.writeFiles([
    { path: '/vercel/sandbox/brief.txt', content: Buffer.from(brief) },
    { path: '/vercel/sandbox/generate.py', content: Buffer.from(GENERATOR) },
  ])
  const generated = await sandbox.runCommand({
    cmd: 'python3',
    args: ['/vercel/sandbox/generate.py'],
    cwd: '/vercel/sandbox',
  })
  if (generated.exitCode !== 0) {
    const detail = (await generated.stderr()).trim() || (await generated.stdout()).trim()
    throw new Error(detail || 'Jarvis could not generate the landing page in the sandbox')
  }
  await sandbox.runCommand({
    cmd: 'python3',
    args: ['-m', 'http.server', '3000', '--bind', '0.0.0.0'],
    cwd: '/vercel/sandbox',
    detached: true,
  })
}

async function waitForPort(sandbox: Sandbox) {
  for (let attempt = 0; attempt < 20; attempt++) {
    const ping = await sandbox.runCommand('python3', [
      '-c',
      'import urllib.request; urllib.request.urlopen("http://127.0.0.1:3000", timeout=1)',
    ])
    if (ping.exitCode === 0) return
    await new Promise((resolve) => setTimeout(resolve, 500))
  }
  throw new Error('Preview server did not start in the sandbox')
}

/** Generate the landing page inside a sandbox and return its public preview URL. */
export async function bootSandboxPreview(name: string, brief: string): Promise<string> {
  if (!(await sandboxConfigured())) {
    throw new Error('Sandbox credentials are not configured')
  }

  const oidc = await requestOidcToken()
  if (oidc) process.env.VERCEL_OIDC_TOKEN = oidc

  const creds = sandboxCredentials()
  const sandbox = await Sandbox.getOrCreate({
    name,
    ports: [3000],
    timeout: 300_000,
    persistent: true,
    credentials: { aiGateway: true },
    ...(creds ?? {}),
    onCreate: async (created) => {
      await generateLanding(created, brief)
    },
    onResume: async (resumed) => {
      await generateLanding(resumed, brief)
    },
  })

  await waitForPort(sandbox)
  return sandbox.domain(3000)
}
