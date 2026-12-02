import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'

// Detect traffic source and store in sessionStorage once per session
function detectSource() {
  const params = new URLSearchParams(window.location.search)
  const src = params.get('source')
  if (src === 'facebook' || src === 'tiktok' || src === 'direct') {
    sessionStorage.setItem('order_source', src)
    return
  }
  if (params.has('fbclid')) { sessionStorage.setItem('order_source', 'facebook'); return }
  if (params.has('ttclid')) { sessionStorage.setItem('order_source', 'tiktok');   return }
  const ref = document.referrer.toLowerCase()
  if (ref.includes('facebook') || ref.includes('fb.com')) {
    sessionStorage.setItem('order_source', 'facebook'); return
  }
  if (ref.includes('tiktok')) { sessionStorage.setItem('order_source', 'tiktok'); return }
  if (!sessionStorage.getItem('order_source')) {
    sessionStorage.setItem('order_source', 'direct')
  }
}

export default function ProductPage() {
  const { slug }   = useParams()
  const navigate   = useNavigate()
  const formRef    = useRef(null)
  const submitRef  = useRef(null)

  const [product,   setProduct]   = useState(null)
  const [loading,   setLoading]   = useState(true)
  const [notFound,  setNotFound]  = useState(false)

  // Form fields
  // sizeQtys = { 'M': 0, 'L': 1, 'XL': 0, 'XXL': 2 } — quantity per size
  const [sizeQtys,      setSizeQtys]      = useState({})
  const [name,          setName]          = useState('')
  const [phone,         setPhone]         = useState('')
  const [address,       setAddress]       = useState('')
  const [deliveryArea,  setDeliveryArea]  = useState('inside_dhaka')
  const [honeypot,      setHoneypot]      = useState('')  // always empty for real users
  const [submitting,    setSubmitting]    = useState(false)
  const [errors,        setErrors]        = useState({})

  // Gallery
  const [galleryIndex,  setGalleryIndex]  = useState(0)

  // Show sticky button only when the in-form submit is off-screen
  const [showSticky, setShowSticky] = useState(true)

  useEffect(() => {
    detectSource()
    fetch(`/api/product.php?slug=${encodeURIComponent(slug)}`)
      .then(r => r.json())
      .then(data => { data.ok ? setProduct(data.product) : setNotFound(true) })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false))
  }, [slug])

  // Hide sticky CTA when the submit button scrolls into view
  useEffect(() => {
    if (!submitRef.current) return
    const obs = new IntersectionObserver(
      ([entry]) => setShowSticky(!entry.isIntersecting),
      { threshold: 0.5 }
    )
    obs.observe(submitRef.current)
    return () => obs.disconnect()
  }, [product])

  if (loading) return (
    <div className="flex justify-center items-center min-h-screen">
      <p className="text-gray-400 text-lg animate-pulse">লোড হচ্ছে...</p>
    </div>
  )

  if (notFound) return (
    <div className="flex flex-col items-center justify-center min-h-screen p-6 text-center">
      <p className="text-5xl mb-4">😔</p>
      <h1 className="text-2xl font-semibold text-gray-700 mb-2">পণ্যটি পাওয়া যায়নি</h1>
      <p className="text-gray-500">এই পণ্যটি আর পাওয়া যাচ্ছে না বা লিংকটি ভুল।</p>
    </div>
  )

  const totalQty = Object.values(sizeQtys).reduce((s, q) => s + q, 0)

  const deliveryCharge = deliveryArea === 'inside_dhaka'
    ? product.inside_dhaka_charge
    : product.outside_dhaka_charge
  const total = product.offer_price * totalQty + deliveryCharge

  function validate() {
    const e = {}
    if (totalQty === 0) e.size = 'কমপক্ষে একটি সাইজ বেছে নিন।'
    if (totalQty > 10) e.size = 'সর্বোচ্চ ১০টি অর্ডার করা যাবে।'
    if (name.trim().length < 2) e.name = 'সম্পূর্ণ নাম লিখুন।'
    const p = phone.trim().replace(/[\s\-]/g, '').replace(/^\+?880/, '0')
    if (!/^01[3-9]\d{8}$/.test(p)) e.phone = 'সঠিক মোবাইল নম্বর দিন (যেমন: 01XXXXXXXXX)।'
    if (address.trim().length < 10) e.address = 'সম্পূর্ণ ঠিকানা লিখুন (কমপক্ষে ১০ অক্ষর)।'
    return e
  }

  async function handleSubmit(ev) {
    ev.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length > 0) { setErrors(errs); return }
    setErrors({})
    setSubmitting(true)
    try {
      const res = await fetch('/api/order.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          product_id:      product.id,
          size_quantities: sizeQtys,
          quantity:        totalQty,
          customer_name:   name.trim(),
          phone:         phone.trim(),
          address:       address.trim(),
          delivery_area: deliveryArea,
          source:        sessionStorage.getItem('order_source') || 'direct',
          website:       honeypot, // bots fill this; real users never see it
        }),
      })
      const data = await res.json()
      if (data.ok) {
        navigate(`/success/${data.order_number}`)
      } else {
        setErrors({ submit: data.error })
      }
    } catch {
      setErrors({ submit: 'সংযোগ সমস্যা হয়েছে। আবার চেষ্টা করুন।' })
    } finally {
      setSubmitting(false)
    }
  }

  const images = product.image_urls || []

  return (
    <div className="max-w-lg mx-auto pb-32">

      {/* ── Image Gallery ── */}
      {images.length > 0 ? (
        <div>
          <div
            className="flex overflow-x-auto snap-x snap-mandatory scrollbar-hide"
            onScroll={ev => {
              const idx = Math.round(ev.target.scrollLeft / ev.target.offsetWidth)
              setGalleryIndex(idx)
            }}
          >
            {images.map((img, i) => (
              <div key={i} className="snap-center flex-none w-full bg-gray-100">
                <img src={img} alt={`${product.title} ছবি ${i + 1}`}
                  className="w-full object-cover" style={{ maxHeight: 480 }} />
              </div>
            ))}
          </div>
          {images.length > 1 && (
            <div className="flex justify-center gap-2 py-2">
              {images.map((_, i) => (
                <span key={i} className={`block w-2 h-2 rounded-full transition-colors ${
                  i === galleryIndex ? 'bg-rose-600' : 'bg-gray-300'
                }`} />
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="bg-gray-100 w-full flex items-center justify-center" style={{ height: 300 }}>
          <span className="text-8xl">👗</span>
        </div>
      )}

      {/* ── Product Info ── */}
      <div className="px-4 pt-5">
        <h1 className="text-2xl font-bold text-gray-800 leading-snug">{product.title}</h1>
        {product.fabric && (
          <p className="text-sm text-gray-500 mt-1">কাপড়: {product.fabric}</p>
        )}

        {/* Price */}
        <div className="flex items-center gap-3 mt-3">
          <span className="text-3xl font-bold text-rose-600">৳{product.offer_price}</span>
          {product.regular_price > product.offer_price && (
            <span className="text-lg text-gray-400 line-through">৳{product.regular_price}</span>
          )}
          {product.regular_price > product.offer_price && (
            <span className="text-sm font-semibold bg-rose-100 text-rose-700 px-2 py-0.5 rounded">
              {Math.round((1 - product.offer_price / product.regular_price) * 100)}% ছাড়
            </span>
          )}
        </div>

        <p className="text-gray-700 mt-4 leading-relaxed">{product.description}</p>

        {/* Size Chart */}
        {product.size_chart && (
          <div className="mt-4 bg-gray-50 border border-gray-200 rounded-xl p-4">
            <p className="text-sm font-bold text-gray-700 mb-2">📏 সাইজ চার্ট</p>
            <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-line">{product.size_chart}</p>
          </div>
        )}

        {/* Delivery info */}
        <div className="mt-4 bg-amber-50 border border-amber-100 rounded-xl p-4">
          <p className="text-sm text-amber-800">
            🚚 ঢাকার ভেতরে ডেলিভারি চার্জ <strong>৳{product.inside_dhaka_charge}</strong>
            &nbsp;|&nbsp;
            ঢাকার বাইরে <strong>৳{product.outside_dhaka_charge}</strong>
          </p>
          <p className="text-xs text-amber-700 mt-1">ক্যাশ অন ডেলিভারি · অর্ডার দিলে কল করা হবে</p>
        </div>
      </div>

      {/* ── Order Form ── */}
      <div ref={formRef} className="px-4 mt-10">
        <h2 className="text-xl font-bold text-gray-800 mb-5">অর্ডার করুন</h2>
        <form onSubmit={handleSubmit} noValidate>

          {/* Size + Quantity per size */}
          <div className="mb-5">
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              সাইজ ও পরিমাণ বেছে নিন
            </label>
            <div className="space-y-2">
              {product.sizes.map(size => {
                const qty = sizeQtys[size] || 0
                const setQty = (val) => {
                  setSizeQtys(prev => ({ ...prev, [size]: Math.max(0, Math.min(10, val)) }))
                  setErrors(e => ({ ...e, size: undefined }))
                }
                return (
                  <div key={size}
                    className={`flex items-center justify-between border-2 rounded-xl px-4 py-3 transition-colors ${
                      qty > 0 ? 'border-rose-500 bg-rose-50' : 'border-gray-200 bg-white'
                    }`}>
                    <span className={`font-bold text-lg w-14 ${qty > 0 ? 'text-rose-700' : 'text-gray-500'}`}>
                      {size}
                    </span>
                    <div className="flex items-center gap-3">
                      <button type="button" onClick={() => setQty(qty - 1)}
                        className="w-9 h-9 rounded-full border-2 border-gray-300 text-xl font-bold text-gray-600 flex items-center justify-center active:bg-gray-100">
                        −
                      </button>
                      <span className="w-6 text-center font-bold text-lg">{qty}</span>
                      <button type="button" onClick={() => setQty(qty + 1)}
                        className="w-9 h-9 rounded-full border-2 border-gray-300 text-xl font-bold text-gray-600 flex items-center justify-center active:bg-gray-100">
                        +
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
            {totalQty > 0 && (
              <p className="text-sm text-rose-700 font-medium mt-2">
                মোট পরিমাণ: {totalQty}টি
              </p>
            )}
            {errors.size && <p className="text-rose-600 text-sm mt-1">{errors.size}</p>}
          </div>

          {/* Delivery Area */}
          <div className="mb-5">
            <label className="block text-sm font-semibold text-gray-700 mb-2">ডেলিভারি এলাকা</label>
            <div className="grid grid-cols-2 gap-3">
              {[
                { value: 'inside_dhaka',  label: 'ঢাকার ভেতরে',  charge: product.inside_dhaka_charge },
                { value: 'outside_dhaka', label: 'ঢাকার বাইরে',  charge: product.outside_dhaka_charge },
              ].map(opt => (
                <label key={opt.value}
                  className={`flex items-start gap-2 border-2 rounded-xl p-3 cursor-pointer transition-colors ${
                    deliveryArea === opt.value
                      ? 'border-rose-600 bg-rose-50'
                      : 'border-gray-200 bg-white'
                  }`}>
                  <input type="radio" name="delivery_area" value={opt.value}
                    checked={deliveryArea === opt.value}
                    onChange={() => setDeliveryArea(opt.value)}
                    className="accent-rose-600 mt-0.5" />
                  <span>
                    <span className="block text-sm font-medium text-gray-800">{opt.label}</span>
                    <span className="block text-xs text-gray-500">৳{opt.charge}</span>
                  </span>
                </label>
              ))}
            </div>
          </div>

          {/* Name */}
          <div className="mb-4">
            <label className="block text-sm font-semibold text-gray-700 mb-1">আপনার নাম</label>
            <input type="text" value={name}
              onChange={e => { setName(e.target.value); setErrors(er => ({ ...er, name: undefined })) }}
              placeholder="সম্পূর্ণ নাম লিখুন"
              className={`w-full border-2 rounded-xl px-4 py-3 text-gray-800 focus:outline-none transition-colors ${
                errors.name ? 'border-rose-400 bg-rose-50' : 'border-gray-200 focus:border-rose-500'
              }`} />
            {errors.name && <p className="text-rose-600 text-sm mt-1">{errors.name}</p>}
          </div>

          {/* Phone */}
          <div className="mb-4">
            <label className="block text-sm font-semibold text-gray-700 mb-1">মোবাইল নম্বর</label>
            <input type="tel" value={phone} inputMode="numeric"
              onChange={e => { setPhone(e.target.value); setErrors(er => ({ ...er, phone: undefined })) }}
              placeholder="01XXXXXXXXX"
              className={`w-full border-2 rounded-xl px-4 py-3 text-gray-800 focus:outline-none transition-colors ${
                errors.phone ? 'border-rose-400 bg-rose-50' : 'border-gray-200 focus:border-rose-500'
              }`} />
            {errors.phone && <p className="text-rose-600 text-sm mt-1">{errors.phone}</p>}
          </div>

          {/* Address */}
          <div className="mb-5">
            <label className="block text-sm font-semibold text-gray-700 mb-1">সম্পূর্ণ ঠিকানা</label>
            <textarea value={address}
              onChange={e => { setAddress(e.target.value); setErrors(er => ({ ...er, address: undefined })) }}
              placeholder="বাড়ি নম্বর, রোড, এলাকা, জেলা"
              rows={3}
              className={`w-full border-2 rounded-xl px-4 py-3 text-gray-800 focus:outline-none resize-none transition-colors ${
                errors.address ? 'border-rose-400 bg-rose-50' : 'border-gray-200 focus:border-rose-500'
              }`} />
            {errors.address && <p className="text-rose-600 text-sm mt-1">{errors.address}</p>}
          </div>

          {/* Honeypot — hidden from humans, bots fill it */}
          <input
            type="text" name="website" value={honeypot} onChange={e => setHoneypot(e.target.value)}
            tabIndex={-1} aria-hidden="true" autoComplete="off"
            style={{ position: 'absolute', left: '-9999px', top: 0, opacity: 0, height: 0 }} />

          {/* Live Total */}
          <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 mb-5">
            <div className="flex justify-between text-sm text-gray-600 mb-1">
              <span>পণ্যের দাম × {totalQty}</span>
              <span>৳{product.offer_price * totalQty}</span>
            </div>
            <div className="flex justify-between text-sm text-gray-600 mb-2 pb-2 border-b border-gray-200">
              <span>ডেলিভারি চার্জ</span>
              <span>৳{deliveryCharge}</span>
            </div>
            <div className="flex justify-between font-bold text-gray-800 text-lg">
              <span>সর্বমোট</span>
              <span className="text-rose-600">৳{total}</span>
            </div>
          </div>

          {/* API error */}
          {errors.submit && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-3 mb-4">
              <p className="text-red-700 text-sm text-center">{errors.submit}</p>
            </div>
          )}

          {/* Submit */}
          <button ref={submitRef} type="submit" disabled={submitting}
            className="w-full bg-rose-600 hover:bg-rose-700 active:bg-rose-800 disabled:bg-rose-300 text-white font-bold py-4 rounded-xl text-lg transition-colors shadow-md">
            {submitting ? '⏳ অর্ডার হচ্ছে...' : totalQty > 0 ? `অর্ডার করুন — ৳${total}` : 'অর্ডার করুন'}
          </button>
          <p className="text-center text-xs text-gray-400 mt-2">
            ক্যাশ অন ডেলিভারি · অর্ডারের পর কল করা হবে
          </p>
        </form>
      </div>

      {/* ── Sticky CTA (hides when submit button is visible) ── */}
      {showSticky && (
        <div className="fixed bottom-0 left-0 right-0 p-3 bg-white border-t border-gray-200 shadow-xl z-50">
          <button
            onClick={() => formRef.current?.scrollIntoView({ behavior: 'smooth' })}
            className="w-full bg-rose-600 text-white font-bold py-4 rounded-xl text-lg shadow">
            অর্ডার করুন
          </button>
        </div>
      )}
    </div>
  )
}
