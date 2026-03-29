import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import { authApi } from '../api/auth'
import { useAuthStore } from '../store/authStore'

interface FormData {
  username: string
  email: string
  password: string
  confirm: string
}

export default function RegisterPage() {
  const navigate = useNavigate()
  const { login } = useAuthStore()
  const [loading, setLoading] = useState(false)

  const { register, handleSubmit, watch, formState: { errors } } = useForm<FormData>()
  const password = watch('password')

  const onSubmit = async (data: FormData) => {
    try {
      setLoading(true)
      const tokens = await authApi.register({
        username: data.username,
        email: data.email,
        password: data.password,
      })
      await login(tokens)
      toast.success('Muvaffaqiyatli ro\'yxatdan o\'tdingiz!')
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
        <div className="text-center mb-10">
          <h1 className="text-4xl font-bold mb-2">
            Flickr<span className="text-primary">X</span>
          </h1>
          <p className="text-white/40 text-sm">Kontent yarating, ulashing, kashf eting</p>
        </div>

        <div className="card p-6">
          <h2 className="text-xl font-bold mb-6">Ro'yxatdan o'tish</h2>

          <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
            <div>
              <input
                {...register('username', {
                  required: 'Username kiritish shart',
                  minLength: { value: 3, message: 'Kamida 3 ta belgi' },
                  pattern: {
                    value: /^[a-zA-Z0-9_]+$/,
                    message: 'Faqat harf, raqam va _ ishlatish mumkin',
                  },
                })}
                placeholder="Username"
                className="input"
                autoComplete="username"
              />
              {errors.username && (
                <p className="text-red-400 text-xs mt-1">{errors.username.message}</p>
              )}
            </div>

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
                {...register('password', {
                  required: 'Parol kiritish shart',
                  minLength: { value: 8, message: 'Kamida 8 ta belgi' },
                })}
                type="password"
                placeholder="Parol"
                className="input"
              />
              {errors.password && (
                <p className="text-red-400 text-xs mt-1">{errors.password.message}</p>
              )}
            </div>

            <div>
              <input
                {...register('confirm', {
                  required: 'Parolni tasdiqlang',
                  validate: (v) => v === password || 'Parollar mos emas',
                })}
                type="password"
                placeholder="Parolni tasdiqlang"
                className="input"
              />
              {errors.confirm && (
                <p className="text-red-400 text-xs mt-1">{errors.confirm.message}</p>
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
                  Ro'yxatdan o'tilmoqda...
                </span>
              ) : 'Ro\'yxatdan o\'tish'}
            </button>
          </form>
        </div>

        <p className="text-center text-white/40 text-sm mt-6">
          Hisob bormi?{' '}
          <Link to="/login" className="text-primary hover:underline">
            Kirish
          </Link>
        </p>
      </div>
    </div>
  )
}
