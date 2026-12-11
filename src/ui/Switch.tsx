import { Switch as AriaSwitch, type SwitchProps } from 'react-aria-components'

/** On/off with a visible word, on React Aria's switch (role="switch" and keyboard support). */
export function Switch({ children, ...props }: SwitchProps & { children: string }) {
  return (
    <AriaSwitch
      {...props}
      className="group inline-flex cursor-default items-center gap-2.5 text-sm text-ink-2"
    >
      <span className="flex h-5 w-9 shrink-0 items-center rounded-full bg-line-strong p-0.5 transition-colors group-data-[focus-visible]:ring-2 group-data-[focus-visible]:ring-route group-data-[focus-visible]:ring-offset-2 group-data-[selected]:bg-ok">
        <span className="size-4 rounded-full bg-sheet shadow-sm transition-transform duration-200 ease-(--ease-out-quint) group-data-[selected]:translate-x-4" />
      </span>
      <span className="min-w-12">{children}</span>
    </AriaSwitch>
  )
}
