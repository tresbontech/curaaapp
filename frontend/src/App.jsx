import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { AppProvider } from './context/AppContext'
import { Navbar } from './components/layout/Navbar'
import { ProtectedRoute } from './components/layout/ProtectedRoute'
import { RoleRoute } from './components/layout/RoleRoute'
import { ToastContainer } from './components/ui/Toast'

// Auth pages
import { Login } from './pages/auth/Login'
import { Register } from './pages/auth/Register'

// Renter pages
import { Search } from './pages/renter/Search'
import { PropertyDetail } from './pages/renter/PropertyDetail'
import { SavedProperties } from './pages/renter/SavedProperties'
import { Apply } from './pages/renter/Apply'
import { ApplicationStatus } from './pages/renter/ApplicationStatus'

// Manager pages
import { Dashboard } from './pages/manager/Dashboard'
import { CreateListing } from './pages/manager/CreateListing'
import { EditListing } from './pages/manager/EditListing'
import { ApplicationInbox } from './pages/manager/ApplicationInbox'
import { ApplicantDetail } from './pages/manager/ApplicantDetail'
import { MessageThread } from './pages/manager/MessageThread'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppProvider>
          <div className="min-h-screen bg-gray-50">
            <Navbar />
            <main>
              <Routes>
                {/* Public */}
                <Route path="/" element={<Navigate to="/search" replace />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/properties/:id" element={<PropertyDetail />} />

                {/* Renter */}
                <Route path="/search" element={<Search />} />
                <Route path="/saved" element={<ProtectedRoute><RoleRoute requiredRole="renter"><SavedProperties /></RoleRoute></ProtectedRoute>} />
                <Route path="/apply/:propertyId" element={<ProtectedRoute><RoleRoute requiredRole="renter"><Apply /></RoleRoute></ProtectedRoute>} />
                <Route path="/applications" element={<ProtectedRoute><RoleRoute requiredRole="renter"><ApplicationStatus /></RoleRoute></ProtectedRoute>} />

                {/* Manager */}
                <Route path="/manager/dashboard" element={<ProtectedRoute><RoleRoute requiredRole="manager"><Dashboard /></RoleRoute></ProtectedRoute>} />
                <Route path="/manager/listings/new" element={<ProtectedRoute><RoleRoute requiredRole="manager"><CreateListing /></RoleRoute></ProtectedRoute>} />
                <Route path="/manager/listings/:id/edit" element={<ProtectedRoute><RoleRoute requiredRole="manager"><EditListing /></RoleRoute></ProtectedRoute>} />
                <Route path="/manager/inbox" element={<ProtectedRoute><RoleRoute requiredRole="manager"><ApplicationInbox /></RoleRoute></ProtectedRoute>} />
                <Route path="/manager/applications/:id" element={<ProtectedRoute><RoleRoute requiredRole="manager"><ApplicantDetail /></RoleRoute></ProtectedRoute>} />
                <Route path="/manager/messages/:applicationId" element={<ProtectedRoute><RoleRoute requiredRole="manager"><MessageThread /></RoleRoute></ProtectedRoute>} />

                {/* Fallback */}
                <Route path="*" element={
                  <div className="flex h-64 items-center justify-center text-gray-500">
                    <div className="text-center">
                      <p className="text-4xl font-bold text-gray-300">404</p>
                      <p className="mt-2">Page not found</p>
                    </div>
                  </div>
                } />
              </Routes>
            </main>
            <ToastContainer />
          </div>
        </AppProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
