import { useState, type FormEvent } from 'react'
import { ApiError } from '@/api/client'
import { useCreateSource } from '@/api/mutations'
import { Button } from '@/ui/Button'
import { Field } from '@/ui/Field'
import { SecretNotice } from './SecretNotice'

const slugify = (name: string) =>
  name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64)

export function SourceForm({ onDone }: { onDone: (message: string) => void }) {
  const create = useCreateSource()
  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [slugTouched, setSlugTouched] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [created, setCreated] = useState<{ name: string; slug: string; secret: string } | null>(
    null,
  )

  async function submit(e: FormEvent) {
    e.preventDefault()
    try {
      const source = await create.mutateAsync({ name: name.trim(), slug })
      setCreated(source)
    } catch (err) {
      if (err instanceof ApiError && err.code === 'slug_taken')
        setErrors({ slug: 'Another source already uses this.' })
      else if (err instanceof ApiError && err.issues.length) setErrors(err.fieldErrors)
      else setErrors({ form: 'The relay could not create this source.' })
    }
  }

  if (created) {
    return (
      <div className="flex flex-col gap-5">
        <p>
          Point <span className="font-medium">{created.name}</span> at{' '}
          <code className="font-mono text-[13px]">/ingest/{created.slug}</code> and sign each
          webhook with this secret.
        </p>
        <SecretNotice label="Webhook secret." secret={created.secret} />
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

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      <Field
        label="Name"
        value={name}
        onChange={(v) => {
          setName(v)
          if (!slugTouched) setSlug(slugify(v))
        }}
        error={errors.name}
      />
      <Field
        label="Slug"
        description={
          slug ? `Webhooks go to /ingest/${slug}` : 'Part of the address the sender posts to.'
        }
        value={slug}
        onChange={(v) => {
          setSlugTouched(true)
          setSlug(v)
        }}
        error={errors.slug}
      />
      {errors.form && (
        <p role="alert" className="text-sm text-fail">
          {errors.form}
        </p>
      )}
      <Button
        type="submit"
        variant="primary"
        className="self-start"
        disabled={create.isPending || !name || !slug}
      >
        {create.isPending ? 'Creating…' : 'Create source'}
      </Button>
    </form>
  )
}
