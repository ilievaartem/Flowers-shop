import type { ImageContentPosition } from 'expo-image';
import type { ImageSourcePropType } from 'react-native';
import { photos, stemImages, type BundledImage } from './assets.generated';

const storageUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;

function fromStorage(path: string): BundledImage {
  const uri = `${storageUrl ?? ''}/storage/v1/object/public/product-images/${path}`;
  return { source: { uri } as ImageSourcePropType, aspect: 1 };
}

/** Bundled photo when the key is known, otherwise an object in Supabase Storage. */
export const photo = (key: string): BundledImage => photos[key] ?? fromStorage(key);
export const stemImage = (id: string): BundledImage =>
  stemImages[id] ?? fromStorage(`stems/${id}.webp`);

/** Where the subject sits, so tall crops of wide photos keep the flowers. */
const focus: Record<string, ImageContentPosition> = {
  'birds-nest-fern': { left: '26%', top: '50%' },
  'billy-buttons': { left: '28%', top: '50%' },
  'blue-hour': { left: '45%', top: '50%' },
  ember: { left: '64%', top: '50%' },
  'evening-paper': { left: '50%', top: '72%' },
  'farmhouse-peonies': { left: '50%', top: '88%' },
  'first-dance': { left: '64%', top: '50%' },
  'harvest-table': { left: '66%', top: '50%' },
  haworthia: { left: '34%', top: '50%' },
  'jam-jar-meadow': { left: '40%', top: '62%' },
  'orchard-row': { left: '78%', top: '50%' },
  ranunculus: { left: '60%', top: '40%' },
  'raspberry-fool': { left: '86%', top: '50%' },
  'woodland-roses': { left: '82%', top: '50%' },
  chamomile: { left: '52%', top: '50%' },
  'cloud-peonies': { left: '56%', top: '50%' },
  gerbera: { left: '66%', top: '50%' },
  'yellow-tulips': { left: '45%', top: '50%' },
  'desert-trio': { left: '44%', top: '50%' },
  'glass-roses': { left: '40%', top: '45%' },
};
export const photoFocus = (key: string): ImageContentPosition => focus[key] ?? 'center';
