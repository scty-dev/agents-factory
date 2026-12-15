import { listMissions } from '@/lib/sandbox/missions'

export async function GET() {
  return Response.json({ missions: listMissions() })
}
