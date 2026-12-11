import { useForm } from '@tanstack/react-form'
import { useState } from 'react'
import { z } from 'zod'
import { ApiError } from '@/api/client'
import { useSaveDestination } from '@/api/mutations'
import type { Destination, Source } from '@/api/schemas'
import { Button } from '@/ui/Button'
import { Field } from '@/ui/Field'
import { Select } from '@/ui/Select'
import { SecretNotice } from './SecretNotice'

const schema = z.object({
  sourceId: z.string().min(1, 'Choose where the events come from'),
  name: z.string().trim().min(1, 'Give the destination a name').max(200),
  url: z
    .string()
    .trim()
    .url('Enter a full URL')
    .refine((u) => u.startsWith('https://'), 'The relay only sends to https addresses'),
  eventTypes: z.string(),
})

const splitTypes = (raw: string) =>
  raw
    .split(/[\s,]+/)
    .map((t) => t.trim())
    .filter(Boolean)

/**
 * Create or edit a destination. Checks run in the browser first for quick answers,
 * then the relay's own validation messages land under the same fields.
 */
export function DestinationForm({
  sources,
  editing,
  onDone,
}: {
  sources: Source[]
  editing?: Destination
  onDone: (message: string) => void
}) {
  const save = useSaveDestination()
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({})
  const [created, setCreated] = useState<{ name: string; secret: string } | null>(null)

  const form = useForm({
    defaultValues: {
      sourceId: editing?.sourceId ?? sources[0]?.id ?? '',
      name: editing?.name ?? '',
      url: editing?.url ?? '',
      eventTypes: editing?.eventTypes.join(', ') ?? '',
    },
    validators: { onSubmit: schema },
    onSubmit: async ({ value }) => {
      setServerErrors({})
      try {
        const result = await save.mutateAsync({
          id: editing?.id,
          ...value,
          eventTypes: splitTypes(value.eventTypes),
        })
        if (!editing && 'secret' in result)
          setCreated({ name: result.name, secret: result.secret as string })
        else onDone(`${value.name} saved.`)
      } catch (err) {
        if (err instanceof ApiError && err.issues.length) setServerErrors(err.fieldErrors)
        else setServerErrors({ form: 'The relay could not save this destination. Try again.' })
      }
    },
  })

  if (created) {
    return (
      <div className="flex flex-col gap-5">
        <p>
          <span className="font-medium">{created.name}</span> is live. The relay signs everything it
          sends there with this secret, so the receiver can check each request.
        </p>
        <SecretNotice label="Signing secret." secret={created.secret} />
        <Button
          variant="primary"
          className="self-start"
          onClick={() => onDone(`${created.name} added.`)}
        >
          Done
        </Button>
      </div>
    )
  }

  const firstError = (errors: unknown[]) => {
    const e = errors[0] as { message?: string } | string | undefined
    return typeof e === 'string' ? e : e?.message
  }

  return (
    <form
      noValidate
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault()
        void form.handleSubmit()
      }}
    >
      {!editing && (
        <form.Field name="sourceId">
          {(field) => (
            <Select
              label="Source"
              anyLabel="Choose a source"
              value={field.state.value || undefined}
              onChange={(v) => field.handleChange(v ?? '')}
              options={sources.map((s) => ({ id: s.id, label: s.name }))}
            />
          )}
        </form.Field>
      )}
      <form.Field name="name">
        {(field) => (
          <Field
            label="Name"
            value={field.state.value}
            onChange={field.handleChange}
            onBlur={field.handleBlur}
            error={firstError(field.state.meta.errors) ?? serverErrors.name}
          />
        )}
      </form.Field>
      <form.Field name="url">
        {(field) => (
          <Field
            label="URL"
            type="url"
            placeholder="https://"
            value={field.state.value}
            onChange={field.handleChange}
            onBlur={field.handleBlur}
            error={firstError(field.state.meta.errors) ?? serverErrors.url}
          />
        )}
      </form.Field>
      <form.Field name="eventTypes">
        {(field) => (
          <Field
            label="Event types"
            description="Separate with commas. Leave empty to receive every event from the source."
            placeholder="invoice.paid, invoice.voided"
            value={field.state.value}
            onChange={field.handleChange}
            error={serverErrors.eventTypes}
          />
        )}
      </form.Field>
      {serverErrors.form && (
        <p role="alert" className="text-sm text-fail">
          {serverErrors.form}
        </p>
      )}
      <form.Subscribe selector={(s) => [s.isSubmitting, s.isDirty] as const}>
        {([submitting, dirty]) => (
          <Button
            type="submit"
            variant="primary"
            className="self-start"
            disabled={submitting || (!!editing && !dirty)}
          >
            {submitting ? 'Saving…' : editing ? 'Save changes' : 'Add destination'}
          </Button>
        )}
      </form.Subscribe>
    </form>
  )
}
