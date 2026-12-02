import React, { useState, useEffect, useMemo } from 'react'
import { Bell, Check, CheckCircle, AlertTriangle, Info, RefreshCw, XCircle } from 'lucide-react'
import API from '../../utils/api.jsx'

const Notifications = () => {
  const [notificationList, setNotificationList] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('All')
  const [typeFilter, setTypeFilter] = useState('All Types')
  const [statusFilter, setStatusFilter] = useState('All Status')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [workingId, setWorkingId] = useState('')

  // ከባክኤንድ ኖቲፊኬሽኖችን መሳብ
  const fetchNotifications = async () => {
    try {
      setLoading(true)
      const response = await API.get('/notifications')
      const data = response.data?.notifications || response.data?.data || []
      setNotificationList(data)
      setUnreadCount(response.data?.unreadCount ?? data.filter((item) => !item.isRead).length)
    } catch (requestError) {
      setError(requestError.response?.data?.error || requestError.response?.data?.message || 'Unable to load notifications.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchNotifications()
  }, [])

  const markAsRead = async (notification) => {
    if (notification.isRead) return
    try {
      setWorkingId(notification._id); await API.put(`/notifications/${notification._id}/read`)
      setNotificationList((current) => current.map((item) => item._id === notification._id ? { ...item, isRead: true } : item))
      setUnreadCount((current) => Math.max(0, current - 1))
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'Unable to mark notification as read.')
    } finally { setWorkingId('') }
  }

  const markAllAsRead = async () => {
    try {
      setWorkingId('all'); await API.put('/notifications/read-all')
      setNotificationList((current) => current.map((item) => ({ ...item, isRead: true }))); setUnreadCount(0); setMessage('All notifications marked as read.')
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'Unable to mark notifications as read.')
    } finally { setWorkingId('') }
  }

  const handleClearNotification = async (id) => {
    try {
      setWorkingId(id); await API.delete(`/notifications/${id}`)
      const removed = notificationList.find((item) => item._id === id)
      setNotificationList((current) => current.filter((item) => item._id !== id))
      if (removed && !removed.isRead) setUnreadCount((current) => Math.max(0, current - 1))
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'Unable to remove notification.')
    } finally { setWorkingId('') }
  }

  const notificationType = (item) => {
    const text = `${item.title || ''} ${item.message || ''}`.toLowerCase()
    if (text.includes('reject') || text.includes('return')) return 'Rejected'
    if (text.includes('system')) return 'System'
    if (text.includes('update') || text.includes('approved')) return 'Updates'
    return 'New Requests'
  }
  const filteredNotifications = useMemo(() => notificationList.filter((item) => {
    const date = new Date(item.createdAt || 0)
    return (filter === 'All' || (filter === 'Unread' ? !item.isRead : item.isRead)) && (typeFilter === 'All Types' || notificationType(item) === typeFilter) && (statusFilter === 'All Status' || (statusFilter === 'Unread' ? !item.isRead : item.isRead)) && (!dateFrom || date >= new Date(`${dateFrom}T00:00:00`)) && (!dateTo || date <= new Date(`${dateTo}T23:59:59`))
  }), [filter, notificationList, typeFilter, statusFilter, dateFrom, dateTo])

  // Helper function to render correct icon based on notification type
  const getIcon = (type) => {
    switch (type) {
      case 'success':
        return <CheckCircle className="w-4 h-4 text-emerald-600" />
      case 'warning':
        return <AlertTriangle className="w-4 h-4 text-amber-600" />
      case 'error':
        return <XCircle className="w-4 h-4 text-rose-600" />
      default:
        return <Info className="w-4 h-4 text-teal-600" />
    }
  }

  return (
    <div className="space-y-5 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-bold text-slate-800">Notifications</h2></div><div className="flex gap-2"><button type="button" onClick={fetchNotifications} disabled={loading} className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600"><RefreshCw size={14} className={loading ? 'animate-spin' : ''} />Refresh</button><button type="button" onClick={markAllAsRead} disabled={!unreadCount || workingId === 'all'} className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-white px-3 py-2 text-xs font-semibold text-blue-700 disabled:opacity-50"><Check size={14} />Mark all as read</button></div></div>
      {error && <div role="alert" className="rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}
      {message && <div role="status" className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">{message}</div>}

      <div className="flex gap-2">{['All', 'Unread', 'Read'].map((tab) => <button key={tab} type="button" onClick={() => setFilter(tab)} className={`rounded-md border px-4 py-2 text-xs font-semibold ${filter === tab ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-200 bg-white text-slate-600'}`}>{tab} ({tab === 'All' ? notificationList.length : tab === 'Unread' ? unreadCount : notificationList.length - unreadCount})</button>)}</div>

      <section className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-5"><label className="text-xs font-semibold text-slate-600">Type<select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)} className="mt-1.5 w-full rounded-md border border-slate-200 px-3 py-2 text-xs"><option>All Types</option><option>New Requests</option><option>Updates</option><option>Rejected</option><option>System</option></select></label><label className="text-xs font-semibold text-slate-600">Status<select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="mt-1.5 w-full rounded-md border border-slate-200 px-3 py-2 text-xs"><option>All Status</option><option>Unread</option><option>Read</option></select></label><label className="text-xs font-semibold text-slate-600">Date From<input type="date" value={dateFrom} onChange={(event) => setDateFrom(event.target.value)} className="mt-1.5 w-full rounded-md border border-slate-200 px-3 py-2 text-xs" /></label><label className="text-xs font-semibold text-slate-600">Date To<input type="date" value={dateTo} onChange={(event) => setDateTo(event.target.value)} className="mt-1.5 w-full rounded-md border border-slate-200 px-3 py-2 text-xs" /></label><button type="button" onClick={() => { setTypeFilter('All Types'); setStatusFilter('All Status'); setDateFrom(''); setDateTo('') }} className="self-end rounded-md border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600">Reset filters</button></section>

      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
        {loading ? (
          <div className="text-center py-8 text-slate-400">Loading notifications...</div>
        ) : filteredNotifications.length > 0 ? (
          filteredNotifications.map((notif) => (
            <div
              key={notif._id || notif.id}
              className={`flex items-center justify-between p-3 rounded-lg border border-slate-100 hover:bg-slate-50 transition-colors ${notif.isRead ? 'opacity-70' : 'bg-blue-50/30'}`}
            >
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-full bg-slate-100">
                  {getIcon(notif.kind || notif.type)}
                </div>
                <div><p className="text-xs font-semibold text-slate-700">{notif.title || 'Clearance update'}</p><p className="mt-1 text-xs text-slate-600">{notif.message || notif.text || 'No details available.'}</p></div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-slate-400 font-medium">
                  {notif.time || (notif.createdAt ? new Date(notif.createdAt).toLocaleTimeString() : 'Just now')}
                </span>
                {!notif.isRead && <button type="button" onClick={() => markAsRead(notif)} disabled={workingId === notif._id} className="text-[10px] font-semibold text-blue-600">{workingId === notif._id ? 'Updating...' : 'Mark read'}</button>}
                <button type="button" onClick={() => handleClearNotification(notif._id)} disabled={workingId === notif._id} className="text-slate-300 hover:text-slate-500 text-xs p-1 font-bold" title="Dismiss">×</button>
              </div>
            </div>
          ))
        ) : (
          <div className="text-center py-8 text-slate-400 space-y-2">
            <Bell className="w-8 h-8 mx-auto text-slate-300" />
            <p className="text-xs">No notifications at this time.</p>
          </div>
        )}
      </div>
    </div>
  )
}

export default Notifications