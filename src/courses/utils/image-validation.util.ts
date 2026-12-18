import { BadRequestException } from '@nestjs/common';
import sharp from 'sharp';

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

function hasJpegSignature(buf: Buffer): boolean {
  return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
}

function hasPngSignature(buf: Buffer): boolean {
  return (
    buf.length >= 8 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  );
}

function hasWebpSignature(buf: Buffer): boolean {
  return (
    buf.length >= 12 &&
    buf.toString('ascii', 0, 4) === 'RIFF' &&
    buf.toString('ascii', 8, 12) === 'WEBP'
  );
}

export async function validateAndProcessThumbnail(
  buffer: Buffer | undefined,
  outputPath: string,
): Promise<void> {
  if (!buffer || buffer.length === 0) {
    throw new BadRequestException('Thumbnail file is required');
  }

  if (buffer.length > MAX_FILE_SIZE_BYTES) {
    throw new BadRequestException('Thumbnail file must be 5 MB or smaller');
  }

  const matchesMagicBytes =
    hasJpegSignature(buffer) ||
    hasPngSignature(buffer) ||
    hasWebpSignature(buffer);

  if (!matchesMagicBytes) {
    throw new BadRequestException(
      'Unsupported file signature. Only real JPEG, PNG, or WebP images are allowed',
    );
  }

  try {
    const metadata = await sharp(buffer, { failOn: 'error' }).metadata();
    if (!metadata.format || !['jpeg', 'png', 'webp'].includes(metadata.format)) {
      throw new BadRequestException('Invalid image format');
    }

    await sharp(buffer, { failOn: 'error' })
      .resize(800, 450, { fit: 'cover', position: 'centre' })
      .webp({ quality: 82 })
      .toFile(outputPath);
  } catch (err) {
    if (err instanceof BadRequestException) {
      throw err;
    }
    throw new BadRequestException('Uploaded file is corrupted or not a valid image');
  }
}
