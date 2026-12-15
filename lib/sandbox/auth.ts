import { headers } from 'next/headers'

export function sandboxCredentials():
  | { token: string; teamId: string; projectId: string }
  | undefined {
  const token = process.env.VERCEL_TOKEN
  const teamId = process.env.VERCEL_TEAM_ID
  const projectId = process.env.VERCEL_PROJECT_ID
  if (token && teamId && projectId) return { token, teamId, projectId }
  return undefined
}

/** Runtime OIDC arrives on the request, not as VERCEL_OIDC_TOKEN. */
export async function requestOidcToken(): Promise<string> {
  if (process.env.VERCEL_OIDC_TOKEN) return process.env.VERCEL_OIDC_TOKEN
  try {
    const incoming = await headers()
    return incoming.get('x-vercel-oidc-token') || ''
  } catch {
    return ''
  }
}

/** True when this process can call the Sandbox API (Vercel OIDC or explicit token). */
export async function sandboxConfigured(): Promise<boolean> {
  return Boolean((await requestOidcToken()) || sandboxCredentials())
}

export async function gatewayToken(): Promise<string> {
  return process.env.AI_GATEWAY_API_KEY || (await requestOidcToken())
}
