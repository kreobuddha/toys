import '@components/Input/Input.scss';
import { useId, type ComponentProps, type ReactElement } from 'react';
import clsx from 'clsx';

// ComponentProps keeps `ref`, so react-hook-form's register works on it.
type TextareaProps = ComponentProps<'textarea'> & {
  label?: string;
  /** Shown under the field; it also marks the field invalid. */
  error?: string;
};

/** A multi-line field in the same frame as Input, as the design's delivery notes. */
const Textarea = ({ label, error, className, id, ...rest }: TextareaProps): ReactElement => {
  const errorId = useId();
  const control = (
    <textarea
      id={id}
      className={clsx(
        'input__control',
        'input__control--multiline',
        error && 'input__control--invalid',
        className
      )}
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? errorId : undefined}
      {...rest}
    />
  );
  if (!label && !error) return control;
  return (
    <div className={clsx('input', error && 'input--invalid')}>
      {label && (
        <label className="input__label" htmlFor={id}>
          {label}
        </label>
      )}
      {control}
      {error && (
        <span id={errorId} className="input__error">
          {error}
        </span>
      )}
    </div>
  );
};

export default Textarea;
