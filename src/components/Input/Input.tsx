import './Input.scss';
import { useId, type ComponentProps, type ReactElement } from 'react';
import clsx from 'clsx';

// ComponentProps keeps `ref`, so react-hook-form controllers can focus the field.
type InputProps = ComponentProps<'input'> & {
  label?: string;
  /** Help under the field; an error takes its place. */
  hint?: string;
  /** Shown under the field; it also marks the field invalid. */
  error?: string;
  /** Keep a line under the field for the error, so an error appearing does not move the form. */
  reserveError?: boolean;
};

const Input = ({
  label,
  hint,
  error,
  reserveError = false,
  className,
  id,
  ...rest
}: InputProps): ReactElement => {
  const errorId = useId();
  const message = error ?? hint;
  const input = (
    <input
      id={id}
      className={clsx('input__control', error && 'input__control--invalid', className)}
      aria-invalid={error ? true : undefined}
      aria-describedby={message ? errorId : undefined}
      {...rest}
    />
  );
  if (!label && !message && !reserveError) return input;
  return (
    <div className={clsx('input', error && 'input--invalid')}>
      {label && (
        <label className="input__label" htmlFor={id}>
          {label}
        </label>
      )}
      {input}
      {(message || reserveError) && (
        <span
          id={errorId}
          className={clsx(
            'input__error',
            reserveError && 'input__error--reserved',
            !error && 'input__error--hint'
          )}
        >
          {message}
        </span>
      )}
    </div>
  );
};

export default Input;
