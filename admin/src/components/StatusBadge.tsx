export function StatusBadge({
  status,
  variant,
}: {
  status: string;
  variant?: 'default' | 'success' | 'pending' | 'info' | 'danger';
}) {
  const resolvedVariant =
    variant ||
    (status.toLowerCase().includes('delivered') ||
    status.toLowerCase().includes('paid') ||
    status.toLowerCase().includes('completed') ||
    status.toLowerCase().includes('active')
      ? 'success'
      : status.toLowerCase().includes('pending') ||
          status.toLowerCase().includes('processing') ||
          status.toLowerCase().includes('placed')
        ? 'pending'
        : status.toLowerCase().includes('shipped')
          ? 'info'
          : status.toLowerCase().includes('cancelled') ||
              status.toLowerCase().includes('failed') ||
              status.toLowerCase().includes('refunded')
            ? 'danger'
            : 'default');

  const variantClasses = {
    success: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    pending: 'bg-[#ED9518]/10 text-[#ED9518] border-[#ED9518]/20',
    info: 'bg-[#3B5EFF]/10 text-[#3B5EFF] border-[#3B5EFF]/20',
    danger: 'bg-red-500/10 text-red-400 border-red-500/20',
    default: 'bg-white/10 text-[#D4D0C8] border-white/15',
  };

  return (
    <span
      className={`inline-flex items-center font-mono text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-sm border ${variantClasses[resolvedVariant]}`}
    >
      {status.replace(/_/g, ' ')}
    </span>
  );
}
