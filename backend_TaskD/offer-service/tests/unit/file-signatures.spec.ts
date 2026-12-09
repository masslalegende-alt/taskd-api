import { describe, expect, it } from 'vitest';
import { detectMimeType } from '../../src/utils/file-signatures.js';

describe('detectMimeType', () => {
  it('reconnaît un PNG sur le contenu', () => {
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    expect(detectMimeType(png)).toBe('image/png');
  });

  it('reconnaît un PDF sur le contenu', () => {
    expect(detectMimeType(Buffer.from('%PDF-1.7 contenu'))).toBe(
      'application/pdf',
    );
  });

  it('reconnaît un DOCX sur le contenu ZIP', () => {
    const docx = Buffer.concat([
      Buffer.from([0x50, 0x4b, 0x03, 0x04]),
      Buffer.from('word/document.xml'),
    ]);
    expect(detectMimeType(docx)).toBe(
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    );
  });

  it('refuse un texte renommé en pdf', () => {
    expect(detectMimeType(Buffer.from('ceci est du texte'))).toBeUndefined();
  });
});
