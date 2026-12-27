import type { ErrorBoundaryProps } from 'expo-router';
import { View } from 'react-native';
import { colors } from '@/theme/tokens';
import { QueryError } from '@/ui/QueryError';

export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  return (
    <View style={{ flex: 1, justifyContent: 'center', backgroundColor: colors.paper }}>
      <QueryError title="This page did not open" error={error} retry={() => void retry()} />
    </View>
  );
}
