import {
  Button,
  Label,
  ListBox,
  ListBoxItem,
  Popover,
  Select as AriaSelect,
  SelectValue,
  type Key,
} from 'react-aria-components'

export interface Option {
  id: string
  label: string
}

/** A labelled single-choice select on React Aria; an empty id means "any". */
export function Select({
  label,
  options,
  value,
  onChange,
  anyLabel,
}: {
  label: string
  options: Option[]
  value: string | undefined
  onChange: (value: string | undefined) => void
  anyLabel: string
}) {
  const items = [{ id: '', label: anyLabel }, ...options]
  return (
    <AriaSelect
      selectedKey={value ?? ''}
      onSelectionChange={(key: Key | null) => onChange(key ? String(key) : undefined)}
      className="flex flex-col gap-1.5"
    >
      <Label className="text-sm font-medium">{label}</Label>
      <Button className="flex h-9 min-w-44 items-center justify-between gap-3 rounded-control border border-line bg-sheet px-3 text-left text-sm outline-none hover:border-line-strong focus-visible:border-route focus-visible:ring-3 focus-visible:ring-route-soft">
        <SelectValue className="truncate" />
        <span aria-hidden className="text-muted">
          ▾
        </span>
      </Button>
      <Popover className="min-w-(--trigger-width) rounded-control border border-line bg-sheet p-1 shadow-[0_8px_24px_-12px_rgb(18_23_25/0.25)] data-[entering]:animate-[fade-in_120ms_ease-out]">
        <ListBox items={items} className="max-h-72 overflow-auto outline-none">
          {(item) => (
            <ListBoxItem
              id={item.id}
              textValue={item.label}
              className="cursor-default rounded-[6px] px-2.5 py-1.5 text-sm outline-none data-[focused]:bg-ground data-[selected]:font-medium"
            >
              {item.label}
            </ListBoxItem>
          )}
        </ListBox>
      </Popover>
    </AriaSelect>
  )
}
