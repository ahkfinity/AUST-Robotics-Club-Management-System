import { CheckCircle2, XCircle, AlertTriangle, Clock } from 'lucide-react'
import Modal from '../../../shared-features/frontend/components/Modal.jsx'
import Button from '../../../shared-features/frontend/components/Button.jsx'
import Badge from '../../../shared-features/frontend/components/Badge.jsx'

const STATUS_OPTIONS = [
  { id: 'PENDING', label: 'Pending', icon: Clock, variant: 'neutral' },
  { id: 'SENT', label: 'Mark as Sent', icon: CheckCircle2, variant: 'success' },
  { id: 'FAILED', label: 'Mark as Failed', icon: XCircle, variant: 'danger' },
  { id: 'BOUNCED', label: 'Mark as Bounced', icon: AlertTriangle, variant: 'warning' }
]

export default function RecipientStatusModal({ isOpen, onClose, recipient, onUpdateStatus, isUpdating = false }) {
  if (!recipient) return null

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Recipient: ${recipient.recipient_name || recipient.recipient_email}`}>
      <div className="space-y-4">
        {/* Info Snapshot */}
        <div className="rounded-md border border-edge bg-surface-1 p-3 text-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-subtle font-mono">Current Status:</span>
            <Badge
              variant={
                recipient.status === 'SENT'
                  ? 'success'
                  : recipient.status === 'BOUNCED'
                  ? 'warning'
                  : recipient.status === 'FAILED'
                  ? 'danger'
                  : 'neutral'
              }
              dot
            >
              {recipient.status}
            </Badge>
          </div>
          <div>
            <span className="text-subtle font-mono">Email: </span>
            <span className="text-ink font-medium">{recipient.recipient_email}</span>
          </div>
          <div>
            <span className="text-subtle font-mono">Target Source: </span>
            <span className="text-muted">{recipient.source_type}</span>
          </div>
          {recipient.message_id && (
            <div>
              <span className="text-subtle font-mono">Linked Message ID: </span>
              <span className="text-brand-400 font-mono">{recipient.message_id}</span>
            </div>
          )}
        </div>

        {/* Status Actions */}
        <div>
          <label className="block text-xs font-mono uppercase text-ink mb-2">
            Update Recipient Status
          </label>
          <div className="grid grid-cols-2 gap-2">
            {STATUS_OPTIONS.map((opt) => {
              const Icon = opt.icon
              const isCurrent = recipient.status === opt.id
              return (
                <button
                  type="button"
                  key={opt.id}
                  disabled={isCurrent || isUpdating}
                  onClick={() => onUpdateStatus(recipient.campaign_recipient_id, opt.id)}
                  className={`flex items-center gap-2 p-2.5 rounded-md border text-xs font-medium transition ${
                    isCurrent
                      ? 'border-edge-subtle bg-surface-1 text-disabled opacity-60 cursor-not-allowed'
                      : 'border-edge bg-surface-2 text-ink hover:border-brand-500 hover:bg-surface-hover'
                  }`}
                >
                  <Icon size={14} />
                  <span>{opt.label}</span>
                </button>
              )
            })}
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <Button variant="ghost" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </Modal>
  )
}