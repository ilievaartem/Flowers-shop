import { useRouter } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { ScrollView, StyleSheet, View, type TextInput } from 'react-native';
import { firstParam, useUrlParams } from '@/lib/useUrlParams';
import { Page } from '@/shell/Page';
import { space } from '@/theme/tokens';
import { useBreakpoint } from '@/theme/useBreakpoint';
import { Button } from '@/ui/Button';
import { Chip } from '@/ui/Chip';
import { Container } from '@/ui/Container';
import { Message } from '@/ui/Message';
import { QueryError } from '@/ui/QueryError';
import { SearchInput } from '@/ui/SearchInput';
import { Text } from '@/ui/Text';
import { TextButton } from '@/ui/TextButton';
import {
  emptyQuery,
  parseCatalogParams,
  queryCatalog,
  toCatalogParams,
  type CatalogQuery,
} from '../filter';
import { useProducts } from '../queries';
import { CATEGORIES, COLOR_FAMILIES, OCCASIONS, categoryNames, occasionNames } from '../types';
import { Filters } from './Filters';
import { ProductGrid } from './ProductGrid';

const PAGE_SIZE = 24;

function titleOf(q: CatalogQuery): string {
  if (q.search) return `“${q.search}”`;
  if (q.occasion) return occasionNames[q.occasion];
  if (q.category) return categoryNames[q.category];
  return 'All flowers';
}

export function CatalogScreen() {
  const { isCompact, isWide } = useBreakpoint();
  const router = useRouter();
  const params = useUrlParams();
  const products = useProducts();
  const searchRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [open, setOpen] = useState(false);
  const [limit, setLimit] = useState(PAGE_SIZE);

  // The address bar is the single source of truth, so every view can be linked and shared.
  const query = parseCatalogParams(params, {
    categories: CATEGORIES,
    colors: COLOR_FAMILIES,
    occasions: OCCASIONS,
  });
  const change = (patch: Partial<CatalogQuery>) => {
    setLimit(PAGE_SIZE);
    router.setParams(toCatalogParams({ ...query, ...patch }));
  };

  const wantsSearch = firstParam(params.focus) === 'search';
  useEffect(() => {
    if (wantsSearch) searchRef.current?.focus();
  }, [wantsSearch]);

  const found = products.data ? queryCatalog(products.data, query) : null;
  const active = query.colors.length + Number(!!query.occasion) + Number(!!query.price);
  const reset = () => change({ ...emptyQuery, sort: query.sort });
  const filters = <Filters query={query} onChange={change} />;

  const search = (
    <SearchInput
      ref={searchRef}
      label="Search flowers"
      placeholder="Peony, yellow, birthday…"
      value={query.search}
      onChange={(q) => change({ search: q })}
    />
  );

  return (
    <Page
      title={titleOf(query)}
      description="Bouquets, single varieties, dried flowers and plants from Anthology."
    >
      <Container style={[styles.top, isCompact && styles.topCompact]}>
        <Text variant="title" level={1}>
          {titleOf(query)}
        </Text>
        {isCompact ? null : <View style={styles.search}>{search}</View>}
      </Container>
      <Container style={isCompact ? undefined : styles.columns}>
        {isCompact ? search : <View style={styles.side}>{filters}</View>}
        <View style={styles.results}>
          <View style={styles.bar}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              role="radiogroup"
              aria-label="Kind of flowers"
              style={styles.kinds}
              contentContainerStyle={styles.kindsInner}
            >
              <Chip
                kind="radio"
                label="All"
                selected={!query.category}
                onPress={() => change({ category: null })}
              />
              {CATEGORIES.map((c) => (
                <Chip
                  key={c}
                  kind="radio"
                  label={categoryNames[c]}
                  selected={query.category === c}
                  onPress={() => change({ category: c })}
                />
              ))}
            </ScrollView>
            {isCompact ? (
              <Button
                tone="secondary"
                icon="sliders"
                label={
                  open ? 'Hide filters' : active ? `Filter and sort (${active})` : 'Filter and sort'
                }
                aria-expanded={open}
                onPress={() => setOpen(!open)}
                style={styles.toggle}
              />
            ) : null}
          </View>
          {isCompact && open ? <View style={styles.panel}>{filters}</View> : null}
          {products.isError ? (
            <QueryError
              title="The shelves did not load"
              error={products.error}
              retry={() => void products.refetch()}
            />
          ) : (
            <>
              <View style={styles.count}>
                <Text variant="small" color="inkSoft" aria-live="polite">
                  {found
                    ? `${found.length} ${found.length === 1 ? 'result' : 'results'}`
                    : 'Loading'}
                </Text>
                {active > 0 || query.search ? (
                  <TextButton small label="Clear all" onPress={reset} />
                ) : null}
              </View>
              {found?.length === 0 ? (
                <Message
                  title="Nothing in season matches that"
                  body="Try fewer filters, or put together exactly what you had in mind."
                >
                  <Button label="Clear filters" onPress={() => change({ ...emptyQuery })} />
                  <Button
                    tone="secondary"
                    label="Make a bouquet"
                    onPress={() => router.push('/builder')}
                  />
                </Message>
              ) : (
                <ProductGrid
                  products={found && found.slice(0, limit)}
                  columns={isCompact ? undefined : isWide ? 3 : 2}
                />
              )}
              {found && found.length > limit ? (
                <Button
                  tone="secondary"
                  label="Show more"
                  onPress={() => setLimit(limit + PAGE_SIZE)}
                  style={styles.more}
                />
              ) : null}
            </>
          )}
        </View>
      </Container>
    </Page>
  );
}

const styles = StyleSheet.create({
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.xl,
    paddingTop: space.xxl,
    paddingBottom: space.xl,
  },
  topCompact: { paddingTop: space.lg, paddingBottom: space.md },
  search: { width: 360 },
  columns: { flexDirection: 'row', gap: space.xxl },
  side: { width: 250 },
  results: { flex: 1, minWidth: 0 },
  bar: { gap: 12, paddingTop: space.md },
  kinds: { flexGrow: 0 },
  kindsInner: { gap: 8, paddingRight: space.md },
  toggle: { alignSelf: 'stretch' },
  panel: { paddingTop: space.lg },
  count: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 56,
  },
  more: { alignSelf: 'center', marginTop: space.xl },
});
