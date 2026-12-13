import { useRef, useState } from 'react';
import { Camera, Image as ImageIcon, Send, X } from 'lucide-react';

interface QuickLogSheetProps {
  open: boolean;
  analyzing: boolean;
  onClose: () => void;
  onSubmitText: (text: string) => void;
  onSubmitPhoto: (base64: string, mimeType: string) => void;
}

export function QuickLogSheet({
  open,
  analyzing,
  onClose,
  onSubmitText,
  onSubmitPhoto,
}: QuickLogSheetProps) {
  const [text, setText] = useState('');
  const galleryRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onSubmitPhoto(reader.result, file.type || 'image/jpeg');
        onClose();
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || analyzing) return;
    onSubmitText(trimmed);
    setText('');
    onClose();
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(20, 23, 26, 0.4)',
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'center',
        zIndex: 55,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: 'var(--zc-surface)',
          width: '100%',
          maxWidth: 480,
          borderTopLeftRadius: 26,
          borderTopRightRadius: 26,
          padding: '20px 20px calc(24px + env(safe-area-inset-bottom))',
          boxShadow: '0 -8px 32px rgba(0,0,0,0.12)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <strong style={{ fontSize: 17 }}>Log a Meal</strong>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: 4 }}
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
          <input
            className="zc-input"
            type="text"
            autoFocus
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="e.g. 2 eggs, 2 toast & coffee"
            disabled={analyzing}
          />
          <button
            type="submit"
            disabled={analyzing || !text.trim()}
            aria-label="Analyze meal"
            style={{
              background: 'var(--zc-btn-bg)',
              color: 'var(--zc-btn-fg)',
              border: 'none',
              borderRadius: 14,
              padding: '0 16px',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              opacity: analyzing || !text.trim() ? 0.45 : 1,
            }}
          >
            <Send size={18} />
          </button>
        </form>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <input
            ref={cameraRef}
            type="file"
            accept="image/*"
            capture="environment"
            hidden
            onChange={(e) => {
              handleFile(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            className="zc-btn-outline"
            onClick={() => cameraRef.current?.click()}
            style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
          >
            <Camera size={17} /> Take Photo
          </button>

          <input
            ref={galleryRef}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              handleFile(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            className="zc-btn-outline"
            onClick={() => galleryRef.current?.click()}
            style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
          >
            <ImageIcon size={17} /> Upload Photo
          </button>
        </div>
      </div>
    </div>
  );
}
