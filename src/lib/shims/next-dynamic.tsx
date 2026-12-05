import * as React from 'react';

interface DynamicOptions {
  ssr?: boolean;
  loading?: () => React.ReactNode;
}

export default function dynamic<P extends object>(
  loader: () => Promise<{ default: React.ComponentType<P> } | React.ComponentType<P>>,
  options?: DynamicOptions,
): React.ComponentType<P> {
  const LazyComp = React.lazy(async () => {
    const mod = await loader();
    if (typeof mod === 'function') return { default: mod };
    return mod as { default: React.ComponentType<P> };
  });

  return function DynamicWrapper(props: P) {
    const fallback = options?.loading ? options.loading() : null;
    return (
      <React.Suspense fallback={fallback}>
        <LazyComp {...props} />
      </React.Suspense>
    );
  };
}
