import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';
import { stemImage } from '@/features/catalog/images';
import { formatMoney } from '@/lib/money';
import { colors } from '@/theme/tokens';
import { Field } from '@/ui/Field';
import { Stepper } from '@/ui/Stepper';
import { Text } from '@/ui/Text';
import type { StemMap } from '../catalog';
import { MAX_NAME, MAX_NOTE, MAX_STEMS } from '../design';
import { priceBouquet } from '../pricing';
import { useBuilder, useDesign } from '../store';

/** What is in the bouquet: quantities, name, note and how the price adds up. */
export function Contents({ stems }: { stems: StemMap }) {
  const design = useDesign();
  const { setQuantity, setName, setNote, select } = useBuilder.getState();
  const price = priceBouquet(design, stems);
  const room = MAX_STEMS - design.items.length;

  /** Step through the stems of one kind on the canvas, so any of them can be reached without a pointer. */
  const selectNext = (stemId: string) => {
    const own = design.items.filter((i) => i.stemId === stemId);
    const at = own.findIndex((i) => i.id === useBuilder.getState().selectedId);
    select(own[(at + 1) % own.length]?.id ?? null);
  };

  return (
    <View style={styles.stack}>
      <View>
        <Text variant="subheading" level={2}>
          In your bouquet
        </Text>
        {price.lines.length === 0 ? (
          <Text color="inkSoft" style={{ paddingTop: 6 }}>
            No stems yet.
          </Text>
        ) : (
          <View role="list">
            {price.lines.map((l) => (
              <View key={l.stemId} role="listitem" style={styles.line}>
                <Pressable
                  role="button"
                  aria-label={`Select a ${l.name} on the canvas`}
                  onPress={() => selectNext(l.stemId)}
                  style={styles.pick}
                >
                  <Image
                    source={stemImage(l.stemId).source}
                    alt=""
                    contentFit="contain"
                    style={styles.thumb}
                  />
                  <View style={{ flex: 1 }}>
                    <Text variant="label" numberOfLines={1}>
                      {l.name}
                    </Text>
                    <Text variant="small" color="inkSoft">
                      {formatMoney(l.totalCents)}
                    </Text>
                  </View>
                </Pressable>
                <Stepper
                  small
                  label={l.name}
                  value={l.quantity}
                  min={0}
                  max={l.quantity + room}
                  onChange={(q) => setQuantity(l.stemId, q, stems)}
                />
              </View>
            ))}
          </View>
        )}
      </View>
      <View style={{ gap: 16 }}>
        <Field label="Name" value={design.name} maxLength={MAX_NAME} onChangeText={setName} />
        <Field
          label="Card"
          optional
          multiline
          value={design.note}
          maxLength={MAX_NOTE}
          onChangeText={setNote}
          placeholder="What would you like to say?"
          hint={`${MAX_NOTE - design.note.length} characters left`}
        />
      </View>
      {price.totalCents > 0 ? (
        <View style={styles.sums}>
          <Sum
            label={`${design.items.length} ${design.items.length === 1 ? 'stem' : 'stems'}`}
            cents={price.stemsCents}
          />
          <Sum label="Wrapping" cents={price.wrapCents} />
          <Sum label="Ribbon" cents={price.ribbonCents} />
          <Sum label="Tying by hand" cents={price.tyingCents} />
        </View>
      ) : null}
    </View>
  );
}

function Sum({ label, cents }: { label: string; cents: number }) {
  return (
    <View style={styles.sum}>
      <Text variant="small" color="inkSoft">
        {label}
      </Text>
      <Text variant="small" style={{ fontVariant: ['tabular-nums'] }}>
        {cents === 0 ? 'Free' : formatMoney(cents)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 24 },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  pick: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 10 },
  thumb: { width: 38, height: 44 },
  sums: { gap: 4 },
  sum: { flexDirection: 'row', justifyContent: 'space-between' },
});
