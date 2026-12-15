import { gatewayToken } from '@/lib/sandbox/auth'
import { localChat, type ChatOptions, type GatewayMessage } from '@/lib/sandbox/chat'

type ChatBody = ChatOptions & {
  messages?: GatewayMessage[]
}

async function gatewayChat(messages: GatewayMessage[], opts: ChatOptions) {
  const token = await gatewayToken()
  if (!token) return null

  const res = await fetch('https://ai-gateway.vercel.sh/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'openai/gpt-4o-mini',
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content:
            'You are Jarvis, a concise mission host. Reply with JSON {"reply":string,"done":boolean,"brief"?:string}. Set done true and brief to the build request when you have enough to start. Presenter: ' +
            (opts.presenterName || 'Emil') +
            '. Mode: ' +
            (opts.mode || 'build') +
            '.',
        },
        ...messages,
      ],
    }),
    signal: AbortSignal.timeout(12_000),
  })
  if (!res.ok) return null
  const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> }
  const content = data.choices?.[0]?.message?.content
  if (!content) return null
  const parsed = JSON.parse(content) as { reply?: string; done?: boolean; brief?: string }
  if (!parsed.reply) return null
  return { reply: parsed.reply, done: Boolean(parsed.done), brief: parsed.brief }
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as ChatBody | null
  const messages = Array.isArray(body?.messages) ? body.messages : []
  const opts: ChatOptions = {
    presenterName: body?.presenterName,
    forceDone: body?.forceDone,
    mode: body?.mode,
    appTitle: body?.appTitle,
  }

  try {
    const remote = await gatewayChat(messages, opts)
    if (remote) return Response.json(remote)
  } catch {
    // Fall through to the local reply so localhost still completes a turn.
  }

  return Response.json(localChat(messages, opts))
}
