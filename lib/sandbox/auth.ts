export function sandboxCredentials():
  | { token: string; teamId: string; projectId: string }
  | undefined {
  const token = process.env.VERCEL_TOKEN
  const teamId = process.env.VERCEL_TEAM_ID
  const projectId = process.env.VERCEL_PROJECT_ID
  if (token && teamId && projectId) return { token, teamId, projectId }
  return undefined
}

/** True when this process can call the Sandbox API (Vercel OIDC or explicit token). */
export function sandboxConfigured(): boolean {
  return Boolean(process.env.VERCEL_OIDC_TOKEN || sandboxCredentials())
}

export function gatewayToken(): string {
  return process.env.AI_GATEWAY_API_KEY || process.env.VERCEL_OIDC_TOKEN || ''
}
