import * as React from 'react';
import { resolveMediaUrl } from '@/lib/api';

export interface ImageProps extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  src: string | { src: string } | Record<string, never>;
  alt: string;
  fill?: boolean;
  priority?: boolean;
  quality?: number;
  unoptimized?: boolean;
  sizes?: string;
  placeholder?: string;
  blurDataURL?: string;
  width?: number | string;
  height?: number | string;
}

function resolveSrc(src: ImageProps['src']): string {
  if (typeof src === 'string') return resolveMediaUrl(src);
  if (src && typeof src === 'object' && 'src' in src && typeof src.src === 'string') {
    return resolveMediaUrl(src.src);
  }
  return '';
}

export function getImageProps({
  src,
  alt,
  fill: _fill,
  priority: _priority,
  quality: _quality,
  unoptimized: _unoptimized,
  sizes,
  placeholder: _placeholder,
  blurDataURL: _blurDataURL,
  ...rest
}: ImageProps) {
  const resolved = resolveSrc(src);
  return {
    props: {
      src: resolved,
      srcSet: resolved,
      alt,
      sizes,
      ...rest,
    },
  };
}

const Image = React.forwardRef<HTMLImageElement, ImageProps>(function Image(
  {
    src,
    alt,
    fill,
    priority,
    quality: _quality,
    unoptimized: _unoptimized,
    sizes,
    placeholder: _placeholder,
    blurDataURL: _blurDataURL,
    className = '',
    style,
    loading,
    width,
    height,
    ...rest
  },
  ref,
) {
  const resolved = resolveSrc(src);

  const fillStyles: React.CSSProperties | undefined = fill
    ? {
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        ...style,
      }
    : style;

  return (
    <img
      ref={ref}
      src={resolved}
      alt={alt}
      sizes={sizes}
      width={fill ? undefined : width}
      height={fill ? undefined : height}
      loading={priority ? 'eager' : loading || 'lazy'}
      className={className}
      style={fillStyles}
      {...rest}
    />
  );
});

export default Image;
