import { useCallback, useEffect, useRef } from 'react';
import type { FieldErrors, FieldValues, UseFormReturn } from 'react-hook-form';
import { trackEvent } from './analytics';

export type FormType = 'sell_to_us' | 'checkout' | 'notify_me';

export interface IFormTracking {
  /** For the form's `onFocus`: the first field the visitor enters sends form_start. */
  onFocus: () => void;
  /** An error the form shows outside its fields: a failed submit, a photo still uploading... */
  error: (fieldName: string, errorCode: string) => void;
}

/** Field paths with an error, `toys.0.description` style, and the rule each one broke. */
const flatten = (errors: FieldErrors, prefix = ''): [string, string][] =>
  Object.entries(errors).flatMap(([key, error]): [string, string][] => {
    if (!error || typeof error !== 'object') return [];
    const path = prefix ? `${prefix}.${key}` : key;
    if ('type' in error && typeof error.type === 'string') {
      return [[path, error.type === '' ? 'server' : error.type]];
    }
    // setError from a backend answer leaves the type empty; nested groups carry their own errors.
    if ('message' in error) return [[path, 'server']];
    return flatten(error as FieldErrors, path);
  });

/**
 * form_start once per form, and form_error for every field error the visitor gets to see: each
 * error is reported when it appears, and again only after it went away and came back.
 */
export const useFormTracking = <T extends FieldValues>(
  form: UseFormReturn<T>,
  formType: FormType
): IFormTracking => {
  const started = useRef(false);
  const shown = useRef(new Set<string>());

  useEffect(
    () =>
      form.subscribe({
        formState: { errors: true },
        callback: ({ errors }) => {
          const current = new Set<string>();
          for (const [field, code] of flatten(errors ?? {})) {
            const key = `${field}:${code}`;
            current.add(key);
            if (!shown.current.has(key)) {
              trackEvent('form_error', {
                form_type: formType,
                field_name: field,
                error_code: code,
              });
            }
          }
          shown.current = current;
        },
      }),
    [form, formType]
  );

  const onFocus = useCallback((): void => {
    if (started.current) return;
    started.current = true;
    trackEvent('form_start', { form_type: formType });
  }, [formType]);

  const error = useCallback(
    (fieldName: string, errorCode: string): void => {
      trackEvent('form_error', {
        form_type: formType,
        field_name: fieldName,
        error_code: errorCode,
      });
    },
    [formType]
  );

  return { onFocus, error };
};
