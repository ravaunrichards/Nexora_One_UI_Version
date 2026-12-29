import test from 'node:test';
import assert from 'node:assert/strict';
import { isSupportedImage } from '../src/utils/photo-library.ts';

test('accepts supported raster image MIME types', () => {
  for (const mimeType of ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/avif', 'image/bmp']) {
    assert.equal(isSupportedImage({ name: 'photo.bin', mimeType }), true);
  }
});

test('rejects SVG and non-image MIME types', () => {
  assert.equal(isSupportedImage({ name: 'vector.svg', mimeType: 'image/svg+xml' }), false);
  assert.equal(isSupportedImage({ name: 'document.pdf', mimeType: 'application/pdf' }), false);
});

test('uses a safe extension fallback only when MIME type is absent', () => {
  assert.equal(isSupportedImage({ name: 'portrait.JPG' }), true);
  assert.equal(isSupportedImage({ name: 'vector.svg' }), false);
  assert.equal(isSupportedImage({ name: 'portrait.jpg', mimeType: 'application/octet-stream' }), false);
});
