import { useState } from 'react'
import { CheckCircle2, XCircle, Clock, Award, Send } from 'lucide-react'
import Button from '../../../shared-features/frontend/components/Button.jsx'

const DECISIONS = [
  { id: 'UNDER_REVIEW', label: 'Under Review', icon: Clock, color: 'text-warning' },
  { id: 'SHORTLISTED', label: 'Shortlist', icon: Award, color: 'text-info' },
  { id: 'SELECTED', label: 'Select Applicant', icon: CheckCircle2, color: 'text-brand-400' },
  { id: 'REJECTED', label: 'Reject', icon: XCircle, color: 'text-danger' }
]

export default function ReviewDecisionControls({ onSubmit, isSubmitting = false }) {
  const [selectedDecision, setSelectedDecision] = useState('UNDER_REVIEW')
  const [remarks, setRemarks] = useState('')
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!remarks.trim()) {
      setError('Please provide reviewer remarks before submitting.')
      return
    }
    setError('')
    onSubmit({
      selectionStatus: selectedDecision,
      remarks: remarks.trim(),
      reason: reason.trim() || remarks.trim()
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-lg border border-edge bg-surface-1 p-4">
      <div>
        <label className="block text-xs font-mono uppercase tracking-wider text-ink mb-2">
          Select Review Decision
        </label>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {DECISIONS.map((dec) => {
            const Icon = dec.icon
            const isSelected = selectedDecision === dec.id
            return (
              <button
                type="button"
                key={dec.id}
                onClick={() => setSelectedDecision(dec.id)}
                className={`flex flex-col items-center justify-center gap-1.5 p-3 rounded-md border text-xs font-medium transition duration-fast ${
                  isSelected
                    ? 'border-brand-400 bg-brand-500/15 text-ink shadow-glow'
                    : 'border-edge bg-surface-2 text-muted hover:border-edge-strong hover:bg-surface-hover'
                }`}
              >
                <Icon size={16} className={isSelected ? 'text-brand-300' : dec.color} />
                <span>{dec.label}</span>
              </button>
            )
          })}
        </div>
      </div>

      <div>
        <label htmlFor="remarks" className="block text-xs font-mono uppercase tracking-wider text-ink mb-1.5">
          Reviewer Remarks <span className="text-danger">*</span>
        </label>
        <textarea
          id="remarks"
          rows={3}
          value={remarks}
          onChange={(e) => setRemarks(e.target.value)}
          placeholder="Enter official evaluation notes, interview feedback, or remarks..."
          className="w-full rounded-md border border-edge bg-surface-2 px-3 py-2 text-sm text-ink placeholder:text-subtle focus:border-brand-500 focus:outline-none"
        />
        {error && <p className="text-xs text-danger mt-1">{error}</p>}
      </div>

      <div>
        <label htmlFor="reason" className="block text-xs font-mono uppercase tracking-wider text-subtle mb-1">
          Status Transition Reason (Optional for audit history)
        </label>
        <input
          id="reason"
          type="text"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="e.g. Cleared Round 1, selected for Autonomous hardware track"
          className="w-full rounded-md border border-edge bg-surface-2 px-3 py-1.5 text-xs text-ink placeholder:text-subtle focus:border-brand-500 focus:outline-none"
        />
      </div>

      <div className="flex justify-end pt-2">
        <Button variant="primary" size="md" loading={isSubmitting} type="submit">
          <Send size={15} />
          Record Decision & Update Status
        </Button>
      </div>
    </form>
  )
}