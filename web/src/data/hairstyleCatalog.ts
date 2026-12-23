import manifest from './hairstyles-manifest.json';
import type { FaceShape, HairstyleOption } from '../types';

export const FACE_SHAPES: FaceShape[] = ['Diamond', 'Heart', 'Oval', 'Round', 'Square'];

export const FACE_SHAPE_NOTES: Record<FaceShape, string> = {
  Diamond: 'Balanced proportions with prominent cheekbones — textured fringes and tapered fades soften the angles.',
  Heart: 'Broader forehead tapering to the chin — side-swept styles and medium lengths add lower balance.',
  Oval: 'Versatile length-to-width ratio — classic cuts like pompadours, quiffs, and buzz cuts suit well.',
  Round: 'Full cheeks and softer jaw — vertical volume and crisp high/undercut fades add structure.',
  Square: 'Strong jawline and broad forehead — crew quiffs and textured crops highlight clean lines.',
};

function formatStyleName(rawKey: string): string {
  return rawKey
    .replace(/^square/i, '')
    .replace(/[_-]+/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/(\D)(\d+)$/, '$1 #$2')
    .replace(/\b\w/g, (char) => char.toUpperCase())
    .trim();
}

export const HAIRSTYLE_CATALOG: Record<FaceShape, HairstyleOption[]> = FACE_SHAPES.reduce(
  (acc, shape) => {
    const entries = manifest[shape] ?? [];
    acc[shape] = entries.map((entry) => ({
      key: entry.key,
      name: formatStyleName(entry.key),
      image: entry.file,
      faceShape: shape,
    }));
    return acc;
  },
  {} as Record<FaceShape, HairstyleOption[]>
);
