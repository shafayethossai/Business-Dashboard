import { BrowserRouter, Routes, Route } from 'react-router-dom'
import ProductPage from './pages/ProductPage'
import SuccessPage from './pages/SuccessPage'

// Admin and static pages will be built in later phases
const Placeholder = ({ title }) => (
  <div className="flex items-center justify-center min-h-screen">
    <p className="text-xl text-gray-400">{title}</p>
  </div>
)

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/p/:slug"                 element={<ProductPage />} />
        <Route path="/success/:orderNumber"    element={<SuccessPage />} />
        <Route path="/admin/login"             element={<Placeholder title="অ্যাডমিন লগইন" />} />
        <Route path="/admin/products/new"      element={<Placeholder title="নতুন পণ্য" />} />
        <Route path="/admin/products/:id/edit" element={<Placeholder title="পণ্য সম্পাদনা" />} />
        <Route path="/admin/products"          element={<Placeholder title="পণ্য তালিকা" />} />
        <Route path="/admin"                   element={<Placeholder title="ড্যাশবোর্ড" />} />
        <Route path="/privacy"                 element={<Placeholder title="গোপনীয়তা নীতি" />} />
        <Route path="/return-policy"           element={<Placeholder title="ফেরত নীতি" />} />
        <Route path="/contact"                 element={<Placeholder title="যোগাযোগ" />} />
        <Route path="/"                        element={<Placeholder title="মামার শপ" />} />
      </Routes>
    </BrowserRouter>
  )
}
