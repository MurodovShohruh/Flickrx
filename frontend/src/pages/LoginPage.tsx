import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import { authApi } from '../api/auth'
import { useAuthStore } from '../store/authStore'

interface FormData {
  email: string
  password: string
}

export default function LoginPage() {
  const navigate = useNavigate()
  const { login } = useAuthStore()
  const [loading, setLoading] = useState(false)

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>()

  const onSubmit = async (data: FormData) => {
    try {
      setLoading(true)
      const tokens = await authApi.login(data)
      await login(tokens)
      toast.success('Xush kelibsiz!')
      navigate('/')
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Xato yuz berdi')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-dark flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-10">
          <h1 className="text-4xl font-bold mb-2">
            Flickr<span className="text-primary">X</span>
          </h1>
          <p className="text-white/40 text-sm">Kontent yarating, ulashing, kashf eting</p>
        </div>

        {/* Form */}
        <div className="card p-6">
          <h2 className="text-xl font-bold mb-6">Kirish</h2>

          <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
            <div>
              <input
                {...register('email', {
                  required: 'Email kiritish shart',
                  pattern: { value: /\S+@\S+\.\S+/, message: 'Email noto\'g\'ri' },
                })}
                type="email"
                placeholder="Email"
                className="input"
              />
              {errors.email && (
                <p className="text-red-400 text-xs mt-1">{errors.email.message}</p>
              )}
            </div>

            <div>
              <input
                {...register('password', { required: 'Parol kiritish shart' })}
                type="password"
                placeholder="Parol"
                className="input"
              />
              {errors.password && (
                <p className="text-red-400 text-xs mt-1">{errors.password.message}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full mt-2 disabled:opacity-50"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Kirmoqda...
                </span>
              ) : 'Kirish'}
            </button>
          </form>
        </div>

        <p className="text-center text-white/40 text-sm mt-6">
          Hisob yo'qmi?{' '}
          <Link to="/register" className="text-primary hover:underline">
            Ro'yxatdan o'tish
          </Link>
        </p>
      </div>
    </div>
  )
}
