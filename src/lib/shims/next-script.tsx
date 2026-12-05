import * as React from 'react';

export interface ScriptProps extends React.ScriptHTMLAttributes<HTMLScriptElement> {
  src?: string;
  strategy?: 'beforeInteractive' | 'afterInteractive' | 'lazyOnload' | 'worker';
  onLoad?: () => void;
  onReady?: () => void;
  onError?: () => void;
}

export default function Script({
  id,
  src,
  strategy: _strategy,
  onLoad,
  onReady,
  onError,
  dangerouslySetInnerHTML,
  children,
}: ScriptProps) {
  React.useEffect(() => {
    if (typeof document === 'undefined') return;
    if (id && document.getElementById(id)) {
      onReady?.();
      return;
    }

    const script = document.createElement('script');
    if (id) script.id = id;
    if (src) {
      script.src = src;
      script.async = true;
      script.onload = () => {
        onLoad?.();
        onReady?.();
      };
      script.onerror = () => onError?.();
    } else if (dangerouslySetInnerHTML?.__html) {
      script.text = String(dangerouslySetInnerHTML.__html);
    } else if (typeof children === 'string') {
      script.text = children;
    }
    document.body.appendChild(script);
    if (!src) {
      onLoad?.();
      onReady?.();
    }
  }, [id, src]);

  return null;
}
