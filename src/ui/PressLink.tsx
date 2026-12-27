import { Link, type Href } from 'expo-router';
import { Pressable, type PressableProps } from 'react-native';

type FaceProps = Omit<PressableProps, 'style'> & { face?: PressableProps['style'] };

/** `Link asChild` flattens style functions into plain objects, so the style travels under another name. */
const Face = ({ face, ...rest }: FaceProps) => (
  <Pressable role="link" {...rest} {...{ style: face }} />
);

/** A pressable area that is a real link on the web. */
export function PressLink({ href, style, ...rest }: PressableProps & { href: Href }) {
  return (
    <Link href={href} asChild>
      <Face face={style} {...rest} />
    </Link>
  );
}
