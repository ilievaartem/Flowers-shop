import type { IconName } from '@/ui/Icon';

export const tabs = [
  { href: '/', label: 'Home', icon: 'home' },
  { href: '/shop', label: 'Shop', icon: 'search' },
  { href: '/builder', label: 'Create', icon: 'plus-circle' },
  { href: '/favorites', label: 'Saved', icon: 'heart' },
  { href: '/account', label: 'Account', icon: 'user' },
] as const satisfies readonly { href: string; label: string; icon: IconName }[];

export function isActive(pathname: string, href: string): boolean {
  const path = href.split('?')[0]!;
  return path === '/' ? pathname === '/' : pathname === path || pathname.startsWith(`${path}/`);
}

/** Screens that own the bottom edge of the phone with their own action bar. */
export const hidesTabs = (pathname: string): boolean =>
  ['/builder', '/checkout', '/sign-in'].some((p) => isActive(pathname, p));
