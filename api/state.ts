import type { VercelRequest, VercelResponse } from '@vercel/node'
import { handleState } from '../server/handlers/state'
import { getStateStore } from '../server/stateStore'

export default async function handler(
  req: VercelRequest,
  res: VercelResponse,
): Promise<void> {
  await handleState(req, res, getStateStore())
}
