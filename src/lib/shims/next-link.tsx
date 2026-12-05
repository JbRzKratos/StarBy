import * as React from 'react';

export interface LinkProps extends Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  href: string | { pathname?: string; query?: Record<string, string> };
  prefetch?: boolean;
  replace?: boolean;
  scroll?: boolean;
}

export default function Link({
  href,
  prefetch: _prefetch,
  replace: _replace,
  scroll: _scroll,
  children,
  ...rest
}: LinkProps) {
  const url =
    typeof href === 'string'
      ? href
      : `${href.pathname || '/'}${
          href.query ? `?${new URLSearchParams(href.query).toString()}` : ''
        }`;

  return (
    <a href={url} {...rest}>
      {children}
    </a>
  );
}
