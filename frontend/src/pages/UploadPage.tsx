import { useState, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import { HiCloudArrowUp, HiXMark } from 'react-icons/hi2'
import { postsApi } from '../api/posts'

interface FormData {
  caption: string
  hashtags: string
}

export default function UploadPage() {
  const navigate = useNavigate()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [dragging, setDragging] = useState(false)

  const { register, handleSubmit } = useForm<FormData>()

  const handleFile = (selected: File) => {
    const isVideo = selected.type.startsWith('video/')
    const isImage = selected.type.startsWith('image/')

    if (!isVideo && !isImage) {
      toast.error('Faqat video yoki rasm yuklanadi')
      return
    }
    if (isImage && selected.size > 10 * 1024 * 1024) {
      toast.error('Rasm 10 MB dan katta bo\'lmasligi kerak')
      return
    }
    if (isVideo && selected.size > 500 * 1024 * 1024) {
      toast.error('Video 500 MB dan katta bo\'lmasligi kerak')
      return
    }

    setFile(selected)
    setPreview(URL.createObjectURL(selected))
  }

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragging(false)
    const dropped = e.dataTransfer.files[0]
    if (dropped) handleFile(dropped)
  }, [])

  const onSubmit = async (data: FormData) => {
    if (!file) return toast.error('Fayl tanlang')

    const formData = new FormData()
    formData.append('file', file)
    if (data.caption) formData.append('caption', data.caption)
    if (data.hashtags) formData.append('hashtags', data.hashtags)

    try {
      setUploading(true)
      // Progress simulation
      const interval = setInterval(() => {
        setProgress((p) => (p < 90 ? p + 10 : p))
      }, 300)

      await postsApi.upload(formData)
      clearInterval(interval)
      setProgress(100)

      toast.success('Kontent muvaffaqiyatli yuklandi!')
      navigate('/')
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Yuklashda xato')
    } finally {
      setUploading(false)
      setProgress(0)
    }
  }

  return (
    <div>
      <h1 className="text-xl font-bold mb-6">Kontent yuklash</h1>

      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">

        {/* Drop zone */}
        {!preview ? (
          <div
            className={`border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer transition-colors ${
              dragging
                ? 'border-primary bg-primary/10'
                : 'border-dark-border hover:border-primary/50'
            }`}
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
          >
            <HiCloudArrowUp className="text-5xl text-white/30 mx-auto mb-4" />
            <p className="font-medium mb-1">Fayl tanlash yoki shu yerga tashlang</p>
            <p className="text-white/40 text-sm">
              Video: MP4, WebM (max 500 MB) · Rasm: JPG, PNG, WebP (max 10 MB)
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept="video/mp4,video/webm,image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
            />
          </div>
        ) : (
          <div className="relative rounded-2xl overflow-hidden bg-dark-card">
            {file?.type.startsWith('video/') ? (
              <video
                src={preview}
                controls
                className="w-full max-h-80 object-contain"
              />
            ) : (
              <img
                src={preview}
                alt="Preview"
                className="w-full max-h-80 object-contain"
              />
            )}
            <button
              type="button"
              onClick={() => { setFile(null); setPreview(null) }}
              className="absolute top-3 right-3 w-8 h-8 bg-black/60 rounded-full flex items-center justify-center hover:bg-black/80 transition-colors"
            >
              <HiXMark className="text-white" />
            </button>
            <div className="p-3 text-sm text-white/60">
              {file?.name} · {((file?.size || 0) / 1024 / 1024).toFixed(1)} MB
            </div>
          </div>
        )}

        {/* Caption */}
        <div>
          <textarea
            {...register('caption')}
            placeholder="Tavsif yozing (ixtiyoriy)"
            rows={3}
            className="input resize-none"
            maxLength={2200}
          />
        </div>

        {/* Hashtags */}
        <div>
          <input
            {...register('hashtags')}
            placeholder="#hashtag1, #hashtag2 (ixtiyoriy)"
            className="input"
          />
          <p className="text-white/30 text-xs mt-1">Vergul bilan ajrating</p>
        </div>

        {/* Progress */}
        {uploading && (
          <div>
            <div className="flex justify-between text-sm text-white/60 mb-1">
              <span>Yuklanmoqda...</span>
              <span>{progress}%</span>
            </div>
            <div className="h-1.5 bg-dark-border rounded-full overflow-hidden">
              <div
                className="h-full bg-primary rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        {/* Submit */}
        <button
          type="submit"
          disabled={uploading || !file}
          className="btn-primary disabled:opacity-50"
        >
          {uploading ? 'Yuklanmoqda...' : 'Yuklash'}
        </button>
      </form>
    </div>
  )
}
