import { useEffect, useRef, useState } from 'react';
import { useCreatePhotoUploadMutation } from '@sections/Common/api/sellToysApi';

export const MAX_PHOTOS = 20;
const MAX_BYTES = 10 * 1024 * 1024;

export type PhotoProblem = 'wrongType' | 'tooLarge' | 'tooMany';

export interface IPhoto {
  id: string;
  /** The toy the photo belongs to. */
  toyId: string;
  file: File;
  previewUrl: string;
  status: 'uploading' | 'done' | 'failed';
  /** Set once uploaded; the offer refers to the photo by it. */
  uploadId?: string;
}

export interface PhotoUploads {
  photos: readonly IPhoto[];
  /** Starts uploading the files that fit and returns why others do not, if any. */
  add: (toyId: string, files: readonly File[]) => PhotoProblem | undefined;
  remove: (id: string) => void;
  removeToy: (toyId: string) => void;
  retry: (id: string) => void;
}

const CONTENT_TYPES = new Set(['image/jpeg', 'image/png', 'image/heic', 'image/heif']);

/** Browsers outside Apple's often do not know HEIC, so its type comes from the file name. */
const contentTypeOf = (file: File): string | undefined => {
  if (CONTENT_TYPES.has(file.type)) return file.type;
  return /\.hei[cf]$/i.test(file.name) ? 'image/heic' : undefined;
};

/** Photos of the sell form, sent to storage as soon as they are added. */
export const usePhotoUploads = (): PhotoUploads => {
  const [photos, setPhotos] = useState<readonly IPhoto[]>([]);
  const [createUpload] = useCreatePhotoUploadMutation();

  // Previews are blob URLs; the browser keeps them until they are released.
  const previews = useRef(new Set<string>());
  useEffect(() => {
    const urls = previews.current;
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  const release = (dropped: readonly IPhoto[]): void => {
    for (const { previewUrl } of dropped) {
      URL.revokeObjectURL(previewUrl);
      previews.current.delete(previewUrl);
    }
  };

  const patch = (id: string, change: Partial<IPhoto>): void =>
    setPhotos((list) => list.map((photo) => (photo.id === id ? { ...photo, ...change } : photo)));

  const upload = async ({ id, file }: IPhoto): Promise<void> => {
    try {
      const { uploadId, uploadUrl, uploadHeaders } = await createUpload({
        fileName: file.name,
        contentType: contentTypeOf(file) ?? file.type,
        sizeBytes: file.size,
      }).unwrap();
      const response = await fetch(uploadUrl, {
        method: 'PUT',
        headers: uploadHeaders,
        body: file,
      });
      if (!response.ok) throw new Error(`Photo upload failed with ${response.status}`);
      patch(id, { status: 'done', uploadId });
    } catch {
      patch(id, { status: 'failed' });
    }
  };

  const add = (toyId: string, files: readonly File[]): PhotoProblem | undefined => {
    const typed = files.filter(contentTypeOf);
    const sized = typed.filter((file) => file.size <= MAX_BYTES);
    const room = MAX_PHOTOS - photos.filter((photo) => photo.toyId === toyId).length;
    const added = sized.slice(0, room).map((file): IPhoto => {
      const previewUrl = URL.createObjectURL(file);
      previews.current.add(previewUrl);
      return { id: crypto.randomUUID(), toyId, file, previewUrl, status: 'uploading' };
    });
    setPhotos((list) => [...list, ...added]);
    for (const photo of added) void upload(photo);

    if (typed.length < files.length) return 'wrongType';
    if (sized.length < typed.length) return 'tooLarge';
    return added.length < sized.length ? 'tooMany' : undefined;
  };

  const drop = (matches: (photo: IPhoto) => boolean): void => {
    release(photos.filter(matches));
    setPhotos((list) => list.filter((photo) => !matches(photo)));
  };

  const retry = (id: string): void => {
    const photo = photos.find((candidate) => candidate.id === id);
    if (!photo) return;
    patch(id, { status: 'uploading' });
    void upload(photo);
  };

  return {
    photos,
    add,
    remove: (id) => drop((photo) => photo.id === id),
    removeToy: (toyId) => drop((photo) => photo.toyId === toyId),
    retry,
  };
};
