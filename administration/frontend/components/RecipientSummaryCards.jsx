import { Mail, Clock, CheckCircle2, AlertTriangle, XCircle, TrendingUp } from 'lucide-react'

export default function RecipientSummaryCards({ summary = {} }) {
  const { total = 0, pending = 0, sent = 0, failed = 0, bounced = 0 } = summary
  const deliveryRate = total > 0 ? Math.round((sent / total) * 100) : 0

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      {/* Total */}
      <div className="rounded-md border border-edge bg-surface-1 p-3">
        <div className="flex items-center justify-between text-subtle text-[11px] font-mono uppercase">
          <span>Targeted</span>
          <Mail size={13} />
        </div>
        <p className="text-xl font-bold text-ink mt-1.5">{total}</p>
      </div>

      {/* Pending */}
      <div className="rounded-md border border-edge bg-surface-1 p-3">
        <div className="flex items-center justify-between text-subtle text-[11px] font-mono uppercase">
          <span>Pending</span>
          <Clock size={13} />
        </div>
        <p className="text-xl font-bold text-ink mt-1.5">{pending}</p>
      </div>

      {/* Sent */}
      <div className="rounded-md border border-brand-500/20 bg-surface-1 p-3">
        <div className="flex items-center justify-between text-brand-400 text-[11px] font-mono uppercase">
          <span>Sent</span>
          <CheckCircle2 size={13} />
        </div>
        <p className="text-xl font-bold text-brand-400 mt-1.5">{sent}</p>
      </div>

      {/* Failed */}
      <div className="rounded-md border border-edge bg-surface-1 p-3">
        <div className="flex items-center justify-between text-danger text-[11px] font-mono uppercase">
          <span>Failed</span>
          <XCircle size={13} />
        </div>
        <p className="text-xl font-bold text-danger mt-1.5">{failed}</p>
      </div>

      {/* Bounced */}
      <div className="rounded-md border border-edge bg-surface-1 p-3">
        <div className="flex items-center justify-between text-warning text-[11px] font-mono uppercase">
          <span>Bounced</span>
          <AlertTriangle size={13} />
        </div>
        <p className="text-xl font-bold text-warning mt-1.5">{bounced}</p>
      </div>

      {/* Delivery Rate */}
      <div className="rounded-md border border-edge bg-surface-1 p-3">
        <div className="flex items-center justify-between text-subtle text-[11px] font-mono uppercase">
          <span>Delivery Rate</span>
          <TrendingUp size={13} />
        </div>
        <p className="text-xl font-bold text-ink mt-1.5">{deliveryRate}%</p>
      </div>
    </div>
  )
}