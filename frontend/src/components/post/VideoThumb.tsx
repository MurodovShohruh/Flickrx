import { useEffect, useRef, useState } from 'react'

interface Props {
  src: string
  className?: string
}

export default function VideoThumb({ src, className }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    const video = document.createElement('video')
    video.muted = true
    video.preload = 'metadata'
    video.src = src

    video.addEventListener('loadeddata', () => {
      video.currentTime = 1
    })

    video.addEventListener('seeked', () => {
      const canvas = canvasRef.current
      if (!canvas) return
      canvas.width = video.videoWidth || 320
      canvas.height = video.videoHeight || 320
      const ctx = canvas.getContext('2d')
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
        setLoaded(true)
      }
    })

    video.load()
  }, [src])

  return (
    <canvas
      ref={canvasRef}
      className={className}
      style={{
        objectFit: 'cover',
        opacity: loaded ? 1 : 0,
        transition: 'opacity 0.3s',
      }}
    />
  )
}
