import * as React from 'react';

export function usePathname(): string {
  const [pathname, setPathname] = React.useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/',
  );

  React.useEffect(() => {
    const update = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', update);
    return () => window.removeEventListener('popstate', update);
  }, []);

  return pathname;
}

export function useSearchParams(): URLSearchParams {
  const [search, setSearch] = React.useState<string>(() =>
    typeof window !== 'undefined' ? window.location.search : '',
  );

  React.useEffect(() => {
    const update = () => setSearch(window.location.search);
    window.addEventListener('popstate', update);
    return () => window.removeEventListener('popstate', update);
  }, []);

  return React.useMemo(() => new URLSearchParams(search), [search]);
}

export function useParams<T extends Record<string, string> = Record<string, string>>(): T {
  return {} as T;
}

export function useRouter() {
  return React.useMemo(
    () => ({
      push: (href: string, _opts?: { scroll?: boolean }) => {
        if (typeof window !== 'undefined') window.location.href = href;
      },
      replace: (href: string, _opts?: { scroll?: boolean }) => {
        if (typeof window !== 'undefined') {
          window.history.replaceState({}, '', href);
          window.dispatchEvent(new PopStateEvent('popstate'));
        }
      },
      prefetch: () => {},
      back: () => {
        if (typeof window !== 'undefined') window.history.back();
      },
      refresh: () => {
        if (typeof window !== 'undefined') window.location.reload();
      },
    }),
    [],
  );
}

export function redirect(url: string): never {
  if (typeof window !== 'undefined') window.location.href = url;
  throw new Error(`REDIRECT:${url}`);
}

export function notFound(): never {
  throw new Error('NOT_FOUND');
}
