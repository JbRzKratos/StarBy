import * as React from 'react';
import { CustomerRequestView } from './customer-request-view';
import { BulkOrderLanding } from './bulk-order-landing';

export function BulkRequestViewClient() {
  const [requestId, setRequestId] = React.useState<string | null>(null);
  const [checked, setChecked] = React.useState(false);

  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    let id = params.get('id') || params.get('requestId');
    if (!id) {
      const m = window.location.pathname.match(/\/bulk-orders\/request\/([^/?#]+)/);
      if (m?.[1]) id = decodeURIComponent(m[1]);
    }
    setRequestId(id ? id.trim() : null);
    setChecked(true);
  }, []);

  if (!checked) {
    return <div className="min-h-screen bg-[#0A0A0A] pt-36 text-center font-mono text-xs text-ash">Loading request...</div>;
  }

  if (requestId) {
    return (
      <main className="min-h-screen bg-[#0A0A0A]">
        <CustomerRequestView requestId={requestId} />
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#0A0A0A] pt-28 pb-24">
      <BulkOrderLanding />
    </main>
  );
}
