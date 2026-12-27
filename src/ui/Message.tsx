import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { space } from '@/theme/tokens';
import { Text } from './Text';

type Props = {
  title: string;
  body?: string;
  children?: ReactNode;
  art?: ReactNode;
  role?: 'alert' | 'status';
  /** Use 1 when the message is the whole page. */
  level?: 1 | 2;
};

/** Shared layout for empty, error and success states. */
export function Message({ title, body, children, art, role, level = 2 }: Props) {
  return (
    <View style={styles.wrap} role={role}>
      {art}
      <Text variant="heading" align="center" level={level}>
        {title}
      </Text>
      {body ? (
        <Text color="inkSoft" align="center" style={styles.body}>
          {body}
        </Text>
      ) : null}
      {children ? <View style={styles.actions}>{children}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    paddingVertical: space.xxl,
    paddingHorizontal: space.md,
    gap: space.md,
  },
  body: { maxWidth: 440 },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 12,
    marginTop: space.sm,
  },
});
