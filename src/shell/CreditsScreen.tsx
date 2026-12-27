import { Linking, StyleSheet, View } from 'react-native';
import credits from '@/features/catalog/seed/credits.json';
import { colors, space } from '@/theme/tokens';
import { Container } from '@/ui/Container';
import { TextLink } from '@/ui/Link';
import { Text } from '@/ui/Text';
import { Page } from './Page';

export function CreditsScreen() {
  return (
    <Page title="Photo credits">
      <Container maxWidth={860} style={{ paddingTop: space.xl, gap: space.xl }}>
        <View style={{ gap: 10 }}>
          <Text variant="title" level={1}>
            Photo credits
          </Text>
          <Text color="inkSoft">
            Every flower here was photographed by someone generous enough to share it. Some pictures
            were cut out, cropped or color-adjusted for the shop.
          </Text>
        </View>
        <View role="list">
          {credits.map((c) => (
            <View key={c.used} role="listitem" style={styles.row}>
              <Text variant="label" style={styles.used}>
                {c.used}
              </Text>
              <View style={{ flex: 1, minWidth: 220 }}>
                <TextLink
                  href={c.url as `https://${string}`}
                  target="_blank"
                  rel="noreferrer"
                  onPress={(e) => {
                    if (process.env.EXPO_OS === 'web') return;
                    e.preventDefault();
                    void Linking.openURL(c.url);
                  }}
                >
                  {c.title}
                </TextLink>
                <Text variant="small" color="inkSoft">
                  {c.author}, {c.license}
                  {c.changed ? ', edited' : ''}
                </Text>
              </View>
            </View>
          ))}
        </View>
      </Container>
    </Page>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.sm,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  used: { width: 200 },
});
