/** Chỉ hiển thị ảnh nội bộ (/images/...) hoặc ảnh đã nhúng (data:image/...), không tải ảnh từ trang ngoài. */
export function isSafeQuestionImage(src: string | undefined): src is string {
  if (!src) return false;
  return /^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(src) || /^\/images\/[\w\-/.]+$/.test(src);
}

interface QuestionImageProps {
  src?: string;
  alt?: string;
  className?: string;
}

export function QuestionImage({ src, alt, className }: QuestionImageProps) {
  if (!isSafeQuestionImage(src)) return null;
  return (
    <figure className={`q-image ${className ?? ''}`}>
      <img src={src} alt={alt || 'Hình minh họa câu hỏi'} loading="lazy" decoding="async" />
    </figure>
  );
}

/** Nén ảnh câu hỏi về tối đa 900px, JPEG chất lượng 0.82 để đề lưu gọn trong database. */
export function compressQuestionImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Vui lòng chọn file ảnh.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Không đọc được ảnh.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('File ảnh không hợp lệ.'));
      img.onload = () => {
        const maxDim = 900;
        let w = img.width;
        let h = img.height;
        if (w > maxDim || h > maxDim) {
          const r = Math.min(maxDim / w, maxDim / h);
          w = Math.round(w * r);
          h = Math.round(h * r);
        }
        const off = document.createElement('canvas');
        off.width = w;
        off.height = h;
        const ctx = off.getContext('2d');
        if (!ctx) return reject(new Error('Lỗi xử lý ảnh.'));
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(off.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
