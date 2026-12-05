import * as React from 'react';

type DeviceType = 'mobile' | 'desktop';
const DeviceContext = React.createContext<DeviceType | null>(null);

export function DeviceProvider({
  children,
  initialDevice = 'desktop',
}: {
  children: React.ReactNode;
  initialDevice?: DeviceType;
}) {
  const [device, setDevice] = React.useState<DeviceType>(initialDevice);

  React.useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    setDevice(mq.matches ? 'desktop' : 'mobile');
    const onChange = (e: MediaQueryListEvent) => setDevice(e.matches ? 'desktop' : 'mobile');
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return <DeviceContext.Provider value={device}>{children}</DeviceContext.Provider>;
}

export function useDevice(): DeviceType {
  const ctx = React.useContext(DeviceContext);
  const [localDevice, setLocalDevice] = React.useState<DeviceType>(() =>
    typeof window !== 'undefined' && !window.matchMedia('(min-width: 768px)').matches
      ? 'mobile'
      : 'desktop',
  );

  React.useEffect(() => {
    if (ctx !== null) return;
    const mq = window.matchMedia('(min-width: 768px)');
    setLocalDevice(mq.matches ? 'desktop' : 'mobile');
    const onChange = (e: MediaQueryListEvent) => setLocalDevice(e.matches ? 'desktop' : 'mobile');
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [ctx]);

  return ctx ?? localDevice;
}
