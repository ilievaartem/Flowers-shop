import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSession } from '@/features/auth/store';
import { useCart } from '@/features/cart/store';
import { useStems } from '@/features/catalog/queries';
import { formatMoney } from '@/lib/money';
import { toast } from '@/lib/toast';
import { Page } from '@/shell/Page';
import { colors, radius, space } from '@/theme/tokens';
import { useBreakpoint } from '@/theme/useBreakpoint';
import { Button } from '@/ui/Button';
import { Container } from '@/ui/Container';
import { Grid } from '@/ui/Grid';
import { IconButton } from '@/ui/IconButton';
import { Message } from '@/ui/Message';
import { Skeleton } from '@/ui/Skeleton';
import { Text } from '@/ui/Text';
import type { StemMap } from './catalog';
import { checkDesign, emptyDesign } from './design';
import { priceBouquet } from './pricing';
import { useSavedBouquets } from './savedStore';
import { BouquetPreview } from './scene/BouquetPreview';
import { useBuilder } from './store';
import type { SavedBouquet } from './types';

export function SavedBouquetsScreen() {
  const router = useRouter();
  const { width, isCompact } = useBreakpoint();
  const ready = useSession((s) => s.ready);
  const bouquets = useSavedBouquets((s) => s.bouquets);
  const stems = useStems();
  const start = () => {
    useBuilder.getState().load(emptyDesign());
    router.push('/builder');
  };
  return (
    <Page title="Your bouquets">
      <Container style={{ paddingTop: space.xl, gap: space.xl }}>
        <View style={styles.head}>
          <Text variant="title" level={1}>
            Your bouquets
          </Text>
          {bouquets.length > 0 ? (
            <Button label="Start a new one" icon="plus" onPress={start} />
          ) : null}
        </View>
        {!ready || !stems.data ? (
          <Skeleton height={360} />
        ) : bouquets.length === 0 ? (
          <Message
            title="Nothing saved yet"
            body="Build a bouquet, press Save, and it will be here to edit or reorder."
          >
            <Button label="Make a bouquet" onPress={start} />
          </Message>
        ) : (
          <Grid columns={width < 560 ? 1 : isCompact ? 2 : 3} gap={24} rowGap={40}>
            {bouquets.map((b) => (
              <SavedTile key={b.id} bouquet={b} stems={stems.map} />
            ))}
          </Grid>
        )}
      </Container>
    </Page>
  );
}

function SavedTile({ bouquet, stems }: { bouquet: SavedBouquet; stems: StemMap }) {
  const router = useRouter();
  const { design, id } = bouquet;
  const missing = design.items.some((i) => !stems.has(i.stemId));
  const edit = () => {
    useBuilder.getState().load(design, { savedId: id });
    router.push('/builder');
  };
  const add = () => {
    if (missing || checkDesign(design, stems)) return edit();
    useCart.getState().addBouquet(design);
    toast(`${design.name} is in your bag`, {
      action: { label: 'View bag', onPress: () => router.push('/bag') },
    });
  };
  const remove = () => {
    useSavedBouquets.getState().remove(id);
    toast(`${design.name} deleted`, {
      action: { label: 'Undo', onPress: () => useSavedBouquets.getState().restore(bouquet) },
    });
  };
  return (
    <View style={{ gap: 14 }}>
      <View style={styles.plate}>
        <BouquetPreview design={design} stems={stems} width={250} />
      </View>
      <View style={styles.head}>
        <View style={{ flex: 1 }}>
          <Text variant="subheading" level={2}>
            {design.name}
          </Text>
          <Text variant="small" color="inkSoft">
            {design.items.length} stems, {formatMoney(priceBouquet(design, stems).totalCents)}
          </Text>
        </View>
        <IconButton icon="trash-2" label={`Delete ${design.name}`} onPress={remove} />
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button label="Add to bag" onPress={add} style={{ flex: 1 }} />
        <Button
          tone="secondary"
          label="Edit"
          aria-label={`Edit ${design.name}`}
          onPress={edit}
          style={{ flex: 1 }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  head: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  plate: {
    alignItems: 'center',
    paddingVertical: 20,
    borderRadius: radius.sm,
    backgroundColor: colors.mist,
  },
});
