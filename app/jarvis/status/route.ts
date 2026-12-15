import { gatewayToken, sandboxConfigured } from '@/lib/sandbox/auth'

export async function GET() {
  const gateway = Boolean(await gatewayToken())
  return Response.json({
    live: true,
    modelConfigured: true,
    dockerAvailable: await sandboxConfigured(),
    voiceConfigured: true,
    model: gateway ? 'ai-gateway' : 'local',
  })
}
