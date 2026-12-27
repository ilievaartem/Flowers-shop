import { messageOf } from '@/lib/errors';
import { Button } from './Button';
import { Message } from './Message';

export function QueryError({
  title,
  error,
  retry,
}: {
  title: string;
  error: unknown;
  retry: () => void;
}) {
  return (
    <Message role="alert" title={title} body={messageOf(error)}>
      <Button label="Try again" onPress={retry} />
    </Message>
  );
}
