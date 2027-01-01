import { ArrowRight, CheckCircle2, Clock, History, User } from 'lucide-react'
import Badge from '../../../shared-features/frontend/components/Badge.jsx'

const STATUS_VARIANT = {
  SUBMITTED: 'neutral',
  UNDER_REVIEW: 'warning',
  SHORTLISTED: 'info',
  SELECTED: 'success',
  REJECTED: 'danger',
  WITHDRAWN: 'neutral'
}

function formatDate(isoDate) {
  if (!isoDate) return '—'
  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short'
  }).format(new Date(isoDate))
}

export default function StatusTimeline({ history = [], reviews = [] }) {
  return (
    <div className="space-y-6">
      {/* Status Transitions Audit Trail */}
      <div>
        <h4 className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-brand-400 mb-3">
          <History size={14} />
          Status Transition History (Never Overwritten)
        </h4>

        {history.length === 0 ? (
          <p className="text-xs text-subtle italic">No status transitions recorded yet.</p>
        ) : (
          <div className="relative pl-6 space-y-4 before:absolute before:bottom-2 before:left-[11px] before:top-2 before:w-[2px] before:bg-edge">
            {history.map((step, idx) => (
              <div key={step.application_status_history_id || idx} className="relative">
                {/* Dot marker */}
                <div className="absolute -left-6 top-1.5 size-3 rounded-full border-2 border-surface-2 bg-brand-500" />
                
                <div className="rounded-md border border-edge-subtle bg-surface-1 p-3 text-xs space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      {step.from_status ? (
                        <>
                          <Badge variant={STATUS_VARIANT[step.from_status] || 'neutral'}>
                            {step.from_status}
                          </Badge>
                          <ArrowRight size={12} className="text-subtle" />
                        </>
                      ) : null}
                      <Badge variant={STATUS_VARIANT[step.to_status] || 'neutral'}>
                        {step.to_status}
                      </Badge>
                    </div>
                    <span className="text-[11px] font-mono text-subtle flex items-center gap-1">
                      <Clock size={11} /> {formatDate(step.created_at)}
                    </span>
                  </div>

                  <p className="text-muted leading-relaxed">{step.reason || 'No remarks given.'}</p>
                  
                  <div className="text-[11px] text-subtle flex items-center gap-1 font-mono pt-1 border-t border-edge-subtle">
                    <User size={10} /> By: {step.changed_by_name || 'System / Reviewer'}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Reviewer Decisions and Remarks */}
      {reviews.length > 0 && (
        <div className="pt-4 border-t border-edge-subtle">
          <h4 className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-ink mb-3">
            <CheckCircle2 size={14} className="text-brand-400" />
            Recorded Review Decisions ({reviews.length})
          </h4>
          <div className="space-y-3">
            {reviews.map((rev) => (
              <div
                key={rev.application_review_id}
                className="rounded-md border border-edge bg-surface-2 p-3 text-xs space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <Badge variant={STATUS_VARIANT[rev.selection_status] || 'info'}>
                    {rev.selection_status}
                  </Badge>
                  <span className="font-mono text-[11px] text-subtle">
                    {formatDate(rev.reviewed_at)}
                  </span>
                </div>
                <p className="text-muted italic">"{rev.remarks}"</p>
                <div className="text-[11px] text-subtle font-mono">
                  Reviewer: {rev.reviewer_name || 'Authorized Member'}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}