import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'

const STATUS_OPTS = [
  { value: 'pending',   label: 'অপেক্ষমাণ',     cls: 'bg-yellow-100 text-yellow-800' },
  { value: 'confirmed', label: 'কনফার্ম',        cls: 'bg-blue-100 text-blue-800' },
  { value: 'shipped',   label: 'পাঠানো হয়েছে',  cls: 'bg-purple-100 text-purple-800' },
  { value: 'delivered', label: 'ডেলিভারি',       cls: 'bg-green-100 text-green-800' },
  { value: 'returned',  label: 'ফেরত',           cls: 'bg-orange-100 text-orange-800' },
  { value: 'cancelled', label: 'বাতিল',          cls: 'bg-red-100 text-red-800' },
]

const SOURCE_BADGE = {
  facebook: 'bg-blue-600 text-white',
  tiktok:   'bg-gray-900 text-white',
  direct:   'bg-gray-400 text-white',
}

function StatCard({ label, value, cls }) {
  return (
    <div className={`rounded-2xl p-4 ${cls}`}>
      <p className="text-xs font-semibold uppercase tracking-wide opacity-70">{label}</p>
      <p className="text-3xl font-bold mt-1">{value ?? '—'}</p>
    </div>
  )
}

function OrderCard({ order, onUpdate }) {
  const [status, setStatus] = useState(order.status)
  const [notes,  setNotes]  = useState(order.notes ?? '')
  const [saving, setSaving] = useState(false)

  const time = new Date(order.created_at).toLocaleTimeString('bn-BD', {
    hour: '2-digit', minute: '2-digit',
  })
  const whatsapp = `https://wa.me/88${order.phone}`

  async function save(newStatus, newNotes) {
    setSaving(true)
    try {
      await fetch('/api/update_status.php', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
        body: JSON.stringify({ id: order.id, status: newStatus, notes: newNotes }),
      })
      onUpdate(order.id, newStatus, newNotes)
    } finally {
      setSaving(false)
    }
  }

  function handleStatus(e) {
    const v = e.target.value
    setStatus(v)
    save(v, notes)
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 mb-3">
      {/* Top row */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-bold text-gray-800 text-sm">{order.order_number}</span>
          <span className="text-xs text-gray-400">{time}</span>
        </div>
        <span className={`text-xs font-bold px-2 py-1 rounded-full ${SOURCE_BADGE[order.source] ?? SOURCE_BADGE.direct}`}>
          {order.source === 'facebook' ? 'FB' : order.source === 'tiktok' ? 'TT' : 'Direct'}
        </span>
      </div>

      {/* Product */}
      <p className="font-semibold text-gray-800 text-sm leading-snug">{order.product_title}</p>
      <p className="text-xs text-gray-500 mt-0.5">
        সাইজ: {order.selected_size} &nbsp;·&nbsp; পরিমাণ: {order.quantity}টি &nbsp;·&nbsp;
        {order.delivery_area === 'inside_dhaka' ? 'ঢাকার ভেতরে' : 'ঢাকার বাইরে'}
      </p>
      <p className="text-xl font-bold text-rose-600 mt-1">৳{order.total_amount}</p>

      {/* Customer */}
      <div className="mt-2 bg-gray-50 rounded-xl p-3 space-y-0.5">
        <p className="font-semibold text-gray-800">{order.customer_name}</p>
        <p className="text-sm text-gray-500">{order.phone}</p>
        <p className="text-sm text-gray-600 leading-snug">{order.address}</p>
      </div>

      {/* Action buttons */}
      <div className="grid grid-cols-2 gap-2 mt-3">
        <a href={`tel:${order.phone}`}
          className="flex items-center justify-center gap-1.5 bg-green-500 hover:bg-green-600 active:bg-green-700 text-white font-bold py-3 rounded-xl text-sm transition-colors">
          📞 কল করুন
        </a>
        <a href={whatsapp} target="_blank" rel="noopener noreferrer"
          className="flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-bold py-3 rounded-xl text-sm transition-colors">
          💬 WhatsApp
        </a>
      </div>

      {/* Status */}
      <div className="mt-3">
        <label className="block text-xs font-semibold text-gray-500 mb-1">স্ট্যাটাস</label>
        <select value={status} disabled={saving} onChange={handleStatus}
          className="w-full border-2 border-gray-200 rounded-xl px-3 py-2 text-sm font-medium focus:outline-none focus:border-rose-400 disabled:opacity-60">
          {STATUS_OPTS.map(o => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </div>

      {/* Notes */}
      <div className="mt-2">
        <label className="block text-xs font-semibold text-gray-500 mb-1">নোট</label>
        <textarea rows={2} value={notes}
          onChange={e => setNotes(e.target.value)}
          onBlur={() => save(status, notes)}
          placeholder="অ্যাডমিন নোট..."
          className="w-full border-2 border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-rose-400 resize-none" />
      </div>

      {saving && <p className="text-xs text-gray-400 text-right mt-1">সংরক্ষণ হচ্ছে…</p>}
    </div>
  )
}

export default function DashboardPage() {
  const navigate = useNavigate()
  // Use local date (not UTC) to match the Dhaka timezone the DB uses
  const today    = new Date().toLocaleDateString('en-CA') // gives YYYY-MM-DD

  const [date,    setDate]    = useState(today)
  const [source,  setSource]  = useState('')
  const [status,  setStatus]  = useState('')
  const [page,    setPage]    = useState(1)
  const [stats,   setStats]   = useState(null)
  const [orders,  setOrders]  = useState([])
  const [pages,   setPages]   = useState(1)
  const [loading, setLoading] = useState(true)

  async function logout() {
    await fetch('/api/logout.php', {
      method: 'POST',
      headers: { 'X-Requested-With': 'XMLHttpRequest' },
    })
    navigate('/admin/login')
  }

  // Reload stats whenever date changes
  useEffect(() => {
    fetch(`/api/admin_stats.php?date=${date}`, { cache: 'no-store' })
      .then(r => r.json())
      .then(d => { if (d.ok) setStats(d.stats) })
  }, [date])

  // Reload orders whenever filters change
  useEffect(() => {
    setLoading(true)
    const q = new URLSearchParams({ date, page: String(page) })
    if (source) q.set('source', source)
    if (status) q.set('status', status)
    fetch(`/api/admin_orders.php?${q}`, { cache: 'no-store' })
      .then(r => r.json())
      .then(d => {
        if (d.ok) { setOrders(d.orders); setPages(d.pages) }
      })
      .finally(() => setLoading(false))
  }, [date, source, status, page])

  function changeFilter(setter) {
    return val => { setter(val); setPage(1) }
  }

  function handleOrderUpdate(id, newStatus, newNotes) {
    setOrders(prev => prev.map(o =>
      o.id === id ? { ...o, status: newStatus, notes: newNotes } : o
    ))
  }

  const sources = [
    { value: '', label: 'সব' },
    { value: 'facebook', label: 'Facebook' },
    { value: 'tiktok',   label: 'TikTok' },
    { value: 'direct',   label: 'Direct' },
  ]

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Sticky header */}
      <header className="sticky top-0 z-20 bg-white border-b border-gray-100 px-4 py-3 flex items-center justify-between shadow-sm">
        <h1 className="text-base font-bold text-gray-800">👗 মামার শপ</h1>
        <div className="flex items-center gap-2">
          <Link to="/admin/products"
            className="text-sm text-gray-500 border border-gray-200 rounded-lg px-3 py-1.5 hover:bg-gray-50">
            পণ্য
          </Link>
          <button onClick={logout}
            className="text-sm text-gray-500 border border-gray-200 rounded-lg px-3 py-1.5 hover:bg-gray-50 active:bg-gray-100">
            লগআউট
          </button>
        </div>
      </header>

      <div className="max-w-lg mx-auto px-4 pb-10">
        {/* Date picker */}
        <div className="mt-4">
          <input type="date" value={date}
            onChange={e => { changeFilter(setDate)(e.target.value) }}
            className="w-full border-2 border-gray-200 rounded-xl px-4 py-2.5 text-gray-800 focus:border-rose-500 focus:outline-none" />
        </div>

        {/* Stat cards */}
        {stats && (
          <div className="grid grid-cols-2 gap-3 mt-3">
            <StatCard label="মোট অর্ডার"  value={stats.total}    cls="bg-rose-50 text-rose-800" />
            <StatCard label="অপেক্ষমাণ"   value={stats.pending}  cls="bg-yellow-50 text-yellow-800" />
            <StatCard label="Facebook"    value={stats.facebook} cls="bg-blue-50 text-blue-800" />
            <StatCard label="TikTok"      value={stats.tiktok}   cls="bg-gray-100 text-gray-700" />
          </div>
        )}

        {/* Source filter pills */}
        <div className="flex gap-2 mt-4 overflow-x-auto pb-1">
          {sources.map(s => (
            <button key={s.value}
              onClick={() => changeFilter(setSource)(s.value)}
              className={`flex-none px-4 py-2 rounded-full text-sm font-medium border transition-colors ${
                source === s.value
                  ? 'bg-gray-800 text-white border-gray-800'
                  : 'bg-white text-gray-600 border-gray-200 hover:border-gray-400'
              }`}>
              {s.label}
            </button>
          ))}
        </div>

        {/* Status filter */}
        <select value={status} onChange={e => changeFilter(setStatus)(e.target.value)}
          className="mt-2 w-full border-2 border-gray-200 rounded-xl px-4 py-2.5 text-gray-700 focus:outline-none focus:border-rose-500">
          <option value="">সব স্ট্যাটাস</option>
          {STATUS_OPTS.map(o => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>

        {/* Order list */}
        <div className="mt-4">
          {loading ? (
            <p className="text-center text-gray-400 py-12 animate-pulse">লোড হচ্ছে…</p>
          ) : orders.length === 0 ? (
            <p className="text-center text-gray-400 py-12">এই দিনে কোনো অর্ডার নেই।</p>
          ) : (
            <>
              {orders.map(order => (
                <OrderCard key={order.id} order={order} onUpdate={handleOrderUpdate} />
              ))}

              {/* Pagination */}
              {pages > 1 && (
                <div className="flex items-center justify-center gap-4 mt-4">
                  <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                    className="px-4 py-2 border-2 border-gray-200 rounded-xl text-sm font-medium disabled:opacity-40 hover:border-gray-400 transition-colors">
                    ← আগের
                  </button>
                  <span className="text-sm text-gray-500">{page} / {pages}</span>
                  <button onClick={() => setPage(p => Math.min(pages, p + 1))} disabled={page === pages}
                    className="px-4 py-2 border-2 border-gray-200 rounded-xl text-sm font-medium disabled:opacity-40 hover:border-gray-400 transition-colors">
                    পরের →
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
