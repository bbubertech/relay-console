import { SERVICE_LABEL, type Service } from '@/overview/service'
import { cx } from './cx'

/**
 * Status in the style of a station board: good service is plain text, anything
 * that needs attention is a solid block you cannot miss.
 */
export function ServiceBadge({ service, className }: { service: Service; className?: string }) {
  const solid = service === 'disruption' || service === 'delays'
  return (
    <span
      className={cx(
        'inline-flex h-6 items-center rounded-[2px] px-2 text-[13px] font-semibold whitespace-nowrap',
        service === 'disruption' && 'bg-fail text-white',
        service === 'delays' && 'bg-warn text-white',
        service === 'good' && 'text-ok',
        (service === 'suspended' || service === 'quiet') && 'text-muted',
        !solid && 'px-0',
        className,
      )}
    >
      {SERVICE_LABEL[service]}
    </span>
  )
}
