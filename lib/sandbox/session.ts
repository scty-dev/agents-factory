import { Sandbox } from '@vercel/sandbox'
import { requestOidcToken, sandboxConfigured, sandboxCredentials } from './auth'

async function servePreview(sandbox: Sandbox, html: string) {
  await sandbox.writeFiles([
    { path: '/vercel/sandbox/index.html', content: Buffer.from(html) },
  ])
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

/** Boot or resume a named sandbox and return its public preview URL. */
export async function bootSandboxPreview(name: string, html: string): Promise<string> {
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
      await servePreview(created, html)
    },
    onResume: async (resumed) => {
      await servePreview(resumed, html)
    },
  })

  await waitForPort(sandbox)
  return sandbox.domain(3000)
}
