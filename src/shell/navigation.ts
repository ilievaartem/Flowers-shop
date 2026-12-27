import type { IconName } from '@/ui/Icon';

export const tabs = [
  { href: '/', label: 'Home', icon: 'home' },
  { href: '/shop', label: 'Shop', icon: 'search' },
  { href: '/builder', label: 'Create', icon: 'plus-circle' },
  { href: '/favorites', label: 'Saved', icon: 'heart' },
  { href: '/account', label: 'Account', icon: 'user' },
] as const satisfies readonly { href: string; label: string; icon: IconName }[];

export function isActive(pathname: string, href: string): boolean {
  // Product pages live outside /shop so that static hosts never confuse /shop with a folder.
  if (href === '/shop' && pathname.startsWith('/flowers/')) return true;
  const path = href.split('?')[0]!;
  return path === '/' ? pathname === '/' : pathname === path || pathname.startsWith(`${path}/`);
}

/** Screens that own the bottom edge of the phone with their own action bar. */
export const hidesTabs = (pathname: string): boolean =>
  ['/builder', '/checkout'].some((p) => isActive(pathname, p));
