import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { signUp, signInWithGoogle } from '../../firebase/auth'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { useApp } from '../../hooks/useApp'

const schema = z.object({
  fullName: z.string().min(2, 'Full name is required'),
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  role: z.enum(['renter', 'manager'], { required_error: 'Select your account type' }),
})

export function Register() {
  const navigate = useNavigate()
  const { addToast } = useApp()
  const [googleLoading, setGoogleLoading] = useState(false)

  const { register, handleSubmit, watch, setValue, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { role: 'renter' },
  })

  const selectedRole = watch('role')

  async function onSubmit({ fullName, email, password, role }) {
    try {
      await signUp(email, password, fullName, role)
      navigate(role === 'manager' ? '/manager/dashboard' : '/search')
    } catch (err) {
      const msg = err.code === 'auth/email-already-in-use'
        ? 'This email is already registered.'
        : 'Registration failed. Please try again.'
      addToast({ message: msg, type: 'error' })
    }
  }

  async function handleGoogleSignUp() {
    if (!selectedRole) return
    setGoogleLoading(true)
    try {
      await signInWithGoogle(selectedRole)
      navigate(selectedRole === 'manager' ? '/manager/dashboard' : '/search')
    } catch (err) {
      addToast({ message: 'Google sign-up failed. Please try again.', type: 'error' })
    } finally {
      setGoogleLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-blue-700">CURAA</h1>
          <p className="mt-2 text-gray-600">Create your account</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 space-y-6">
          {/* Role selector */}
          <div>
            <p className="text-sm font-medium text-gray-700 mb-2">I am a</p>
            <div className="grid grid-cols-2 gap-3">
              {[
                { value: 'renter', label: 'Renter', desc: 'Looking for a home' },
                { value: 'manager', label: 'Property Manager', desc: 'Listing properties' },
              ].map(opt => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setValue('role', opt.value)}
                  className={`rounded-lg border-2 p-3 text-left transition-colors ${
                    selectedRole === opt.value
                      ? 'border-blue-700 bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <p className="text-sm font-medium text-gray-900">{opt.label}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{opt.desc}</p>
                </button>
              ))}
            </div>
            {errors.role && <p className="mt-1 text-xs text-rose-600">{errors.role.message}</p>}
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <Input
              label="Full name"
              required
              placeholder="Jane Smith"
              error={errors.fullName?.message}
              {...register('fullName')}
            />
            <Input
              label="Email address"
              type="email"
              required
              placeholder="you@example.com"
              error={errors.email?.message}
              {...register('email')}
            />
            <Input
              label="Password"
              type="password"
              required
              placeholder="Minimum 8 characters"
              error={errors.password?.message}
              hint="Must be at least 8 characters"
              {...register('password')}
            />
            <Button type="submit" loading={isSubmitting} className="w-full">
              Create account
            </Button>
          </form>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-200" />
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="bg-white px-3 text-gray-500">or</span>
            </div>
          </div>

          <Button
            variant="secondary"
            loading={googleLoading}
            onClick={handleGoogleSignUp}
            className="w-full"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
            </svg>
            Continue with Google
          </Button>

          <p className="text-center text-xs text-gray-500">
            By creating an account, you agree to our Terms of Service and Privacy Policy.
          </p>
        </div>

        <p className="text-center text-sm text-gray-600">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-blue-700 hover:text-blue-800">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  )
}
