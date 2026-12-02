import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

function copyToClipboard(text, onDone) {
  navigator.clipboard.writeText(text).then(onDone).catch(() => {
    // Fallback for older browsers
    const el = document.createElement('textarea')
    el.value = text
    document.body.appendChild(el)
    el.select()
    document.execCommand('copy')
    document.body.removeChild(el)
    onDone()
  })
}

function CopyBtn({ url, label, cls }) {
  const [copied, setCopied] = useState(false)
  function handle() {
    copyToClipboard(url, () => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }
  return (
    <button onClick={handle}
      className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors ${cls} ${copied ? 'opacity-70' : ''}`}>
      {copied ? '✓ কপি হয়েছে' : label}
    </button>
  )
}

export default function ProductsPage() {
  const navigate = useNavigate()
  const [products, setProducts] = useState([])
  const [loading,  setLoading]  = useState(true)

  useEffect(() => {
    fetch('/api/admin_products.php', { cache: 'no-store' })
      .then(r => r.json())
      .then(d => { if (d.ok) setProducts(d.products) })
      .finally(() => setLoading(false))
  }, [])

  async function toggle(id) {
    const res = await fetch('/api/admin_product_toggle.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      body: JSON.stringify({ id }),
    })
    const data = await res.json()
    if (data.ok) {
      setProducts(prev => prev.map(p => p.id === id ? { ...p, is_active: data.is_active } : p))
    }
  }

  async function logout() {
    await fetch('/api/logout.php', {
      method: 'POST', headers: { 'X-Requested-With': 'XMLHttpRequest' },
    })
    navigate('/admin/login')
  }

  const origin = window.location.origin

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="sticky top-0 z-20 bg-white border-b border-gray-100 px-4 py-3 flex items-center justify-between shadow-sm">
        <button onClick={() => navigate('/admin')} className="text-sm text-gray-500 hover:text-gray-800">
          ← ড্যাশবোর্ড
        </button>
        <h1 className="text-base font-bold text-gray-800">পণ্য তালিকা</h1>
        <button onClick={logout} className="text-sm text-gray-500 border border-gray-200 rounded-lg px-3 py-1.5">
          লগআউট
        </button>
      </header>

      <div className="max-w-lg mx-auto px-4 pb-10">
        <button onClick={() => navigate('/admin/products/new')}
          className="mt-4 w-full bg-rose-600 hover:bg-rose-700 text-white font-bold py-3 rounded-2xl text-sm transition-colors">
          + নতুন পণ্য যোগ করুন
        </button>

        {loading && <p className="text-center text-gray-400 py-12 animate-pulse">লোড হচ্ছে…</p>}

        {!loading && products.length === 0 && (
          <p className="text-center text-gray-400 py-12">কোনো পণ্য নেই।</p>
        )}

        {products.map(p => {
          const thumb = p.image_urls[0] ?? null
          const fbUrl = `${origin}/p/${p.slug}?source=facebook`
          const ttUrl = `${origin}/p/${p.slug}?source=tiktok`
          return (
            <div key={p.id} className={`bg-white rounded-2xl border shadow-sm mt-3 overflow-hidden ${!p.is_active ? 'opacity-60' : ''}`}>
              <div className="flex gap-3 p-4">
                {/* Thumbnail */}
                {thumb ? (
                  <img src={thumb} alt={p.title}
                    className="w-20 h-20 object-cover rounded-xl flex-none" />
                ) : (
                  <div className="w-20 h-20 bg-gray-100 rounded-xl flex-none flex items-center justify-center text-2xl">
                    👗
                  </div>
                )}

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-gray-800 text-sm leading-snug line-clamp-2">{p.title}</p>
                  <p className="text-xs text-gray-400 mt-0.5">{p.slug}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-rose-600 font-bold text-sm">৳{p.offer_price}</span>
                    <span className="text-gray-400 text-xs line-through">৳{p.regular_price}</span>
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {Array.isArray(p.sizes) ? p.sizes.join(', ') : ''}
                  </p>
                </div>

                {/* Active toggle */}
                <button onClick={() => toggle(p.id)}
                  className={`flex-none self-start px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                    p.is_active
                      ? 'border-green-300 bg-green-50 text-green-700 hover:bg-green-100'
                      : 'border-gray-300 bg-gray-50 text-gray-500 hover:bg-gray-100'
                  }`}>
                  {p.is_active ? 'চালু' : 'বন্ধ'}
                </button>
              </div>

              {/* Action row */}
              <div className="border-t border-gray-100 px-4 py-3 flex flex-wrap gap-2">
                <button onClick={() => navigate(`/admin/products/${p.id}/edit`)}
                  className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors">
                  ✏️ সম্পাদনা
                </button>
                <CopyBtn url={fbUrl} label="📋 FB লিংক" cls="bg-blue-50 text-blue-700 hover:bg-blue-100" />
                <CopyBtn url={ttUrl} label="📋 TT লিংক" cls="bg-gray-800 text-white hover:bg-gray-700" />
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
