import { BadRequestException } from '@nestjs/common';
import { safeObjectName, validateUpload } from './media-validation.js';

describe('media validation', () => {
  it('accepts a valid poster upload', () => {
    expect(() =>
      validateUpload({ type: 'POSTER', filename: 'poster.jpg', mimeType: 'image/jpeg', sizeBytes: 1024 }),
    ).not.toThrow();
  });

  it('rejects unsupported types, mime mismatches, bad extensions and oversized files', () => {
    expect(() =>
      validateUpload({ type: 'UNKNOWN', filename: 'a.jpg', mimeType: 'image/jpeg', sizeBytes: 10 }),
    ).toThrow(BadRequestException);
    expect(() =>
      validateUpload({ type: 'POSTER', filename: 'a.jpg', mimeType: 'application/pdf', sizeBytes: 10 }),
    ).toThrow(BadRequestException);
    expect(() =>
      validateUpload({ type: 'POSTER', filename: 'a.exe', mimeType: 'image/jpeg', sizeBytes: 10 }),
    ).toThrow(BadRequestException);
    expect(() =>
      validateUpload({
        type: 'POSTER',
        filename: 'a.jpg',
        mimeType: 'image/jpeg',
        sizeBytes: 99 * 1024 * 1024,
      }),
    ).toThrow(BadRequestException);
  });

  it('rejects path traversal filenames', () => {
    expect(() =>
      validateUpload({
        type: 'POSTER',
        filename: '../secret.jpg',
        mimeType: 'image/jpeg',
        sizeBytes: 10,
      }),
    ).toThrow(BadRequestException);
  });

  it('produces safe object names', () => {
    expect(safeObjectName('my poster (1).PNG')).toBe('my-poster-1.png');
    expect(safeObjectName('../../etc/passwd')).not.toContain('/');
  });
});
