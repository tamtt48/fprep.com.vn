export const MAX_AVATAR_FILE_SIZE_BYTES = 1 * 1024 * 1024; // 1MB

export function validateAvatarFile(file: File): void {
  if (!file.type.startsWith('image/')) {
    throw new Error('Vui lòng chọn tệp hình ảnh (JPG, PNG, WEBP).');
  }
  if (file.size > MAX_AVATAR_FILE_SIZE_BYTES) {
    throw new Error('Dung lượng ảnh đại diện tối đa 1MB. Vui lòng chọn ảnh nhỏ hơn.');
  }
}

/**
 * Nén và cắt vuông ảnh đại diện trước khi tải lên.
 */
export async function compressAvatarFile(file: File): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 320;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(file);
          return;
        }
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        canvas.toBlob(
          (blob) => {
            if (blob) resolve(blob);
            else resolve(file);
          },
          'image/jpeg',
          0.85
        );
      };
      img.onerror = () => reject(new Error('Không thể đọc định dạng ảnh này.'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Không thể đọc tệp ảnh.'));
    reader.readAsDataURL(file);
  });
}

export const STUDENT_AVATAR_SYNC_EVENT = 'fprep_student_avatar_sync';

export function broadcastStudentAvatarSync(avatarUrl: string | null) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent(STUDENT_AVATAR_SYNC_EVENT, { detail: { avatarUrl } })
  );
}

/**
 * Nén, tải ảnh lên storage và lưu avatar_url vào hồ sơ học sinh.
 */
export async function uploadStudentAvatar(
  file: File,
  studentId: string
): Promise<string> {
  validateAvatarFile(file);

  const compressed = await compressAvatarFile(file);
  if (compressed.size > MAX_AVATAR_FILE_SIZE_BYTES) {
    throw new Error('Dung lượng ảnh đại diện sau khi nén vượt quá 1MB. Vui lòng chọn ảnh khác.');
  }
  const formData = new FormData();
  formData.append('file', compressed, `avatar_${studentId}.jpg`);
  formData.append('folder', 'fprep_student_avatars');

  const uploadRes = await fetch('/api/upload', {
    method: 'POST',
    body: formData,
  });
  const uploadData = await uploadRes.json();

  if (!uploadRes.ok || !uploadData.url) {
    throw new Error(uploadData.error || 'Tải ảnh lên thất bại.');
  }

  const finalUrl = String(uploadData.url);

  const saveRes = await fetch('/api/student/profile-settings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ avatar_url: finalUrl }),
  });

  if (!saveRes.ok) {
    console.warn('Lưu ảnh vào server chưa hoàn tất, đã lưu cục bộ.');
  }

  broadcastStudentAvatarSync(finalUrl);
  return finalUrl;
}
