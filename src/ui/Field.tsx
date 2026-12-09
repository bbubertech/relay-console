import {
  FieldError,
  Input,
  Label,
  Text,
  TextField,
  type TextFieldProps,
} from 'react-aria-components'
import { cx } from './cx'

/**
 * A labelled text field built on React Aria, so label, description and error are
 * wired to the input for screen readers without hand-written ids.
 */
export function Field({
  label,
  description,
  error,
  className,
  inputClassName,
  placeholder,
  ...props
}: TextFieldProps & {
  label: string
  description?: string
  error?: string
  placeholder?: string
  inputClassName?: string
}) {
  return (
    <TextField
      {...props}
      isInvalid={!!error || props.isInvalid}
      className={cx('flex flex-col gap-1.5', className as string)}
    >
      <Label className="text-sm font-medium text-ink">{label}</Label>
      <Input
        placeholder={placeholder}
        className={cx(
          'h-10 rounded-control border border-line bg-sheet px-3 text-base text-ink transition-colors outline-none placeholder:text-muted/70 hover:border-line-strong focus:border-route focus:ring-3 focus:ring-route-soft data-[invalid]:border-fail data-[invalid]:focus:ring-fail-soft',
          inputClassName,
        )}
      />
      {description && !error && (
        <Text slot="description" className="text-sm text-muted">
          {description}
        </Text>
      )}
      <FieldError className="text-sm text-fail">{error}</FieldError>
    </TextField>
  )
}
