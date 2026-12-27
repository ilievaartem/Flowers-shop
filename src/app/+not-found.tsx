import { useRouter } from 'expo-router';
import { Page } from '@/shell/Page';
import { Button } from '@/ui/Button';
import { Message } from '@/ui/Message';

export default function NotFound() {
  const router = useRouter();
  return (
    <Page title="Page not found">
      <Message
        title="Nothing grows here"
        body="The page may have moved, or the link was cut short."
      >
        <Button label="Go to the shop" onPress={() => router.replace('/shop')} />
        <Button tone="secondary" label="Home" onPress={() => router.replace('/')} />
      </Message>
    </Page>
  );
}
