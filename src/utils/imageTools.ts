import type { CustomImageSlotId } from '../types/korean';

export const DEFAULT_IMAGE_PATHS = {
  mascotAvatar: '/src/assets/images/mascot_tori_bear_1796288623060.jpg',
  heroBanner: '/src/assets/images/hero_seoul_study_cafe_1796288622582.jpg',
  cardDictionary: '/src/assets/images/card_convenience_store_1796288624265.jpg',
  cardFlashcards: '/src/assets/images/card_flashcard_desk_1796288624660.jpg',
  cardSpeaking: '/src/assets/images/card_cafe_speaking_1796288624982.jpg',
  cardTopik: '/src/assets/images/card_topik_library_1796288624713.jpg',
} as const;

export interface ImageSlotMeta {
  id: CustomImageSlotId;
  label: string;
  description: string;
  aspectHint: string;
  maxDim: number;
  defaultPreview?: string;
}

export const IMAGE_SLOT_META: ImageSlotMeta[] = [
  {
    id: 'homeWallpaper',
    label: 'Hình nền Trang chủ',
    description: 'Ảnh phủ toàn màn hình Trang chủ (tùy chọn, có lớp làm dịu giữ chữ dễ đọc)',
    aspectHint: 'Khuyến nghị ảnh ngang 16:9',
    maxDim: 1280,
  },
  {
    id: 'heroBanner',
    label: 'Ảnh bìa Trang chủ (Hero)',
    description: 'Khung ảnh lớn bên phải phần lời chào đầu Trang chủ',
    aspectHint: 'Tỷ lệ ngang 16:10 hoặc 4:3',
    maxDim: 1100,
    defaultPreview: DEFAULT_IMAGE_PATHS.heroBanner,
  },
  {
    id: 'mascotAvatar',
    label: 'Ảnh đại diện Mascot',
    description: 'Hình tròn/bo góc nhỏ cạnh lời chào người học trên Trang chủ',
    aspectHint: 'Tỷ lệ vuông 1:1',
    maxDim: 480,
    defaultPreview: DEFAULT_IMAGE_PATHS.mascotAvatar,
  },
  {
    id: 'cardDictionary',
    label: 'Thẻ 01 · Tra cứu',
    description: 'Ảnh minh họa thẻ Từ điển tiếng Hàn',
    aspectHint: 'Tỷ lệ ngang 16:10',
    maxDim: 760,
    defaultPreview: DEFAULT_IMAGE_PATHS.cardDictionary,
  },
  {
    id: 'cardFlashcards',
    label: 'Thẻ 02 · Ghi nhớ',
    description: 'Ảnh minh họa thẻ Flashcard thông minh',
    aspectHint: 'Tỷ lệ ngang 16:10',
    maxDim: 760,
    defaultPreview: DEFAULT_IMAGE_PATHS.cardFlashcards,
  },
  {
    id: 'cardSpeaking',
    label: 'Thẻ 03 · Đọc âm',
    description: 'Ảnh minh họa thẻ Luyện nghe & phát âm',
    aspectHint: 'Tỷ lệ ngang 16:10',
    maxDim: 760,
    defaultPreview: DEFAULT_IMAGE_PATHS.cardSpeaking,
  },
  {
    id: 'cardQuiz',
    label: 'Thẻ 04 · Kiểm tra',
    description: 'Thay minh họa văn phòng phẩm mặc định của thẻ Quiz bằng ảnh tùy chọn',
    aspectHint: 'Tỷ lệ ngang 16:10',
    maxDim: 760,
  },
  {
    id: 'cardTopik',
    label: 'Thẻ 05 · Thi thử TOPIK',
    description: 'Ảnh minh họa thẻ Mô phỏng kỳ thi TOPIK',
    aspectHint: 'Tỷ lệ ngang 16:10',
    maxDim: 760,
    defaultPreview: DEFAULT_IMAGE_PATHS.cardTopik,
  },
];

