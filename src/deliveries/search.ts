import { z } from 'zod'
import { deliveryStatus } from '@/api/schemas'

export const deliveriesSearch = z.object({
  status: deliveryStatus.default('dead').catch('dead'),
  destination: z.string().max(64).optional().catch(undefined),
})
export type DeliveriesSearch = z.infer<typeof deliveriesSearch>
