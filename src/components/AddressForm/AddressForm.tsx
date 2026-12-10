import './AddressForm.scss';
import { useEffect, useRef, type ReactElement } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { skipToken } from '@reduxjs/toolkit/query/react';
import { useLookupNlAddressQuery } from '@/api/pdokApi';
import { isNlPostcode, normalizePostcode } from '@/utils/nlAddress';
import Input from '@components/Input/Input';
import Textarea from '@components/Textarea/Textarea';
import { parseHouseNumber, type IAddressFormValues } from './addressFormValues';
import { useDebouncedValue } from './useDebouncedValue';

const LOOKUP_DELAY_MS = 300;

interface AddressFormProps {
  title: string;
  notesLabel: string;
  notesPlaceholder: string;
  /** An extra rule for the city, such as a service area: true when it fits, else the message. */
  validateCity?: (city: string) => true | string;
}

/**
 * Postcode and house number first, as Dutch addresses go. Once both are valid the register fills
 * in the street and the city; the customer can still overwrite them, and a missing lookup never
 * blocks the form.
 */
const AddressForm = ({
  title,
  notesLabel,
  notesPlaceholder,
  validateCity,
}: AddressFormProps): ReactElement => {
  const { t } = useTranslation();
  const {
    register,
    control,
    getValues,
    getFieldState,
    setValue,
    formState: { errors },
  } = useFormContext<IAddressFormValues>();
  // Undefined until the fields mount: the form unregisters hidden ones.
  const [postcode = '', houseNumber = ''] = useWatch({
    control,
    name: ['postcode', 'houseNumber'],
  });

  const house = parseHouseNumber(houseNumber);
  const lookupKey =
    isNlPostcode(postcode) && house ? `${normalizePostcode(postcode)}|${house.number}` : '';
  const debouncedKey = useDebouncedValue(lookupKey, LOOKUP_DELAY_MS);
  const [lookupPostcode, lookupNumber] = debouncedKey.split('|');
  const { data: found } = useLookupNlAddressQuery(
    debouncedKey ? { postcode: lookupPostcode, houseNumber: Number(lookupNumber) } : skipToken
  );

  // Values the form filled in itself; a field still holding one may be refilled.
  const filled = useRef({ street: '', city: '' });
  useEffect(() => {
    if (!found) return;
    for (const field of ['street', 'city'] as const) {
      const current = getValues(field).trim();
      if (current === found[field]) continue;
      if (current === '' || current === filled.current[field]) {
        setValue(field, found[field], { shouldValidate: getFieldState(field).invalid });
        filled.current[field] = found[field];
      }
    }
  }, [found, getValues, getFieldState, setValue]);

  return (
    <fieldset className="address-form">
      <legend className="address-form__title">{title}</legend>
      <div className="address-form__row">
        <Input
          reserveError
          id="postcode"
          label={t('address.postcode')}
          placeholder={t('address.postcodePlaceholder')}
          autoComplete="postal-code"
          error={errors.postcode?.message}
          {...register('postcode', {
            required: t('address.errors.postcodeRequired'),
            validate: (value) => isNlPostcode(value) || t('address.errors.postcodeInvalid'),
          })}
        />
        <Input
          reserveError
          id="houseNumber"
          label={t('address.houseNumber')}
          placeholder={t('address.houseNumber')}
          error={errors.houseNumber?.message}
          {...register('houseNumber', {
            required: t('address.errors.houseNumberRequired'),
            validate: (value) =>
              Boolean(parseHouseNumber(value)) || t('address.errors.houseNumberInvalid'),
          })}
        />
      </div>
      <Input
        reserveError
        id="street"
        label={t('address.street')}
        placeholder={t('address.street')}
        autoComplete="address-line1"
        error={errors.street?.message}
        {...register('street', { required: t('address.errors.streetRequired') })}
      />
      <Input
        reserveError
        id="city"
        label={t('address.city')}
        placeholder={t('address.city')}
        autoComplete="address-level2"
        error={errors.city?.message}
        {...register('city', {
          required: t('address.errors.cityRequired'),
          validate: validateCity,
        })}
      />
      <Textarea
        id="deliveryNotes"
        rows={2}
        label={notesLabel}
        placeholder={notesPlaceholder}
        {...register('deliveryNotes')}
      />
    </fieldset>
  );
};

export default AddressForm;
