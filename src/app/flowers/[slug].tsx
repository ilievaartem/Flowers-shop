import { useLocalSearchParams } from 'expo-router';
import { ProductScreen } from '@/features/catalog/components/ProductScreen';
import { seedProducts } from '@/features/catalog/repository';
import { firstParam } from '@/lib/useUrlParams';

/** Pre-render a page for every product known at build time. */
export function generateStaticParams(): { slug: string }[] {
  return seedProducts.map(({ slug }) => ({ slug }));
}

export default function ProductRoute() {
  return <ProductScreen slug={firstParam(useLocalSearchParams().slug) ?? ''} />;
}
