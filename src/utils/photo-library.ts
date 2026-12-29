const SAFE_IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/avif', 'image/bmp']);
const SAFE_IMAGE_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'gif', 'webp', 'avif', 'bmp']);

export function isSupportedImage(file: { name: string; mimeType?: string }): boolean {
  const mimeType = (file.mimeType ?? '').split(';', 1)[0].trim().toLocaleLowerCase();
  if (mimeType) return SAFE_IMAGE_MIME_TYPES.has(mimeType);
  const extension = file.name.split('.').pop()?.toLocaleLowerCase() ?? '';
  return SAFE_IMAGE_EXTENSIONS.has(extension);
}
