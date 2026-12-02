import { BrowserRouter, Routes, Route } from 'react-router-dom'
import ProductPage     from './pages/ProductPage'
import SuccessPage     from './pages/SuccessPage'
import LoginPage       from './pages/admin/LoginPage'
import DashboardPage   from './pages/admin/DashboardPage'
import ProductsPage    from './pages/admin/ProductsPage'
import ProductFormPage from './pages/admin/ProductFormPage'
import ProtectedRoute  from './components/ProtectedRoute'

// Placeholder for pages built in later phases
const Placeholder = ({ title }) => (
  <div className="flex items-center justify-center min-h-screen">
    <p className="text-xl text-gray-400">{title}</p>
  </div>
)

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Customer pages */}
        <Route path="/p/:slug"              element={<ProductPage />} />
        <Route path="/success/:orderNumber" element={<SuccessPage />} />

        {/* Admin login — public */}
        <Route path="/admin/login" element={<LoginPage />} />

        {/* Admin pages — protected */}
        <Route path="/admin/products/new"      element={<ProtectedRoute><ProductFormPage /></ProtectedRoute>} />
        <Route path="/admin/products/:id/edit" element={<ProtectedRoute><ProductFormPage /></ProtectedRoute>} />
        <Route path="/admin/products"          element={<ProtectedRoute><ProductsPage /></ProtectedRoute>} />
        <Route path="/admin"                   element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />

        {/* Static pages (Phase 8) */}
        <Route path="/privacy"       element={<Placeholder title="গোপনীয়তা নীতি" />} />
        <Route path="/return-policy" element={<Placeholder title="ফেরত নীতি" />} />
        <Route path="/contact"       element={<Placeholder title="যোগাযোগ" />} />
        <Route path="/"              element={<Placeholder title="মামার শপ" />} />
      </Routes>
    </BrowserRouter>
  )
}
