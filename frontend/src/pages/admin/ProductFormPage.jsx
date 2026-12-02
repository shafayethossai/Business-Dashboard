import { useState, useEffect, useRef } from 'react'
import { useNavigate, useParams } from 'react-router-dom'

function makeSlug(title) {
  return title
    .toLowerCase()
    .replace(/[^\x20-\x7E]/g, '')     // strip non-ASCII (Bangla chars)
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '') || 'product'
}

export default function ProductFormPage() {
  const navigate    = useNavigate()
  const { id }      = useParams()
  const isEdit      = Boolean(id)
  const fileInputRef = useRef(null)

  const [loading,  setLoading]  = useState(isEdit)
  const [saving,   setSaving]   = useState(false)
  const [error,    setError]    = useState('')

  // Form fields
  const [title,    setTitle]    = useState('')
  const [slug,     setSlug]     = useState('')
  const [desc,     setDesc]     = useState('')
  const [fabric,   setFabric]   = useState('')
  const [regPrice, setRegPrice] = useState('')
  const [offPrice, setOffPrice] = useState('')
  const [dhakaIn,  setDhakaIn]  = useState('70')
  const [dhakaOut, setDhakaOut] = useState('130')
  const [sizesStr, setSizesStr] = useState('M,L,XL,XXL')
  const [sizeChart,setSizeChart]= useState('')

  // Images
  const [existingImages, setExistingImages] = useState([]) // paths like /uploads/xxx.webp
  const [newFiles,       setNewFiles]       = useState([]) // File objects
  const [previews,       setPreviews]       = useState([]) // object URLs for preview

  // Load product if editing
  useEffect(() => {
    if (!isEdit) return
    fetch(`/api/admin_products.php`, { cache: 'no-store' })
      .then(r => r.json())
      .then(d => {
        if (!d.ok) return
        const p = d.products.find(x => String(x.id) === String(id))
        if (!p) { navigate('/admin/products'); return }
        setTitle(p.title)
        setSlug(p.slug)
        setDesc(p.description ?? '')
        setFabric(p.fabric ?? '')
        setRegPrice(String(p.regular_price))
        setOffPrice(String(p.offer_price))
        setDhakaIn(String(p.inside_dhaka_charge))
        setDhakaOut(String(p.outside_dhaka_charge))
        setSizesStr(Array.isArray(p.sizes) ? p.sizes.join(',') : '')
        setSizeChart(p.size_chart ?? '')
        setExistingImages(Array.isArray(p.image_urls) ? p.image_urls : [])
      })
      .finally(() => setLoading(false))
  }, [id, isEdit, navigate])

  // Auto-generate slug when title changes (only for new products)
  function handleTitleChange(val) {
    setTitle(val)
    if (!isEdit) setSlug(makeSlug(val))
  }

  function handleFiles(e) {
    const files = Array.from(e.target.files)
    const total = existingImages.length + newFiles.length + files.length
    if (total > 5) { setError('সর্বোচ্চ ৫টি ছবি যোগ করা যাবে।'); return }
    setNewFiles(prev => [...prev, ...files])
    setPreviews(prev => [...prev, ...files.map(f => URL.createObjectURL(f))])
    setError('')
  }

  function removeExisting(idx) {
    setExistingImages(prev => prev.filter((_, i) => i !== idx))
  }

  function removeNew(idx) {
    URL.revokeObjectURL(previews[idx])
    setNewFiles(prev  => prev.filter((_, i) => i !== idx))
    setPreviews(prev  => prev.filter((_, i) => i !== idx))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    if (!title.trim()) { setError('পণ্যের নাম দিন।'); return }
    if (!offPrice || !regPrice) { setError('মূল্য দিন।'); return }
    if (existingImages.length + newFiles.length === 0) { setError('অন্তত একটি ছবি দিন।'); return }

    setSaving(true)
    try {
      const form = new FormData()
      if (isEdit) form.append('id', id)
      form.append('title',                title)
      form.append('slug',                 slug)
      form.append('description',          desc)
      form.append('fabric',               fabric)
      form.append('regular_price',        regPrice)
      form.append('offer_price',          offPrice)
      form.append('inside_dhaka_charge',  dhakaIn)
      form.append('outside_dhaka_charge', dhakaOut)
      form.append('sizes',                sizesStr)
      form.append('size_chart',           sizeChart)
      form.append('existing_images',      JSON.stringify(existingImages))
      newFiles.forEach(f => form.append('images[]', f))

      const res  = await fetch('/api/admin_product.php', {
        method: 'POST',
        headers: { 'X-Requested-With': 'XMLHttpRequest' },
        body: form,
      })
      const data = await res.json()

      if (!data.ok) { setError(data.error || 'ত্রুটি হয়েছে।'); return }
      navigate('/admin/products')
    } catch {
      setError('নেটওয়ার্ক ত্রুটি। আবার চেষ্টা করুন।')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-gray-400 animate-pulse">লোড হচ্ছে…</p>
      </div>
    )
  }

  const totalImages = existingImages.length + newFiles.length

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="sticky top-0 z-20 bg-white border-b border-gray-100 px-4 py-3 flex items-center justify-between shadow-sm">
        <button onClick={() => navigate('/admin/products')} className="text-sm text-gray-500 hover:text-gray-800">
          ← পণ্য তালিকা
        </button>
        <h1 className="text-base font-bold text-gray-800">
          {isEdit ? 'পণ্য সম্পাদনা' : 'নতুন পণ্য'}
        </h1>
        <div className="w-16" />
      </header>

      <form onSubmit={handleSubmit} className="max-w-lg mx-auto px-4 pb-10">
        {error && (
          <div className="mt-4 bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm">
            {error}
          </div>
        )}

        {/* Images */}
        <div className="mt-4">
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            ছবি ({totalImages}/5)
          </label>
          <div className="flex flex-wrap gap-2">
            {/* Existing images */}
            {existingImages.map((src, i) => (
              <div key={`ex-${i}`} className="relative w-24 h-24">
                <img src={src} alt="" className="w-full h-full object-cover rounded-xl" />
                <button type="button" onClick={() => removeExisting(i)}
                  className="absolute -top-1.5 -right-1.5 bg-red-500 text-white rounded-full w-5 h-5 text-xs font-bold flex items-center justify-center">
                  ×
                </button>
              </div>
            ))}
            {/* New image previews */}
            {previews.map((src, i) => (
              <div key={`new-${i}`} className="relative w-24 h-24">
                <img src={src} alt="" className="w-full h-full object-cover rounded-xl" />
                <button type="button" onClick={() => removeNew(i)}
                  className="absolute -top-1.5 -right-1.5 bg-red-500 text-white rounded-full w-5 h-5 text-xs font-bold flex items-center justify-center">
                  ×
                </button>
              </div>
            ))}
            {/* Add button */}
            {totalImages < 5 && (
              <button type="button" onClick={() => fileInputRef.current?.click()}
                className="w-24 h-24 border-2 border-dashed border-gray-300 rounded-xl flex flex-col items-center justify-center text-gray-400 hover:border-rose-400 hover:text-rose-400 transition-colors">
                <span className="text-2xl">+</span>
                <span className="text-xs mt-0.5">ছবি</span>
              </button>
            )}
          </div>
          <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp"
            multiple className="hidden" onChange={handleFiles} />
          <p className="text-xs text-gray-400 mt-1">JPEG/PNG/WebP, সর্বোচ্চ ৫MB প্রতিটি</p>
        </div>

        {/* Title */}
        <div className="mt-4">
          <label className="block text-sm font-semibold text-gray-700 mb-1">পণ্যের নাম *</label>
          <input type="text" value={title} onChange={e => handleTitleChange(e.target.value)}
            placeholder="যেমন: ফ্লোরাল থ্রিপিস"
            className="w-full border-2 border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-rose-500" />
        </div>

        {/* Slug */}
        <div className="mt-3">
          <label className="block text-sm font-semibold text-gray-700 mb-1">
            স্লাগ (URL) *
          </label>
          <input type="text" value={slug} onChange={e => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
            placeholder="floral-threepiece"
            className="w-full border-2 border-gray-200 rounded-xl px-4 py-2.5 text-sm font-mono focus:outline-none focus:border-rose-500" />
          <p className="text-xs text-gray-400 mt-0.5">শুধু a-z, 0-9 এবং হাইফেন (-)</p>
        </div>

        {/* Description */}
        <div className="mt-3">
          <label className="block text-sm font-semibold text-gray-700 mb-1">বিবরণ</label>
          <textarea rows={3} value={desc} onChange={e => setDesc(e.target.value)}
            placeholder="পণ্যের বিস্তারিত বিবরণ..."
            className="w-full border-2 border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-rose-500 resize-none" />
        </div>

        {/* Fabric */}
        <div className="mt-3">
          <label className="block text-sm font-semibold text-gray-700 mb-1">কাপড়ের ধরন</label>
          <input type="text" value={fabric} onChange={e => setFabric(e.target.value)}
            placeholder="যেমন: কটন, লিলেন"
            className="w-full border-2 border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-rose-500" />
        </div>

        {/* Prices */}
        <div className="grid grid-cols-2 gap-3 mt-3">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">নিয়মিত মূল্য (৳) *</label>
            <input type="number" min="1" value={regPrice} onChange={e => setRegPrice(e.target.value)}
              placeholder="1200"
              className="w-full border-2 border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-rose-500" />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">অফার মূল্য (৳) *</label>
            <input type="number" min="1" value={offPrice} onChange={e => setOffPrice(e.target.value)}
              placeholder="850"
              className="w-full border-2 border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-rose-500" />
          </div>
        </div>

        {/* Delivery charges */}
        <div className="grid grid-cols-2 gap-3 mt-3">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">ঢাকার ভেতরে (৳)</label>
            <input type="number" min="0" value={dhakaIn} onChange={e => setDhakaIn(e.target.value)}
              className="w-full border-2 border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-rose-500" />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">ঢাকার বাইরে (৳)</label>
            <input type="number" min="0" value={dhakaOut} onChange={e => setDhakaOut(e.target.value)}
              className="w-full border-2 border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-rose-500" />
          </div>
        </div>

        {/* Sizes */}
        <div className="mt-3">
          <label className="block text-sm font-semibold text-gray-700 mb-1">সাইজ (কমা দিয়ে আলাদা করুন) *</label>
          <input type="text" value={sizesStr} onChange={e => setSizesStr(e.target.value)}
            placeholder="S,M,L,XL,XXL"
            className="w-full border-2 border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-rose-500" />
          <p className="text-xs text-gray-400 mt-0.5">যেমন: M,L,XL,XXL</p>
        </div>

        {/* Size chart */}
        <div className="mt-3">
          <label className="block text-sm font-semibold text-gray-700 mb-1">সাইজ চার্ট (ঐচ্ছিক)</label>
          <textarea rows={3} value={sizeChart} onChange={e => setSizeChart(e.target.value)}
            placeholder="M = বুক ৩৮, কোমর ৩২&#10;L = বুক ৪০, কোমর ৩৪"
            className="w-full border-2 border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-rose-500 resize-none" />
        </div>

        {/* Submit */}
        <button type="submit" disabled={saving}
          className="mt-6 w-full bg-rose-600 hover:bg-rose-700 disabled:bg-rose-300 text-white font-bold py-3.5 rounded-2xl text-sm transition-colors">
          {saving ? 'সংরক্ষণ হচ্ছে…' : (isEdit ? 'পরিবর্তন সংরক্ষণ করুন' : 'পণ্য যোগ করুন')}
        </button>
      </form>
    </div>
  )
}
