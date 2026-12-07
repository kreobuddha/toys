import './ToyFields.scss';
import { useRef, useState, type DragEvent, type ReactElement } from 'react';
import { useFormContext } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import { trackEvent } from '@/analytics/analytics';
import Button from '@components/Button/Button';
import Textarea from '@components/Textarea/Textarea';
import type { SellFormValues } from '@sections/Common/SellToUs/components/SellForm/sellFormValues';
import {
  MAX_PHOTOS,
  type PhotoProblem,
  type PhotoUploads,
} from '@sections/Common/SellToUs/components/SellForm/usePhotoUploads';

interface ToyFieldsProps {
  toyId: string;
  index: number;
  uploads: PhotoUploads;
  /** Absent for the only toy, which cannot be removed. */
  onRemove?: () => void;
}

/** One offered toy: its description and photos. */
const ToyFields = ({ toyId, index, uploads, onRemove }: ToyFieldsProps): ReactElement => {
  const { t } = useTranslation('commonSection');
  const {
    register,
    formState: { errors },
  } = useFormContext<SellFormValues>();
  const picker = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [problem, setProblem] = useState<PhotoProblem>();
  const photos = uploads.photos.filter((photo) => photo.toyId === toyId);

  const handleFiles = (files: FileList | null): void => {
    if (!files || files.length === 0) return;
    const found = uploads.add(toyId, Array.from(files));
    setProblem(found);
    if (found) {
      trackEvent('form_error', {
        form_type: 'sell_to_us',
        field_name: 'photos',
        error_code: found,
      });
    }
  };

  const handleDrop = (event: DragEvent): void => {
    event.preventDefault();
    setDragging(false);
    handleFiles(event.dataTransfer.files);
  };

  return (
    <div className="toy-fields">
      <div className="toy-fields__header">
        <h3 className="toy-fields__title">{t('sellToUs.toy', { number: index + 1 })}</h3>
        {onRemove && (
          <Button variant="ghost" size="sm" onClick={onRemove}>
            {t('sellToUs.removeToy')}
          </Button>
        )}
      </div>
      <Textarea
        id={`toy-${toyId}`}
        rows={3}
        label={t('sellToUs.toyDescription')}
        error={errors.toys?.[index]?.description?.message}
        {...register(`toys.${index}.description`, {
          validate: (value) => value.trim() !== '' || t('sellToUs.errors.description'),
        })}
      />
      <div className="toy-fields__photos">
        <div className="toy-fields__photos-header">
          <span>
            {t('sellToUs.photos.title')}{' '}
            <span className="toy-fields__muted">{t('sellToUs.photos.optional')}</span>
          </span>
          <span className="toy-fields__muted">
            {t('sellToUs.photos.count', { count: photos.length, max: MAX_PHOTOS })}
          </span>
        </div>
        <p className="toy-fields__hint">{t('sellToUs.photos.hint')}</p>
        <div
          className={clsx('toy-fields__drop', dragging && 'toy-fields__drop--active')}
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
        >
          <img src="/icons/image-plus.svg" alt="" className="toy-fields__drop-icon" />
          <span className="toy-fields__drop-text">
            <button
              type="button"
              className="toy-fields__upload"
              onClick={() => picker.current?.click()}
            >
              {t('sellToUs.photos.upload')}
            </button>{' '}
            {t('sellToUs.photos.drag')}
          </span>
          <span className="toy-fields__limits">{t('sellToUs.photos.limits')}</span>
          <input
            ref={picker}
            type="file"
            multiple
            hidden
            accept="image/jpeg,image/png,image/heic,image/heif,.heic,.heif"
            onChange={(event) => {
              handleFiles(event.target.files);
              // So the same file can be picked again after it was removed.
              event.target.value = '';
            }}
          />
        </div>
        {problem && (
          <p className="toy-fields__error" role="alert">
            {t(`sellToUs.photos.${problem}`)}
          </p>
        )}
        {photos.length > 0 && (
          <ul className="toy-fields__list">
            {photos.map((photo) => (
              <li key={photo.id} className="toy-fields__photo">
                {/* The file name shows where the browser cannot draw the photo, as with HEIC. */}
                <img src={photo.previewUrl} alt={photo.file.name} className="toy-fields__preview" />
                {photo.status !== 'done' && (
                  <span className="toy-fields__status">
                    {photo.status === 'uploading' ? (
                      t('sellToUs.photos.uploading')
                    ) : (
                      <>
                        {t('sellToUs.photos.failed')}
                        <button
                          type="button"
                          className="toy-fields__retry"
                          onClick={() => uploads.retry(photo.id)}
                        >
                          {t('sellToUs.photos.retry')}
                        </button>
                      </>
                    )}
                  </span>
                )}
                <button
                  type="button"
                  className="toy-fields__remove"
                  aria-label={t('sellToUs.photos.remove', { name: photo.file.name })}
                  onClick={() => uploads.remove(photo.id)}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

export default ToyFields;
