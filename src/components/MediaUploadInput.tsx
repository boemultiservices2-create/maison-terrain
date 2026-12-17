import React, { useRef, useState } from 'react';
import { Image as ImageIcon, Upload, Film } from 'lucide-react';
import { STUDIO_MEDIA_LIBRARY } from '../data/defaultData';
import { compressImageFile } from '../utils/imageCompress';

interface MediaUploadInputProps {
  label: string;
  value: string;
  mediaType?: 'image' | 'video';
  allowVideo?: boolean;
  onChange: (url: string, mediaType?: 'image' | 'video') => void;
}

export const MediaUploadInput: React.FC<MediaUploadInputProps> = ({
  label,
  value,
  mediaType = 'image',
  allowVideo = false,
  onChange,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showGallery, setShowGallery] = useState(false);
  const [uploading, setUploading] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      if (file.type.startsWith('video/') && allowVideo) {
        const videoUrl = URL.createObjectURL(file);
        onChange(videoUrl, 'video');
      } else {
        const dataUrl = await compressImageFile(file);
        onChange(dataUrl, 'image');
      }
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">{label}</label>
        {allowVideo && (
          <div className="flex items-center gap-1 rounded-md bg-zinc-100 dark:bg-zinc-800 p-0.5">
            <button
              type="button"
              onClick={() => onChange(value, 'image')}
              className={`px-2 py-0.5 text-[11px] font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                mediaType === 'image'
                  ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 shadow-xs'
                  : 'text-zinc-500 hover:text-zinc-900'
              }`}
            >
              Photo
            </button>
            <button
              type="button"
              onClick={() => onChange(value, 'video')}
              className={`px-2 py-0.5 text-[11px] font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                mediaType === 'video'
                  ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 shadow-xs'
                  : 'text-zinc-500 hover:text-zinc-900'
              }`}
            >
              Vidéo
            </button>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value, mediaType)}
          placeholder={mediaType === 'video' ? 'URL vidéo (.mp4, .webm)...' : 'URL de l’image ou chemin...'}
          className="flex-1 min-w-0 px-2.5 py-1.5 text-xs rounded-md border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
        />
        <input
          ref={fileInputRef}
          type="file"
          accept={allowVideo ? 'image/*,video/mp4,video/webm' : 'image/*'}
          onChange={handleFileChange}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          title="Importer un fichier"
          className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 flex items-center gap-1 whitespace-nowrap shrink-0"
        >
          {mediaType === 'video' ? <Film className="w-3.5 h-3.5" /> : <Upload className="w-3.5 h-3.5" />}
          <span>{uploading ? '...' : 'Importer'}</span>
        </button>
        <button
          type="button"
          onClick={() => setShowGallery((prev) => !prev)}
          title="Bibliothèque du studio"
          className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 flex items-center gap-1 whitespace-nowrap shrink-0"
        >
          <ImageIcon className="w-3.5 h-3.5" />
          <span>Studio</span>
        </button>
      </div>

      {showGallery && (
        <div className="grid grid-cols-3 gap-1.5 p-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900">
          {STUDIO_MEDIA_LIBRARY.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onChange(item.url, 'image');
                setShowGallery(false);
              }}
              className="group relative aspect-[4/3] overflow-hidden rounded border border-zinc-200 dark:border-zinc-700 hover:border-blue-600 focus:outline-none"
              title={item.label}
            >
              <img
                src={item.url}
                alt={item.label}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
