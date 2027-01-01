import { useEffect, useState, useCallback } from 'react'
import { Mail, Plus, Search, RefreshCw, Trash2, Eye, CheckCircle2, AlertCircle } from 'lucide-react'
import DataTable from '../../../shared-features/frontend/components/DataTable.jsx'
import Badge from '../../../shared-features/frontend/components/Badge.jsx'
import Button from '../../../shared-features/frontend/components/Button.jsx'
import Loader from '../../../shared-features/frontend/components/Loader.jsx'
import RecipientSummaryCards from '../components/RecipientSummaryCards.jsx'
import RecipientListBuilderModal from '../components/RecipientListBuilderModal.jsx'
import RecipientStatusModal from '../components/RecipientStatusModal.jsx'
import { campaignRecipientService } from '../services/campaignRecipientService.js'

const STATUS_FILTERS = ['ALL', 'PENDING', 'SENT', 'FAILED', 'BOUNCED']

export default function BulkEmail() {
  const [loading, setLoading] = useState(true)
  const [campaigns, setCampaigns] = useState([])
  const [targetForms, setTargetForms] = useState([])
  const [selectedCampaignId, setSelectedCampaignId] = useState('')
  const [recipients, setRecipients] = useState([])
  const [summary, setSummary] = useState({})
  const [selectedStatus, setSelectedStatus] = useState('ALL')
  const [searchQuery, setSearchQuery] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')

  // Modals state
  const [isBuilderOpen, setIsBuilderOpen] = useState(false)
  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false)
  const [activeRecipient, setActiveRecipient] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [toastMessage, setToastMessage] = useState(null)
  const [errorMessage, setErrorMessage] = useState(null)

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchQuery), 300)
    return () => clearTimeout(timer)
  }, [searchQuery])

  // 1. Initial campaigns & forms load
  useEffect(() => {
    let cancelled = false
    async function init() {
      setErrorMessage(null)
      try {
        const [campRes, formsList] = await Promise.all([
          campaignRecipientService.getCampaigns(),
          campaignRecipientService.getTargetForms().catch(() => []),
        ])
        if (cancelled) return
        const list = campRes.campaigns || []
        setCampaigns(list)
        setTargetForms(formsList)
        if (list.length > 0) {
          setSelectedCampaignId(String(list[0].email_campaign_id))
        } else {
          setLoading(false)
        }
      } catch (err) {
        if (!cancelled) {
          setErrorMessage(err.message || 'Failed to load email campaigns.')
          setLoading(false)
        }
      }
    }
    init()
    return () => {
      cancelled = true
    }
  }, [])

  // 2. Load recipients when campaign, status filter, or search changes
  const loadRecipients = useCallback(async () => {
    if (!selectedCampaignId) return
    setLoading(true)
    setErrorMessage(null)
    try {
      const res = await campaignRecipientService.getRecipients(selectedCampaignId, {
        status: selectedStatus,
        search: debouncedSearch,
      })
      setRecipients(res.recipients || [])
      setSummary(res.summary || {})
    } catch (err) {
      setErrorMessage(err.message || 'Failed to load campaign recipients.')
      setRecipients([])
      setSummary({})
    } finally {
      setLoading(false)
    }
  }, [selectedCampaignId, selectedStatus, debouncedSearch])

  useEffect(() => {
    const timer = setTimeout(() => {
      loadRecipients()
    }, 0)
    return () => clearTimeout(timer)
  }, [loadRecipients])

  // Handle adding recipients from targeting modal
  const handleAddRecipients = async (targetPayload) => {
    if (!selectedCampaignId) return
    setIsSubmitting(true)
    setErrorMessage(null)
    try {
      const res = await campaignRecipientService.addRecipientsFromTarget(
        selectedCampaignId,
        targetPayload
      )
      setIsBuilderOpen(false)
      const skippedText =
        res.skippedDuplicates > 0 ? ` (${res.skippedDuplicates} duplicate(s) skipped)` : ''
      setToastMessage(`Added ${res.addedCount || 0} recipient(s) to campaign${skippedText}!`)
      await loadRecipients()
      setTimeout(() => setToastMessage(null), 5000)
    } catch (err) {
      setErrorMessage(err.message || 'Failed to generate recipient list.')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Handle status update
  const handleUpdateStatus = async (recipientId, nextStatus) => {
    if (!selectedCampaignId) return
    setIsSubmitting(true)
    setErrorMessage(null)
    try {
      await campaignRecipientService.updateRecipientStatus(
        selectedCampaignId,
        recipientId,
        nextStatus
      )
      setIsStatusModalOpen(false)
      setToastMessage(`Recipient status updated to ${nextStatus}.`)
      await loadRecipients()
      setTimeout(() => setToastMessage(null), 4000)
    } catch (err) {
      setErrorMessage(err.message || 'Failed to update recipient status.')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Handle remove recipient
  const handleRemoveRecipient = async (recipientId) => {
    if (!selectedCampaignId) return
    if (!window.confirm('Remove this recipient from the campaign list?')) return
    setErrorMessage(null)
    try {
      await campaignRecipientService.removeRecipient(selectedCampaignId, recipientId)
      await loadRecipients()
    } catch (err) {
      setErrorMessage(err.message || 'Failed to remove recipient.')
    }
  }

  const columns = [
    {
      key: 'recipient',
      header: 'Recipient Name & Email',
      render: (row) => (
        <div>
          <div className="font-medium text-ink">{row.recipient_name || '—'}</div>
          <div className="text-xs font-mono text-subtle">{row.recipient_email}</div>
        </div>
      ),
    },
    {
      key: 'source_type',
      header: 'Target Source',
      render: (row) => (
        <span className="text-xs text-muted font-mono">{row.source_type || 'Manual Entry'}</span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <Badge
          variant={
            row.status === 'SENT'
              ? 'success'
              : row.status === 'BOUNCED'
              ? 'warning'
              : row.status === 'FAILED'
              ? 'danger'
              : 'neutral'
          }
          dot
        >
          {row.status}
        </Badge>
      ),
    },
    {
      key: 'message_id',
      header: 'Message ID',
      render: (row) => (
        <span className="font-mono text-xs text-brand-400">
          {row.message_id ? `#${row.message_id}` : '—'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div className="flex items-center gap-1.5">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setActiveRecipient(row)
              setIsStatusModalOpen(true)
            }}
          >
            <Eye size={13} /> Update Status
          </Button>
          <button
            type="button"
            onClick={() => handleRemoveRecipient(row.campaign_recipient_id)}
            title="Remove from list"
            className="grid size-8 place-items-center rounded-sm text-subtle hover:bg-danger/15 hover:text-danger transition"
          >
            <Trash2 size={14} />
          </button>
        </div>
      ),
    },
  ]

  return (
    <section className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-edge-subtle pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-[0.15em] text-brand-400">
            <Mail size={14} />
            <span>Administration · Task 7b</span>
          </div>
          <h1 className="text-2xl font-bold text-ink mt-1">Bulk Email Recipients & Delivery</h1>
          <p className="text-sm text-subtle mt-0.5">
            Target campaign audiences, generate recipient lists, and monitor per-recipient status.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={loadRecipients} disabled={!selectedCampaignId}>
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsBuilderOpen(true)}
            disabled={!selectedCampaignId}
          >
            <Plus size={15} /> Add / Target Recipients
          </Button>
        </div>
      </div>

      {/* Error Alert */}
      {errorMessage && (
        <div className="flex items-center gap-2 rounded-md border border-danger/40 bg-danger/10 p-3 text-sm text-danger">
          <AlertCircle size={16} />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Toast Notification */}
      {toastMessage && (
        <div className="flex items-center gap-2 rounded-md border border-brand-500/40 bg-brand-500/15 p-3 text-sm text-brand-300 animate-fade-in">
          <CheckCircle2 size={16} />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Campaign Selector Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-edge bg-surface-1 p-3">
        <label className="text-xs font-mono uppercase text-subtle flex items-center gap-2">
          <span>Active Campaign:</span>
        </label>
        <select
          value={selectedCampaignId}
          onChange={(e) => setSelectedCampaignId(e.target.value)}
          disabled={campaigns.length === 0}
          className="rounded-md border border-edge bg-surface-2 px-3 py-1.5 text-xs font-medium text-ink focus:border-brand-500 focus:outline-none sm:w-96 disabled:opacity-60"
        >
          {campaigns.length === 0 ? (
            <option value="">No campaigns found</option>
          ) : (
            campaigns.map((c) => (
              <option key={c.email_campaign_id} value={c.email_campaign_id}>
                {c.campaign_name} ({c.campaign_type})
              </option>
            ))
          )}
        </select>
      </div>

      {/* KPI Metrics Cards */}
      <RecipientSummaryCards summary={summary} />

      {/* Filter and Search Bar */}
      <div className="flex flex-col gap-3 rounded-lg border border-edge bg-surface-1 p-4 md:flex-row md:items-center md:justify-between">
        {/* Status Filter Tabs */}
        <div className="flex flex-wrap gap-1.5">
          {STATUS_FILTERS.map((st) => (
            <button
              key={st}
              onClick={() => setSelectedStatus(st)}
              className={`rounded-full px-3 py-1 text-xs font-mono uppercase tracking-wider transition ${
                selectedStatus === st
                  ? 'bg-brand-500 text-black font-semibold'
                  : 'bg-surface-2 text-subtle hover:bg-surface-hover hover:text-ink'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative w-full md:w-72">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-subtle" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && setDebouncedSearch(searchQuery)}
            placeholder="Search name or email..."
            className="w-full rounded-md border border-edge bg-surface-2 pl-9 pr-3 py-1.5 text-xs text-ink placeholder:text-subtle focus:border-brand-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Recipients Data Table */}
      {loading ? (
        <div className="py-12 flex justify-center">
          <Loader label="Loading campaign recipients..." />
        </div>
      ) : (
        <DataTable
          columns={columns}
          rows={recipients}
          emptyMessage={
            campaigns.length === 0
              ? 'No email campaigns exist yet. Create a campaign first.'
              : 'No recipients found for this campaign with the selected filter.'
          }
        />
      )}

      {/* Target Builder Modal */}
      <RecipientListBuilderModal
        isOpen={isBuilderOpen}
        onClose={() => setIsBuilderOpen(false)}
        forms={targetForms}
        onAddRecipients={handleAddRecipients}
        isSubmitting={isSubmitting}
      />

      {/* Status Update Modal */}
      <RecipientStatusModal
        isOpen={isStatusModalOpen}
        onClose={() => setIsStatusModalOpen(false)}
        recipient={activeRecipient}
        onUpdateStatus={handleUpdateStatus}
        isUpdating={isSubmitting}
      />
    </section>
  )
}
