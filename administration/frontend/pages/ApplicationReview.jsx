import { useEffect, useState, useCallback } from 'react'
import { Inbox, Search, Eye, RefreshCw, CheckCircle2, AlertCircle } from 'lucide-react'
import DataTable from '../../../shared-features/frontend/components/DataTable.jsx'
import Badge from '../../../shared-features/frontend/components/Badge.jsx'
import Button from '../../../shared-features/frontend/components/Button.jsx'
import Loader from '../../../shared-features/frontend/components/Loader.jsx'
import ApplicationDetailModal from '../components/ApplicationDetailModal.jsx'
import { applicationReviewService } from '../services/applicationReviewService.js'

const STATUS_FILTERS = ['ALL', 'SUBMITTED', 'UNDER_REVIEW', 'SHORTLISTED', 'SELECTED', 'REJECTED', 'WITHDRAWN']

export default function ApplicationReview() {
  const [loading, setLoading] = useState(true)
  const [queue, setQueue] = useState([])
  const [forms, setForms] = useState([])
  const [metrics, setMetrics] = useState({
    total: 0,
    submitted: 0,
    underReview: 0,
    shortlisted: 0,
    selected: 0,
    rejected: 0,
  })
  const [selectedStatus, setSelectedStatus] = useState('ALL')
  const [selectedFormId, setSelectedFormId] = useState('ALL')
  const [searchQuery, setSearchQuery] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [activeApplication, setActiveApplication] = useState(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [notification, setNotification] = useState(null)
  const [errorMessage, setErrorMessage] = useState(null)

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchQuery), 300)
    return () => clearTimeout(timer)
  }, [searchQuery])

  useEffect(() => {
    let cancelled = false
    async function loadForms() {
      try {
        const list = await applicationReviewService.getForms()
        if (!cancelled) setForms(list)
      } catch (err) {
        console.error('[ApplicationReview.loadForms]:', err)
      }
    }
    loadForms()
    return () => {
      cancelled = true
    }
  }, [])

  const loadQueue = useCallback(async () => {
    setLoading(true)
    setErrorMessage(null)
    try {
      const res = await applicationReviewService.getQueue({
        status: selectedStatus,
        formId: selectedFormId,
        search: debouncedSearch,
      })
      const rows = res.applications || []
      setQueue(rows)
      if (res.metrics) {
        setMetrics(res.metrics)
      } else {
        setMetrics({
          total: rows.length,
          submitted: rows.filter((i) => i.status === 'SUBMITTED').length,
          underReview: rows.filter((i) => i.status === 'UNDER_REVIEW').length,
          shortlisted: rows.filter((i) => i.status === 'SHORTLISTED').length,
          selected: rows.filter((i) => i.status === 'SELECTED').length,
          rejected: rows.filter((i) => i.status === 'REJECTED').length,
        })
      }
    } catch (err) {
      setErrorMessage(err.message || 'Failed to load application review queue.')
      setQueue([])
    } finally {
      setLoading(false)
    }
  }, [selectedStatus, selectedFormId, debouncedSearch])

  useEffect(() => {
    const timer = setTimeout(() => {
      loadQueue()
    }, 0)
    return () => clearTimeout(timer)
  }, [loadQueue])

  const handleOpenDetail = async (app) => {
    setLoading(true)
    setErrorMessage(null)
    try {
      const detail = await applicationReviewService.getDetail(app.submission_id)
      setActiveApplication(detail)
      setIsModalOpen(true)
    } catch (err) {
      setErrorMessage(err.message || 'Failed to load application details.')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmitReview = async (reviewData) => {
    if (!activeApplication) return
    setIsSubmitting(true)
    setErrorMessage(null)
    try {
      await applicationReviewService.submitReview(activeApplication.submission_id, reviewData)
      setNotification(`Decision '${reviewData.selectionStatus}' recorded successfully!`)
      setIsModalOpen(false)
      await loadQueue()
      setTimeout(() => setNotification(null), 4000)
    } catch (err) {
      setErrorMessage(err.message || 'Failed to submit review decision.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const columns = [
    {
      key: 'submission_number',
      header: 'Submission #',
      render: (row) => (
        <span className="font-mono text-xs font-semibold text-brand-400">
          {row.submission_number}
        </span>
      ),
    },
    {
      key: 'applicant',
      header: 'Applicant',
      render: (row) => (
        <div>
          <div className="font-medium text-ink">{row.applicant_name_snapshot || '—'}</div>
          <div className="text-xs text-subtle">{row.applicant_email_snapshot || '—'}</div>
        </div>
      ),
    },
    {
      key: 'form_name',
      header: 'Recruitment Form',
      render: (row) => (
        <span className="text-xs text-muted max-w-[220px] truncate block" title={row.form_name || ''}>
          {row.form_name || '—'}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <Badge
          variant={
            row.status === 'SELECTED'
              ? 'success'
              : row.status === 'REJECTED'
              ? 'danger'
              : row.status === 'SHORTLISTED'
              ? 'info'
              : row.status === 'UNDER_REVIEW'
              ? 'warning'
              : 'neutral'
          }
          dot
        >
          {row.status}
        </Badge>
      ),
    },
    {
      key: 'submitted_at',
      header: 'Submitted Date',
      render: (row) => (
        <span className="font-mono text-xs text-subtle">
          {row.submitted_at ? new Date(row.submitted_at).toLocaleDateString() : '—'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Action',
      render: (row) => (
        <Button variant="secondary" size="sm" onClick={() => handleOpenDetail(row)}>
          <Eye size={14} /> Review
        </Button>
      ),
    },
  ]

  return (
    <section className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-edge-subtle pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-[0.15em] text-brand-400">
            <Inbox size={14} />
            <span>Administration · Task 3</span>
          </div>
          <h1 className="text-2xl font-bold text-ink mt-1">Application Review Queue</h1>
          <p className="text-sm text-subtle mt-0.5">
            Screen applicant submissions, record reviewer decisions, and maintain status transition history.
          </p>
        </div>

        <Button variant="secondary" size="sm" onClick={loadQueue}>
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
        </Button>
      </div>

      {/* Error Alert */}
      {errorMessage && (
        <div className="flex items-center gap-2 rounded-md border border-danger/40 bg-danger/10 p-3 text-sm text-danger">
          <AlertCircle size={16} />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Success Notification */}
      {notification && (
        <div className="flex items-center gap-2 rounded-md border border-brand-500/40 bg-brand-500/15 p-3 text-sm text-brand-300 animate-fade-in">
          <CheckCircle2 size={16} />
          <span>{notification}</span>
        </div>
      )}

      {/* Metrics Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-md border border-edge bg-surface-1 p-3">
          <p className="text-[11px] font-mono uppercase text-subtle">Total</p>
          <p className="text-xl font-bold text-ink mt-1">{metrics.total}</p>
        </div>
        <div className="rounded-md border border-edge bg-surface-1 p-3">
          <p className="text-[11px] font-mono uppercase text-subtle">Submitted</p>
          <p className="text-xl font-bold text-ink mt-1">{metrics.submitted}</p>
        </div>
        <div className="rounded-md border border-edge bg-surface-1 p-3">
          <p className="text-[11px] font-mono uppercase text-warning">Under Review</p>
          <p className="text-xl font-bold text-warning mt-1">{metrics.underReview}</p>
        </div>
        <div className="rounded-md border border-edge bg-surface-1 p-3">
          <p className="text-[11px] font-mono uppercase text-info">Shortlisted</p>
          <p className="text-xl font-bold text-info mt-1">{metrics.shortlisted}</p>
        </div>
        <div className="rounded-md border border-edge bg-surface-1 p-3">
          <p className="text-[11px] font-mono uppercase text-brand-400">Selected</p>
          <p className="text-xl font-bold text-brand-400 mt-1">{metrics.selected}</p>
        </div>
        <div className="rounded-md border border-edge bg-surface-1 p-3">
          <p className="text-[11px] font-mono uppercase text-danger">Rejected</p>
          <p className="text-xl font-bold text-danger mt-1">{metrics.rejected}</p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col gap-3 rounded-lg border border-edge bg-surface-1 p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          {/* Status Tabs */}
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

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            {/* Form Filter */}
            {forms.length > 0 && (
              <select
                value={selectedFormId}
                onChange={(e) => setSelectedFormId(e.target.value)}
                className="rounded-md border border-edge bg-surface-2 px-3 py-1.5 text-xs text-ink focus:border-brand-500 focus:outline-none"
              >
                <option value="ALL">All Forms</option>
                {forms.map((f) => (
                  <option key={f.form_id} value={f.form_id}>
                    {f.form_name}
                  </option>
                ))}
              </select>
            )}

            {/* Search */}
            <div className="relative w-full sm:w-64">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-subtle" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && setDebouncedSearch(searchQuery)}
                placeholder="Search applicant, email, ID..."
                className="w-full rounded-md border border-edge bg-surface-2 pl-9 pr-3 py-1.5 text-xs text-ink placeholder:text-subtle focus:border-brand-500 focus:outline-none"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Queue Table */}
      {loading ? (
        <div className="py-12 flex justify-center">
          <Loader label="Loading application review queue..." />
        </div>
      ) : (
        <DataTable
          columns={columns}
          rows={queue}
          emptyMessage="No applications found matching the selected filter criteria."
        />
      )}

      {/* Modal View for Inspection, Answers, and Decision Submission */}
      <ApplicationDetailModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        application={activeApplication}
        onSubmitReview={handleSubmitReview}
        isSubmitting={isSubmitting}
      />
    </section>
  )
}
