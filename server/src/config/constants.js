export const CATEGORIES = [
  { value: 'blouse', label: 'Blouse', description: 'Tailored and hand-embroidered blouses crafted for a precise fit.' },
  { value: 'kurti', label: 'Kurti', description: 'Everyday and festive kurtis in breathable handloom and fine cottons.' },
  { value: 'lehenga', label: 'Lehenga', description: 'Bespoke bridal and occasion lehengas finished with detailed needlework.' },
  { value: 'gown', label: 'Gown', description: 'Custom-fitted evening and festive gowns with clean, flowing silhouettes.' },
  { value: 'saree', label: 'Saree', description: 'Curated sarees paired with bespoke blouse tailoring and finishing.' },
  { value: 'salwar_suit', label: 'Salwar Suit', description: 'Classic and contemporary salwar suits stitched to personal measurements.' },
  { value: 'women_wear', label: 'Women Wear', description: 'Custom-stitched women’s garments and seasonal tailoring commissions.' },
];

export const CATEGORY_VALUES = CATEGORIES.map((c) => c.value);

export const CATEGORY_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.value, c]));

export const AVAILABILITY_VALUES = ['available', 'unavailable'];

export const APPOINTMENT_STATUSES = ['pending', 'approved', 'rejected'];

export const DEFAULT_SERVICE_TYPE = 'Tailoring service';
export const SUPPORTED_SERVICE_TYPES = [
  'Tailoring service',
  'Bridal & occasion tailoring',
  'Embroidery & handwork',
  'Custom alterations',
];

export const UPLOAD_POLICY = {
  maxFileSizeBytes: 8 * 1024 * 1024,
  maxImagesPerProduct: 10,
  allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
  cloudinaryFolderPrefix: 'sudhabelur/products',
};

export const STATUS_NEXT_STEP_COPY = {
  pending:
    'Your appointment request has been received and is awaiting review by SudhaBelur. No appointment slot is confirmed yet; we will contact you manually if approved.',
  approved:
    'Your appointment request has been approved. SudhaBelur will contact you manually using the phone number you provided to coordinate next steps.',
  rejected:
    'We are unable to accommodate this appointment request at the moment. Please reach out via our Contact Us page if you would like to discuss alternatives.',
};
