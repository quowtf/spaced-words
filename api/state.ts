import type { VercelRequest, VercelResponse } from '@vercel/node'
import { handleState } from '../server/handlers/state.js'
import { getStateStore } from '../server/stateStore.js'

export default async function handler(
  req: VercelRequest,
  res: VercelResponse,
): Promise<void> {
  await handleState(req, res, getStateStore())
}
