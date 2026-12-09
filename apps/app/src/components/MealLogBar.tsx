import { useRef, useState } from 'react';
import { Camera, Image as ImageIcon, Send } from 'lucide-react';

interface MealLogBarProps {
  analyzing: boolean;
  onSubmitText: (text: string) => void;
  onSubmitPhoto: (base64: string, mimeType: string) => void;
}

export function MealLogBar({ analyzing, onSubmitText, onSubmitPhoto }: MealLogBarProps) {
  const [text, setText] = useState('');
  const galleryRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onSubmitPhoto(reader.result, file.type || 'image/jpeg');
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
  };

  return (
    <form
      onSubmit={handleSubmit}
      style={{
        position: 'fixed',
        bottom: 'calc(12px + env(safe-area-inset-bottom))',
        left: '50%',
        transform: 'translateX(-50%)',
        width: 'calc(100% - 32px)',
        maxWidth: 448,
        background: '#ffffff',
        borderRadius: 20,
        boxShadow: '0 6px 24px rgba(27, 36, 19, 0.14)',
        padding: '10px 12px',
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        zIndex: 30,
      }}
    >
      <input
        type="text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={analyzing ? 'Analyzing meal...' : 'What did you eat?'}
        disabled={analyzing}
        style={{
          flex: 1,
          border: 'none',
          outline: 'none',
          fontSize: 15,
          background: 'transparent',
          color: 'var(--zc-text)',
        }}
      />

      {text.trim() ? (
        <button
          type="submit"
          disabled={analyzing}
          aria-label="Log meal"
          style={{
            background: 'var(--zc-primary)',
            color: '#ffffff',
            border: 'none',
            borderRadius: '50%',
            width: 36,
            height: 36,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
          }}
        >
          <Send size={16} />
        </button>
      ) : (
        <>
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
            disabled={analyzing}
            aria-label="Upload meal photo"
            onClick={() => galleryRef.current?.click()}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--zc-text-muted)',
              cursor: 'pointer',
              padding: 6,
            }}
          >
            <ImageIcon size={20} />
          </button>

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
            disabled={analyzing}
            aria-label="Take meal photo"
            onClick={() => cameraRef.current?.click()}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--zc-text-muted)',
              cursor: 'pointer',
              padding: 6,
            }}
          >
            <Camera size={20} />
          </button>
        </>
      )}
    </form>
  );
}
