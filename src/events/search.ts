import { z } from 'zod'

/** The events page keeps its filters in the URL, so a view can be shared or bookmarked. */
export const eventsSearch = z.object({
  source: z.string().max(64).optional().catch(undefined),
  type: z.string().max(200).optional().catch(undefined),
  event: z.string().max(64).optional().catch(undefined),
})
export type EventsSearch = z.infer<typeof eventsSearch>
