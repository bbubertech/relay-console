import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from '@tanstack/react-table'
import { Link } from '@tanstack/react-router'
import { Fragment } from 'react'
import type { EventSummary } from '@/api/schemas'
import { clock, fullDate } from '@/app/format-time'

const column = createColumnHelper<EventSummary>()

const hourFormat = new Intl.DateTimeFormat('en-GB', {
  weekday: 'short',
  hour: '2-digit',
  minute: '2-digit',
})
const hourOf = (d: Date) => {
  const start = new Date(d)
  start.setMinutes(0, 0, 0)
  return hourFormat.format(start)
}

export function EventsTable({
  events,
  sourceName,
}: {
  events: EventSummary[]
  sourceName: (id: string) => string
}) {
  // Not memoised by a compiler here, so TanStack Table's mutable API is safe to use.
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data: events,
    getCoreRowModel: getCoreRowModel(),
    getRowId: (e) => e.id,
    columns: [
      column.accessor('receivedAt', {
        header: 'Received',
        cell: (c) => (
          <time
            dateTime={c.getValue().toISOString()}
            title={fullDate(c.getValue())}
            className="tabular"
          >
            {clock(c.getValue())}
          </time>
        ),
      }),
      column.accessor('type', {
        header: 'Type',
        cell: (c) => (
          <Link
            from="/events"
            to="/events"
            search={(s) => ({ ...s, event: c.row.original.id })}
            className="font-medium text-ink underline-offset-4 hover:text-route hover:underline"
          >
            {c.getValue()}
          </Link>
        ),
      }),
      column.accessor('sourceId', { header: 'Source', cell: (c) => sourceName(c.getValue()) }),
      column.accessor('externalId', {
        header: 'Sender id',
        cell: (c) => <span className="font-mono text-[13px] text-ink-2">{c.getValue()}</span>,
      }),
    ],
  })

  return (
    <table className="w-full text-left text-sm">
      <thead>
        {table.getHeaderGroups().map((g) => (
          <tr key={g.id} className="border-b border-line">
            {g.headers.map((h) => (
              <th key={h.id} scope="col" className="px-5 py-2.5 font-medium text-muted">
                {flexRender(h.column.columnDef.header, h.getContext())}
              </th>
            ))}
          </tr>
        ))}
      </thead>
      <tbody>
        {table.getRowModel().rows.map((row, i, rows) => {
          const hour = hourOf(row.original.receivedAt)
          const startsHour = i === 0 || hourOf(rows[i - 1]!.original.receivedAt) !== hour
          return (
            <Fragment key={row.id}>
              {/* An hour marker every time the hour changes makes a long log easy to scan. */}
              {startsHour && (
                <tr className="bg-ground/45">
                  <th
                    colSpan={4}
                    scope="rowgroup"
                    className="px-5 py-1.5 text-xs font-medium text-muted"
                  >
                    {hour}
                  </th>
                </tr>
              )}
              <tr className="border-b border-line/70 hover:bg-ground/40">
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id} className="px-5 py-2.5 whitespace-nowrap">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            </Fragment>
          )
        })}
      </tbody>
    </table>
  )
}