function svgToDataUrl(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const PRESET_SAKURA_SVG = svgToDataUrl(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#FDF2F5"/><stop offset="55%" stop-color="#F7C7D8"/><stop offset="100%" stop-color="#DED4F8"/></linearGradient></defs><rect width="800" height="500" fill="url(#g)"/><circle cx="140" cy="110" r="85" fill="#FFFFFF" opacity="0.45"/><circle cx="670" cy="390" r="120" fill="#FFFFFF" opacity="0.35"/><circle cx="460" cy="140" r="45" fill="#FBE9AC" opacity="0.55"/></svg>`,
);

const PRESET_MINT_GRID_SVG = svgToDataUrl(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#EFFAF6"/><stop offset="100%" stop-color="#C6EDE0"/></linearGradient><pattern id="p" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M 40 0 L 0 0 0 40" fill="none" stroke="#268768" stroke-opacity="0.12" stroke-width="1"/></pattern></defs><rect width="800" height="500" fill="url(#g)"/><rect width="800" height="500" fill="url(#p)"/><circle cx="620" cy="130" r="90" fill="#FBE9AC" opacity="0.45"/></svg>`,
);

const PRESET_NIGHT_STARS_SVG = svgToDataUrl(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#1D1826"/><stop offset="55%" stop-color="#2D233D"/><stop offset="100%" stop-color="#3E2839"/></linearGradient></defs><rect width="800" height="500" fill="url(#g)"/><circle cx="120" cy="90" r="3" fill="#FBE9AC" opacity="0.8"/><circle cx="290" cy="60" r="2" fill="#F7C7D8" opacity="0.8"/><circle cx="640" cy="110" r="3.5" fill="#C6EDE0" opacity="0.75"/><circle cx="510" cy="210" r="2" fill="#FFFFFF" opacity="0.65"/><circle cx="710" cy="310" r="2.5" fill="#FBE9AC" opacity="0.7"/><circle cx="190" cy="360" r="2" fill="#DED4F8" opacity="0.75"/></svg>`,
);

export interface PresetImageItem {
  id: string;
  label: string;
  category: string;
  url: string;
}

export const PRESET_IMAGE_GALLERY: PresetImageItem[] = [
  {
    id: 'preset_seoul_cafe',
    label: 'Quán cà phê học Seoul',
    category: 'Minh họa có sẵn',
    url: DEFAULT_IMAGE_PATHS.heroBanner,
  },
  {
    id: 'preset_tori_bear',
    label: 'Gấu Tori Pastel',
    category: 'Mascot có sẵn',
    url: DEFAULT_IMAGE_PATHS.mascotAvatar,
  },
  {
    id: 'preset_conv_store',
    label: 'Cửa hàng tiện lợi Hàn',
    category: 'Minh họa có sẵn',
    url: DEFAULT_IMAGE_PATHS.cardDictionary,
  },
  {
    id: 'preset_flashcard_desk',
    label: 'Góc bàn học Flashcard',
    category: 'Minh họa có sẵn',
    url: DEFAULT_IMAGE_PATHS.cardFlashcards,
  },
  {
    id: 'preset_cafe_speaking',
    label: 'Quán trà chiều luyện nói',
    category: 'Minh họa có sẵn',
    url: DEFAULT_IMAGE_PATHS.cardSpeaking,
  },
  {
    id: 'preset_topik_library',
    label: 'Thư viện ôn thi TOPIK',
    category: 'Minh họa có sẵn',
    url: DEFAULT_IMAGE_PATHS.cardTopik,
  },
  {
    id: 'preset_sakura_sky',
    label: 'Bầu trời Anh Đào Pastel',
    category: 'Hình nền dịu mắt',
    url: PRESET_SAKURA_SVG,
  },
  {
    id: 'preset_mint_grid',
    label: 'Sổ caro Xanh Bạc Hà',
    category: 'Hình nền dịu mắt',
    url: PRESET_MINT_GRID_SVG,
  },
  {
    id: 'preset_night_stars',
    label: 'Đêm sao Seoul',
    category: 'Hình nền tối',
    url: PRESET_NIGHT_STARS_SVG,
  },
];

export function validateImageUrl(raw: string): {
  valid: boolean;
  normalized: string;
  error?: string;
} {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: false, normalized: '', error: 'Vui lòng nhập đường dẫn URL ảnh.' };
  }
  if (trimmed.startsWith('/src/assets/') || trimmed.startsWith('data:image/')) {
    return { valid: true, normalized: trimmed };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return {
        valid: false,
        normalized: '',
        error: 'Chỉ hỗ trợ đường dẫn ảnh bắt đầu bằng https:// hoặc http://.',
      };
    }
    return { valid: true, normalized: parsed.toString() };
  } catch {
    return {
      valid: false,
      normalized: '',
      error: 'Đường dẫn URL chưa đúng định dạng. Ví dụ: https://example.com/anh.jpg',
    };
  }
}

export async function compressImageFile(
  file: File,
  maxDim = 960,
  quality = 0.82,
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Tệp vừa chọn không phải là hình ảnh hợp lệ.');
  }

  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        if (!w || !h) {
          URL.revokeObjectURL(objectUrl);
          reject(new Error('Không thể đọc kích thước hình ảnh.'));
          return;
        }
        const scale = Math.min(1, maxDim / Math.max(w, h));
        const targetW = Math.max(1, Math.round(w * scale));
        const targetH = Math.max(1, Math.round(h * scale));

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          reject(new Error('Trình duyệt không hỗ trợ xử lý ảnh Canvas.'));
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);

        let dataUrl = canvas.toDataURL('image/webp', quality);
        if (!dataUrl.startsWith('data:image/webp')) {
          dataUrl = canvas.toDataURL('image/jpeg', quality);
        }
        URL.revokeObjectURL(objectUrl);
        resolve(dataUrl);
      } catch {
        URL.revokeObjectURL(objectUrl);
        reject(new Error('Không thể nén hình ảnh này. Vui lòng thử ảnh khác.'));
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Không thể đọc tệp ảnh vừa chọn.'));
    };
    img.src = objectUrl;
  });
}
