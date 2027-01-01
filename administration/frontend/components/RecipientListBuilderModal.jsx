import { useState } from 'react'
import { FileText, Users, UserPlus, Sparkles, Check } from 'lucide-react'
import Modal from '../../../shared-features/frontend/components/Modal.jsx'
import Button from '../../../shared-features/frontend/components/Button.jsx'

const SOURCES = [
  { id: 'SUBMISSIONS', label: 'Form Applicants', icon: FileText, desc: 'Target from recruitment or workshop forms' },
  { id: 'MEMBERS', label: 'Club Members', icon: Users, desc: 'Target active official AUSTRC members' },
  { id: 'MANUAL', label: 'Manual / Paste', icon: UserPlus, desc: 'Paste or type custom email addresses' },
]

const SUBMISSION_STATUSES = ['SELECTED', 'SHORTLISTED', 'UNDER_REVIEW', 'SUBMITTED', 'REJECTED']

export default function RecipientListBuilderModal({
  isOpen,
  onClose,
  forms = [],
  onAddRecipients,
  isSubmitting = false,
}) {
  const [activeTab, setActiveTab] = useState('SUBMISSIONS')

  // Form Submissions Targeting state
  const [submissionStatus, setSubmissionStatus] = useState('SELECTED')
  const [selectedFormId, setSelectedFormId] = useState('ALL')

  // Manual input state
  const [rawEmails, setRawEmails] = useState('')
  const [manualName, setManualName] = useState('')
  const [manualEmail, setManualEmail] = useState('')
  const [validationError, setValidationError] = useState('')

  const handleGenerate = (e) => {
    e.preventDefault()
    setValidationError('')

    if (activeTab === 'SUBMISSIONS') {
      const payload = {
        source: 'SUBMISSIONS',
        submissionStatus,
      }
      if (selectedFormId && selectedFormId !== 'ALL') {
        payload.formId = Number(selectedFormId)
      }
      onAddRecipients(payload)
    } else if (activeTab === 'MEMBERS') {
      onAddRecipients({
        source: 'MEMBERS',
        memberStatus: 'ACTIVE',
      })
    } else if (activeTab === 'MANUAL') {
      const recipientList = []
      if (manualEmail.trim()) {
        recipientList.push({
          name: manualName.trim(),
          email: manualEmail.trim().toLowerCase(),
        })
      }
      if (rawEmails.trim()) {
        const lines = rawEmails.split(/[\n,;]+/)
        lines.forEach((line) => {
          const email = line.trim().toLowerCase()
          if (email && email.includes('@')) {
            recipientList.push({ name: '', email })
          }
        })
      }

      if (recipientList.length === 0) {
        setValidationError('Please enter at least one valid email address.')
        return
      }
      onAddRecipients({
        source: 'MANUAL',
        recipients: recipientList,
      })
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Target Audience & List Builder">
      <form onSubmit={handleGenerate} className="space-y-5">
        {/* Source Navigation Tabs */}
        <div className="grid grid-cols-3 gap-2">
          {SOURCES.map((tab) => {
            const Icon = tab.icon
            const isSelected = activeTab === tab.id
            return (
              <button
                type="button"
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id)
                  setValidationError('')
                }}
                className={`flex flex-col items-center justify-center gap-1.5 p-3 rounded-md border text-center transition ${
                  isSelected
                    ? 'border-brand-400 bg-brand-500/15 text-ink shadow-glow'
                    : 'border-edge bg-surface-1 text-subtle hover:border-edge-strong hover:bg-surface-hover hover:text-ink'
                }`}
              >
                <Icon size={16} className={isSelected ? 'text-brand-300' : 'text-subtle'} />
                <span className="text-xs font-medium">{tab.label}</span>
              </button>
            )
          })}
        </div>

        {/* Tab 1: Form Submissions */}
        {activeTab === 'SUBMISSIONS' && (
          <div className="space-y-4 rounded-lg border border-edge bg-surface-1 p-4">
            <div>
              <label className="block text-xs font-mono uppercase text-ink mb-1.5">
                Target Form
              </label>
              <select
                value={selectedFormId}
                onChange={(e) => setSelectedFormId(e.target.value)}
                className="w-full rounded-md border border-edge bg-surface-2 px-3 py-2 text-xs text-ink focus:border-brand-500 focus:outline-none"
              >
                <option value="ALL">All Forms</option>
                {forms.map((f) => (
                  <option key={f.form_id} value={f.form_id}>
                    {f.form_name} ({f.form_type})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-mono uppercase text-ink mb-1.5">
                Target Applicant Status
              </label>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {SUBMISSION_STATUSES.map((st) => (
                  <button
                    type="button"
                    key={st}
                    onClick={() => setSubmissionStatus(st)}
                    className={`rounded-md border py-2 text-xs font-mono transition ${
                      submissionStatus === st
                        ? 'border-brand-400 bg-brand-500/20 text-brand-300 font-bold'
                        : 'border-edge bg-surface-2 text-subtle hover:text-ink'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            <p className="text-[11px] text-subtle italic">
              * Generates an individual recipient record for every applicant matching this status. Duplicate emails are automatically skipped by schema constraint.
            </p>
          </div>
        )}

        {/* Tab 2: Club Members */}
        {activeTab === 'MEMBERS' && (
          <div className="rounded-lg border border-edge bg-surface-1 p-4 space-y-3">
            <h4 className="text-xs font-mono uppercase text-ink">AUSTRC Club Roster Targeting</h4>
            <p className="text-xs text-muted leading-relaxed">
              Target all verified club members registered in the central membership directory (`core_members`).
            </p>
            <div className="rounded-md border border-edge-subtle bg-surface-2 p-3 text-xs text-subtle space-y-1">
              <div className="flex items-center gap-1.5 text-brand-400 font-mono">
                <Check size={14} /> Filter: Status = ACTIVE
              </div>
              <div>Snapshot Name & Primary Email will be populated into campaign recipients.</div>
            </div>
          </div>
        )}

        {/* Tab 3: Manual Add / Paste */}
        {activeTab === 'MANUAL' && (
          <div className="space-y-3 rounded-lg border border-edge bg-surface-1 p-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-mono text-subtle mb-1">Recipient Name</label>
                <input
                  type="text"
                  value={manualName}
                  onChange={(e) => setManualName(e.target.value)}
                  placeholder="e.g. Samiul Haque"
                  className="w-full rounded-md border border-edge bg-surface-2 px-3 py-1.5 text-xs text-ink focus:border-brand-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-mono text-subtle mb-1">Recipient Email</label>
                <input
                  type="email"
                  value={manualEmail}
                  onChange={(e) => setManualEmail(e.target.value)}
                  placeholder="e.g. samiul@aust.edu"
                  className="w-full rounded-md border border-edge bg-surface-2 px-3 py-1.5 text-xs text-ink focus:border-brand-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-mono text-subtle mb-1">
                Or Paste Bulk Emails (Comma or Newline separated)
              </label>
              <textarea
                rows={3}
                value={rawEmails}
                onChange={(e) => setRawEmails(e.target.value)}
                placeholder="john@aust.edu, jane@aust.edu&#10;member3@gmail.com"
                className="w-full rounded-md border border-edge bg-surface-2 px-3 py-1.5 text-xs text-ink placeholder:text-subtle focus:border-brand-500 focus:outline-none"
              />
            </div>

            {validationError && (
              <p className="text-xs text-danger">{validationError}</p>
            )}
          </div>
        )}

        {/* Action Button */}
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" size="sm" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" size="md" loading={isSubmitting} type="submit">
            <Sparkles size={15} />
            Generate & Populate Recipients
          </Button>
        </div>
      </form>
    </Modal>
  )
}
