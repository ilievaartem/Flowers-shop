import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

/** One drawn stem: a lit edge, a body and a shaded edge. */
export const StemBar = memo(function StemBar({ color }: { color: string }) {
  return (
    <View style={[styles.bar, { backgroundColor: color }]}>
      <View style={styles.light} />
      <View style={styles.dark} />
    </View>
  );
});

const styles = StyleSheet.create({
  bar: { flex: 1, flexDirection: 'row', justifyContent: 'space-between' },
  light: { width: '28%', backgroundColor: 'rgba(255,255,240,0.28)' },
  dark: { width: '34%', backgroundColor: 'rgba(20,24,8,0.3)' },
});
