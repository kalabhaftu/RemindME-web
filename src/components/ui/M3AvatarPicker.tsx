'use client'

import { useRef, useState } from 'react'
import Image from 'next/image'
import { Upload } from '@/components/ui/MaterialIcons'
import { M3Button } from '@/components/ui/Button'

const UPLOAD_ERROR = 'Image upload failed. Choose the image again to retry.'

type M3AvatarPickerProps = {
  value: string
  onChange: (url: string) => void
  onError: (message: string) => void
}

export function M3AvatarPicker({ value, onChange, onError }: M3AvatarPickerProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)

  const chooseImage = async (file: File) => {
    setUploading(true)
    try {
      const formData = new FormData()
      formData.append('file', file)
      const response = await fetch('/api/cloudinary/upload', { method: 'POST', body: formData })
      if (!response.ok) {
        onError(UPLOAD_ERROR)
        return
      }

      const data: unknown = await response.json()
      const url = data && typeof data === 'object' && 'url' in data && typeof data.url === 'string'
        ? data.url
        : ''
      if (!url) {
        onError(UPLOAD_ERROR)
        return
      }

      onChange(url)
      onError('')
    } catch {
      onError(UPLOAD_ERROR)
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="flex min-w-0 items-center gap-4" aria-busy={uploading}>
      <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border border-outline-variant bg-surface-container-low">
        {value ? (
          <Image src={value} alt="Selected avatar" width={64} height={64} unoptimized className="h-full w-full object-cover" />
        ) : (
          <span className="text-xs text-on-surface-variant">No image</span>
        )}
      </div>
      <div className="grid min-w-0 gap-2">
        <span className="m3-type-label-large text-on-surface-variant">Avatar</span>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          hidden
          aria-label="Choose avatar image"
          onChange={(event) => {
            const input = event.currentTarget
            const file = input.files?.[0]
            input.value = ''
            if (file) void chooseImage(file)
          }}
        />
        <M3Button
          type="button"
          variant="outlined"
          leadingIcon={<Upload size={18} />}
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
        >
          {uploading ? 'Uploading image…' : value ? 'Change image' : 'Choose image'}
        </M3Button>
      </div>
    </div>
  )
}
