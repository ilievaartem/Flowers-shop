import { useIsFocused } from 'expo-router';
import type { ReactNode } from 'react';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';
import { colors, space } from '@/theme/tokens';
import { useBreakpoint } from '@/theme/useBreakpoint';
import { Footer } from './Footer';
import { Header } from './Header';

type Props = {
  title: string;
  description?: string;
  children: ReactNode;
  /** For screens that manage their own height, such as the bouquet builder. */
  fixed?: boolean;
};

/**
 * React moves these tags into the document head, in the static HTML too.
 * Covered screens stay mounted in the stack, so only the focused one may set them.
 */
export function PageHead({ title, description }: Pick<Props, 'title' | 'description'>) {
  const focused = useIsFocused();
  if (Platform.OS !== 'web' || !focused) return null;
  const full = title === 'Anthology' ? 'Anthology, flowers stem by stem' : `${title} · Anthology`;
  return (
    <>
      <title>{full}</title>
      <meta property="og:title" content={full} />
      {description ? <meta name="description" content={description} /> : null}
      {description ? <meta property="og:description" content={description} /> : null}
    </>
  );
}

export function Page({ title, description, children, fixed }: Props) {
  const { isCompact } = useBreakpoint();
  return (
    <View style={styles.page}>
      <PageHead title={title} description={description} />
      <Header />
      {fixed ? (
        <View role="main" style={styles.main}>
          {children}
        </View>
      ) : (
        <ScrollView
          style={styles.main}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <View role="main" style={styles.body}>
            {children}
          </View>
          {Platform.OS === 'web' || !isCompact ? <Footer /> : null}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.paper },
  main: { flex: 1, minHeight: 0 },
  content: { flexGrow: 1 },
  body: { flexGrow: 1, paddingBottom: space.xxl },
});
