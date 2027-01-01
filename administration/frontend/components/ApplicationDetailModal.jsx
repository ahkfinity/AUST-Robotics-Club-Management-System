import { Mail, Calendar, FileText, UserCheck } from 'lucide-react'
import Modal from '../../../shared-features/frontend/components/Modal.jsx'
import Badge from '../../../shared-features/frontend/components/Badge.jsx'
import StatusTimeline from './StatusTimeline.jsx'
import ReviewDecisionControls from './ReviewDecisionControls.jsx'

export default function ApplicationDetailModal({
  isOpen,
  onClose,
  application,
  onSubmitReview,
  isSubmitting = false
}) {
  if (!application) return null

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Application: ${application.submission_number}`}>
      <div className="max-h-[75vh] overflow-y-auto space-y-6 pr-1">
        {/* Applicant Profile Snapshot */}
        <div className="rounded-lg border border-edge bg-surface-1 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-edge-subtle pb-3">
            <div>
              <h3 className="text-base font-semibold text-ink">{application.applicant_name_snapshot}</h3>
              <p className="text-xs text-subtle flex items-center gap-1.5 mt-0.5">
                <Mail size={13} /> {application.applicant_email_snapshot}
              </p>
            </div>
            <Badge
              variant={
                application.status === 'SELECTED'
                  ? 'success'
                  : application.status === 'REJECTED'
                  ? 'danger'
                  : application.status === 'SHORTLISTED'
                  ? 'info'
                  : 'warning'
              }
              dot
            >
              {application.status}
            </Badge>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-muted">
            <div className="flex items-center gap-1.5">
              <FileText size={13} className="text-brand-400" />
              <span>Form: {application.form_name}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Calendar size={13} className="text-brand-400" />
              <span>
                Submitted:{' '}
                {application.submitted_at
                  ? new Date(application.submitted_at).toLocaleDateString()
                  : '—'}
              </span>
            </div>
          </div>
        </div>

        {/* Dynamic Form Answers */}
        <div className="space-y-3">
          <h4 className="text-xs font-mono uppercase tracking-wider text-ink flex items-center gap-2">
            <UserCheck size={14} className="text-brand-400" />
            Applicant Responses
          </h4>
          <div className="space-y-2 rounded-lg border border-edge bg-surface-1 p-4">
            {application.answers && application.answers.length > 0 ? (
              application.answers.map((ans, idx) => (
                <div key={ans.answer_id || idx} className="border-b border-edge-subtle pb-2.5 last:border-0 last:pb-0">
                  <p className="text-xs font-mono text-subtle mb-1">{ans.field_label}</p>
                  <p className="text-sm text-ink leading-relaxed whitespace-pre-wrap">{ans.value || '—'}</p>
                </div>
              ))
            ) : (
              <p className="text-xs text-subtle italic">No dynamic form answers recorded for this submission.</p>
            )}
          </div>
        </div>

        {/* Decision Controls Panel */}
        <div>
          <h4 className="text-xs font-mono uppercase tracking-wider text-ink mb-2">Reviewer Action</h4>
          <ReviewDecisionControls onSubmit={onSubmitReview} isSubmitting={isSubmitting} />
        </div>

        {/* Status History & Previous Reviews Timeline */}
        <div className="pt-2">
          <StatusTimeline history={application.history} reviews={application.reviews} />
        </div>
      </div>
    </Modal>
  )
}