import { Page } from '@/shell/Page';
import { Button } from '@/ui/Button';
import { Message } from '@/ui/Message';

export default function NotFound() {
  return (
    <Page title="Page not found">
      <Message
        level={1}
        title="Nothing grows here"
        body="The page may have moved, or the link was cut short."
      >
        <Button label="Go to the shop" href="/shop" />
        <Button tone="secondary" label="Home" href="/" />
      </Message>
    </Page>
  );
}
