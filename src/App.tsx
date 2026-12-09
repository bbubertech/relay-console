import { Button } from './ui/Button'
import { Sheet } from './ui/Sheet'
import { Signal } from './ui/Signal'

export function App() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-6 px-6">
      <p className="font-display text-sm font-semibold">Relay console</p>
      <h1 className="font-display text-4xl leading-[1.05] font-semibold tracking-tight">
        Connect a relay to see where your webhooks go.
      </h1>
      <Sheet>
        <div className="flex flex-wrap gap-5 pt-5">
          <Signal outcome="ok" />
          <Signal outcome="warn" />
          <Signal outcome="fail" />
          <Signal outcome="idle" />
        </div>
        <div className="mt-5 flex gap-2">
          <Button variant="primary">Connect</Button>
          <Button>Use demo data</Button>
        </div>
      </Sheet>
    </main>
  )
}
