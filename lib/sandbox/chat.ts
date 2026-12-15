export type GatewayMessage = { role: 'user' | 'assistant'; content: string }

export type ChatResult = {
  reply: string
  done: boolean
  brief?: string
}

export type ChatOptions = {
  presenterName?: string
  forceDone?: boolean
  mode?: 'build' | 'revision'
  appTitle?: string
}

/** Used when the AI Gateway is not configured or the call fails. */
export function localChat(messages: GatewayMessage[], opts?: ChatOptions): ChatResult {
  const presenter = opts?.presenterName || 'Emil'
  const last = [...messages].reverse().find((message) => message.role === 'user')?.content.trim() || ''

  if (opts?.mode === 'revision') {
    const change = last || `Update ${opts.appTitle || 'the application'}`
    return {
      reply: `${presenter}, understood — applying that change now.`,
      done: true,
      brief: change,
    }
  }

  if (opts?.forceDone || last.length > 12) {
    return {
      reply: 'Got it — I will get the team started.',
      done: true,
      brief: last || 'A small single-page web app.',
    }
  }

  return {
    reply: 'What should the team build?',
    done: false,
  }
}
