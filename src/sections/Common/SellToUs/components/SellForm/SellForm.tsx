import './SellForm.scss';
import { useEffect, useRef, useState, type ReactElement } from 'react';
import { useNavigate } from 'react-router-dom';
import { FormProvider, useFieldArray, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { trackEvent } from '@/analytics/analytics';
import { useFormTracking } from '@/analytics/useFormTracking';
import { SELL_FORM_ANCHOR } from '@/app/routes';
import { useLinks } from '@/app/useLinks';
import { useErrorMessage, useValidationMessage } from '@/i18n/errorLabels';
import type { ISubmitOfferRequest } from '@/types/sellToys';
import { errorReasonOf, fieldViolationsOf } from '@/utils/apiError';
import AddressForm from '@components/AddressForm/AddressForm';
import { toAddress } from '@components/AddressForm/addressFormValues';
import Button from '@components/Button/Button';
import Input from '@components/Input/Input';
import OptionCard from '@components/OptionCard/OptionCard';
import {
  useGetSellToysDeliveryOptionsQuery,
  useSubmitOfferMutation,
} from '@sections/Common/api/sellToysApi';
import type { ISellSuccessState } from '@sections/Common/SellSuccess/SellSuccess';
import ToyFields from '@sections/Common/SellToUs/components/ToyFields/ToyFields';
import {
  HOME_COLLECTION,
  SELL_DEFAULTS,
  toOfferDescription,
  type SellFormValues,
} from './sellFormValues';
import { usePhotoUploads } from './usePhotoUploads';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Fields the form can point at by the path the backend rejects; anything else reads general. */
const FORM_FIELDS = {
  name: 'name',
  email: 'email',
  phone: 'phone',
  description: 'toys.0.description',
  'deliveryInfo.homeCollection.address.city': 'city',
  'deliveryInfo.homeCollection.address.street': 'street',
  'deliveryInfo.homeCollection.address.houseNumber': 'houseNumber',
  'deliveryInfo.homeCollection.address.houseNumberAddition': 'houseNumber',
  'deliveryInfo.homeCollection.address.postalCode': 'postcode',
} as const;

type FieldPath = keyof typeof FORM_FIELDS;
type FormField = (typeof FORM_FIELDS)[FieldPath] | 'delivery';

/** How the seller hands the toys over, for analytics: at a pickup point or collected at home. */
const handoverOf = (delivery: string): string =>
  delivery === HOME_COLLECTION ? 'home_collection' : 'pickup_point';

/** Toys are collected at home only here; the backend checks the city alone and trusts the rest. */
const COLLECTION_CITY = 'Amsterdam';

const isCollectionCity = (city: string): boolean =>
  city.trim().toLocaleLowerCase('nl') === COLLECTION_CITY.toLocaleLowerCase('nl');

const fieldOf = (path: string): FormField | undefined => {
  if (path in FORM_FIELDS) return FORM_FIELDS[path as FieldPath];
  return path.startsWith('deliveryInfo') ? 'delivery' : undefined;
};

const SellForm = (): ReactElement => {
  const { t } = useTranslation('commonSection');
  const validationMessage = useValidationMessage();
  const errorMessage = useErrorMessage();
  const links = useLinks();
  const navigate = useNavigate();
  const { data: options, isError, isFetching, refetch } = useGetSellToysDeliveryOptionsQuery();
  const [submitOffer] = useSubmitOfferMutation();
  const uploads = usePhotoUploads();
  const [submitError, setSubmitError] = useState<string | null>(null);
  // One identifier per filled-in form, so a retry after a failure creates no second offer.
  const [requestId] = useState(() => crypto.randomUUID());

  const form = useForm<SellFormValues>({ defaultValues: SELL_DEFAULTS, shouldUnregister: true });
  const {
    register,
    handleSubmit,
    control,
    setError,
    setValue,
    getValues,
    formState: { errors, isSubmitting },
  } = form;
  const toys = useFieldArray({ control, name: 'toys' });
  const delivery = useWatch({ control, name: 'delivery' }) ?? '';
  const collectsAtHome = delivery === HOME_COLLECTION;
  const formTracking = useFormTracking(form, 'sell_to_us');
  const { error: reportError } = formTracking;

  // The form preselects the first method; only the seller's own changes count.
  const handover = useRef('');
  useEffect(() => {
    const before = handover.current;
    handover.current = delivery;
    if (before && delivery && delivery !== before) {
      trackEvent('handover_select', { handover_method: handoverOf(delivery) });
    }
  }, [delivery]);

  // Each photo that reaches storage, with how many the form holds now; each one that fails.
  const doneCount = uploads.photos.filter((photo) => photo.status === 'done').length;
  const failedCount = uploads.photos.filter((photo) => photo.status === 'failed').length;
  const photoCounts = useRef({ done: 0, failed: 0 });
  useEffect(() => {
    const before = photoCounts.current;
    photoCounts.current = { done: doneCount, failed: failedCount };
    if (doneCount > before.done) trackEvent('toy_photo_add', { photo_count: doneCount });
    if (failedCount > before.failed) reportError('photos', 'upload_failed');
  }, [doneCount, failedCount, reportError]);

  // In the backend's order; the seller's home has no identifier of its own.
  const choices = (options?.deliveryOptions ?? []).flatMap(({ pickupPoint, homeCollection }) => {
    if (pickupPoint) {
      const {
        street,
        houseNumber,
        houseNumberAddition = '',
        postalCode,
        city,
      } = pickupPoint.address;
      return [
        {
          value: pickupPoint.pickupPointId,
          title: pickupPoint.name,
          hint: `${street} ${houseNumber}${houseNumberAddition}, ${postalCode}, ${city}`,
        },
      ];
    }
    return homeCollection
      ? [
          {
            value: HOME_COLLECTION,
            title: t('sellToUs.deliveryHome'),
            hint: t('sellToUs.deliveryHomeHint'),
          },
        ]
      : [];
  });

  // The design opens with the first option chosen.
  const firstChoice = choices[0]?.value;
  useEffect(() => {
    if (firstChoice && !getValues('delivery')) setValue('delivery', firstChoice);
  }, [firstChoice, getValues, setValue]);

  const onSubmit = async (values: SellFormValues): Promise<void> => {
    setSubmitError(null);
    if (uploads.photos.some((photo) => photo.status === 'uploading')) {
      setSubmitError(t('sellToUs.photos.wait'));
      reportError('photos', 'still_uploading');
      return;
    }
    if (uploads.photos.some((photo) => photo.status === 'failed')) {
      setSubmitError(t('sellToUs.photos.fix'));
      reportError('photos', 'upload_failed');
      return;
    }
    const address = collectsAtHome ? toAddress(values) : undefined;
    if (collectsAtHome && !address) return;

    const photosByToy = toys.fields.map((toy) =>
      uploads.photos.filter((photo) => photo.toyId === toy.id)
    );
    const offer: ISubmitOfferRequest = {
      name: values.name.trim(),
      email: values.email.trim(),
      phone: values.phone.trim() || undefined,
      deliveryInfo: address
        ? { homeCollection: { address, deliveryNotes: values.deliveryNotes.trim() || undefined } }
        : { pickupPoint: { pickupPointId: values.delivery } },
      description: toOfferDescription(
        values.toys.map((toy) => toy.description),
        photosByToy
      ),
      photoUploadIds: photosByToy.flat().flatMap((photo) => photo.uploadId ?? []),
      requestId,
    };

    try {
      const { offerId } = await submitOffer(offer).unwrap();
      trackEvent('generate_lead', {
        form_type: 'sell_to_us',
        handover_method: handoverOf(values.delivery),
      });
      const state: ISellSuccessState = { offerId, email: offer.email };
      window.scrollTo({ top: 0 });
      void navigate(links.sellSuccess, { state });
    } catch (error) {
      const named = Object.entries(fieldViolationsOf(error)).flatMap(([path, reason]) => {
        const field = fieldOf(path);
        return field ? [{ field, reason }] : [];
      });
      for (const { field, reason } of named) {
        const message =
          field === 'city' && reason === 'INVALID'
            ? t('sellToUs.errors.cityOutsideArea')
            : validationMessage(reason);
        setError(field, { message });
      }
      const reason = errorReasonOf(error);
      const failure = reason ? errorMessage(reason) : t('sellToUs.errors.submit');
      setSubmitError(named.length > 0 ? null : failure);
      if (named.length === 0) reportError('form', reason ?? 'submit_failed');
    }
  };

  return (
    <FormProvider {...form}>
      <form
        className="sell-form"
        id={SELL_FORM_ANCHOR}
        onSubmit={(event) => void handleSubmit(onSubmit, () => setSubmitError(null))(event)}
        onFocus={formTracking.onFocus}
        noValidate
      >
        <div className="sell-form__card">
          <fieldset className="sell-form__fieldset">
            <legend className="sell-form__legend">{t('sellToUs.formTitle')}</legend>
            <Input
              reserveError
              id="sell-name"
              label={t('sellToUs.name')}
              autoComplete="name"
              error={errors.name?.message}
              {...register('name', {
                validate: (value) => value.trim() !== '' || t('sellToUs.errors.name'),
              })}
            />
            <Input
              reserveError
              id="sell-email"
              type="email"
              label={t('sellToUs.email')}
              autoComplete="email"
              error={errors.email?.message}
              {...register('email', {
                required: t('sellToUs.errors.email'),
                pattern: { value: EMAIL_PATTERN, message: t('sellToUs.errors.emailInvalid') },
              })}
            />
            <Input
              reserveError
              id="sell-phone"
              type="tel"
              label={t('sellToUs.phone')}
              autoComplete="tel"
              error={errors.phone?.message}
              {...register('phone')}
            />
          </fieldset>
          <fieldset className="sell-form__fieldset">
            <legend className="sell-form__legend">{t('sellToUs.delivery')}</legend>
            <div className="sell-form__options">
              {choices.map(({ value, title, hint }) => (
                <OptionCard
                  key={value}
                  selected={delivery === value}
                  title={title}
                  hint={hint}
                  radio={{
                    value,
                    ...register('delivery', { required: t('sellToUs.errors.delivery') }),
                  }}
                />
              ))}
            </div>
            {errors.delivery && <p className="sell-form__error">{errors.delivery.message}</p>}
            {isError && !isFetching && (
              <div className="sell-form__load-error" role="alert">
                <p className="sell-form__error">{t('sellToUs.deliveryError')}</p>
                <Button variant="secondary" size="sm" onClick={() => void refetch()}>
                  {t('sellToUs.retry')}
                </Button>
              </div>
            )}
          </fieldset>
        </div>

        {collectsAtHome && (
          <div className="sell-form__card sell-form__card--tight">
            <h2 className="sell-form__legend">{t('sellToUs.pickupDetails')}</h2>
            <AddressForm
              title={t('sellToUs.pickupAddress')}
              notesLabel={t('sellToUs.pickupNotes')}
              notesPlaceholder={t('sellToUs.pickupNotesPlaceholder')}
              validateCity={(city) =>
                isCollectionCity(city) || t('sellToUs.errors.cityOutsideArea')
              }
            />
          </div>
        )}

        <div className="sell-form__card sell-form__card--tight">
          <h2 className="sell-form__legend">{t('sellToUs.toysTitle')}</h2>
          <p className="sell-form__lead">{t('sellToUs.toysLead')}</p>
          <div className="sell-form__toys">
            {toys.fields.map((toy, index) => (
              <ToyFields
                key={toy.id}
                toyId={toy.id}
                index={index}
                uploads={uploads}
                onRemove={
                  toys.fields.length > 1
                    ? () => {
                        uploads.removeToy(toy.id);
                        toys.remove(index);
                      }
                    : undefined
                }
              />
            ))}
          </div>
          <Button
            variant="secondary"
            size="sm"
            className="sell-form__add"
            onClick={() => toys.append({ description: '' })}
          >
            {t('sellToUs.addToy')}
          </Button>
        </div>

        {submitError && (
          <p className="sell-form__error" role="alert">
            {submitError}
          </p>
        )}
        <div className="sell-form__submit">
          <Button type="submit" disabled={choices.length === 0} loading={isSubmitting}>
            {isSubmitting ? t('sellToUs.sending') : t('sellToUs.submit')}
          </Button>
        </div>
      </form>
    </FormProvider>
  );
};

export default SellForm;
