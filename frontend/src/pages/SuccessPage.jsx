import { useParams } from 'react-router-dom'

export default function SuccessPage() {
  const { orderNumber } = useParams()

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-6 text-center bg-gray-50">
      {/* Green tick circle */}
      <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mb-6 shadow-sm">
        <svg className="w-12 h-12 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
        </svg>
      </div>

      <h1 className="text-2xl font-bold text-gray-800 mb-2">অর্ডার সফল হয়েছে!</h1>

      <p className="text-gray-500 text-sm mb-1">আপনার অর্ডার নম্বর</p>
      <p className="text-2xl font-bold text-rose-600 mb-6">{orderNumber}</p>

      <div className="bg-white border border-green-200 rounded-2xl p-6 max-w-sm w-full shadow-sm">
        <p className="text-green-800 font-medium leading-relaxed text-base">
          আমাদের প্রতিনিধি শীঘ্রই কল করে অর্ডার কনফার্ম করবেন।
        </p>
      </div>

      <p className="text-xs text-gray-400 mt-6">
        ক্যাশ অন ডেলিভারি · পণ্য পাওয়ার পরে টাকা দিন
      </p>
    </div>
  )
}
