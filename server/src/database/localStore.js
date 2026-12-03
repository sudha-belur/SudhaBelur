import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { env } from '../config/env.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../../data');
const DB_FILE = path.join(DATA_DIR, 'local-db.json');

let writeQueue = Promise.resolve();

function createInitialSeedData() {
  const now = new Date().toISOString();
  const adminId = '11111111-1111-4111-8111-111111111111';
  const adminAuthId = '22222222-2222-4222-8222-222222222222';

  const products = [
    {
      id: 'a0000001-0000-4000-8000-000000000001',
      name: 'Zardozi Silk Bridal Blouse',
      slug: 'zardozi-silk-bridal-blouse',
      category: 'blouse',
      description:
        'Custom-tailored raw silk blouse finished with subtle hand-worked zardozi motifs along the neckline and sleeves.',
      price: 3800,
      availability: 'available',
      is_published: true,
      sort_order: 1,
      created_at: now,
      updated_at: now,
    },
    {
      id: 'a0000001-0000-4000-8000-000000000002',
      name: 'Handloom Cotton Mandarin Kurti',
      slug: 'handloom-cotton-mandarin-kurti',
      category: 'kurti',
      description:
        'Breathable handloom cotton-linen kurti cut to personal measurements with delicate tone-on-tone needlework.',
      price: 2450,
      availability: 'available',
      is_published: true,
      sort_order: 2,
      created_at: now,
      updated_at: now,
    },
    {
      id: 'a0000001-0000-4000-8000-000000000003',
      name: 'Ivory Raw Silk Bridal Lehenga',
      slug: 'ivory-raw-silk-bridal-lehenga',
      category: 'lehenga',
      description:
        'Bespoke multi-panel raw silk lehenga with muted antique border detailing. Final pricing depends on embroidery density and fabric selection.',
      price: null,
      availability: 'available',
      is_published: true,
      sort_order: 3,
      created_at: now,
      updated_at: now,
    },
    {
      id: 'a0000001-0000-4000-8000-000000000004',
      name: 'Champagne Silk Draped Evening Gown',
      slug: 'champagne-silk-draped-evening-gown',
      category: 'gown',
      description:
        'Floor-length tailored silk gown with soft cowl draping and hand-finished seams.',
      price: 14500,
      availability: 'available',
      is_published: true,
      sort_order: 4,
      created_at: now,
      updated_at: now,
    },
    {
      id: 'a0000001-0000-4000-8000-000000000005',
      name: 'Mysore Silk Saree & Custom Blouse Set',
      slug: 'mysore-silk-saree-custom-blouse-set',
      category: 'saree',
      description:
        'Pure Mysore silk saree paired with bespoke saree fall, edging, and custom-fitted matching blouse tailoring.',
      price: null,
      availability: 'available',
      is_published: true,
      sort_order: 5,
      created_at: now,
      updated_at: now,
    },
    {
      id: 'a0000001-0000-4000-8000-000000000006',
      name: 'Chanderi Embroidered Salwar Suit',
      slug: 'chanderi-embroidered-salwar-suit',
      category: 'salwar_suit',
      description:
        'Oatmeal Chanderi three-piece salwar suit with fine neckline threadwork and custom-fitted trousers.',
      price: 5400,
      availability: 'available',
      is_published: true,
      sort_order: 6,
      created_at: now,
      updated_at: now,
    },
    {
      id: 'a0000001-0000-4000-8000-000000000007',
      name: 'Tailored Linen Co-ord Ensemble',
      slug: 'tailored-linen-coord-ensemble',
      category: 'women_wear',
      description:
        'Structured women’s linen tailoring tailored to individual silhouette and comfort preferences.',
      price: 4900,
      availability: 'unavailable',
      is_published: true,
      sort_order: 7,
      created_at: now,
      updated_at: now,
    },
    {
      id: 'a0000001-0000-4000-8000-000000000008',
      name: 'Atelier Draft Sample Dress',
      slug: 'atelier-draft-sample-dress',
      category: 'women_wear',
      description: 'Internal unpublished sample record.',
      price: 3000,
      availability: 'available',
      is_published: false,
      sort_order: 8,
      created_at: now,
      updated_at: now,
    },
  ];

  const product_images = [
    {
      id: 'b0000001-0000-4000-8000-000000000001',
      product_id: 'a0000001-0000-4000-8000-000000000001',
      cloudinary_public_id: 'seed/cat-blouse-1',
      image_url: '/images/cat-blouse.jpg',
      alt_text: 'Hand-embroidered silk bridal blouse on linen form',
      sort_order: 0,
      created_at: now,
    },
    {
      id: 'b0000001-0000-4000-8000-000000000002',
      product_id: 'a0000001-0000-4000-8000-000000000001',
      cloudinary_public_id: 'seed/cat-blouse-2',
      image_url: '/images/hero-atelier.jpg',
      alt_text: 'Silk fabric and hand embroidery detail at SudhaBelur workbench',
      sort_order: 1,
      created_at: now,
    },
    {
      id: 'b0000001-0000-4000-8000-000000000003',
      product_id: 'a0000001-0000-4000-8000-000000000002',
      cloudinary_public_id: 'seed/cat-kurti-1',
      image_url: '/images/cat-kurti.jpg',
      alt_text: 'Handloom cotton mandarin collar kurti',
      sort_order: 0,
      created_at: now,
    },
    {
      id: 'b0000001-0000-4000-8000-000000000004',
      product_id: 'a0000001-0000-4000-8000-000000000003',
      cloudinary_public_id: 'seed/cat-lehenga-1',
      image_url: '/images/cat-lehenga.jpg',
      alt_text: 'Ivory raw silk bridal lehenga with zardozi border',
      sort_order: 0,
      created_at: now,
    },
    {
      id: 'b0000001-0000-4000-8000-000000000005',
      product_id: 'a0000001-0000-4000-8000-000000000004',
      cloudinary_public_id: 'seed/cat-gown-1',
      image_url: '/images/cat-gown.jpg',
      alt_text: 'Champagne silk draped evening gown',
      sort_order: 0,
      created_at: now,
    },
    {
      id: 'b0000001-0000-4000-8000-000000000006',
      product_id: 'a0000001-0000-4000-8000-000000000005',
      cloudinary_public_id: 'seed/cat-saree-1',
      image_url: '/images/cat-saree.jpg',
      alt_text: 'Mysore silk saree in ivory with muted terracotta border',
      sort_order: 0,
      created_at: now,
    },
    {
      id: 'b0000001-0000-4000-8000-000000000007',
      product_id: 'a0000001-0000-4000-8000-000000000006',
      cloudinary_public_id: 'seed/cat-salwar-suit-1',
      image_url: '/images/cat-salwar-suit.jpg',
      alt_text: 'Chanderi embroidered salwar suit in warm beige',
      sort_order: 0,
      created_at: now,
    },
    {
      id: 'b0000001-0000-4000-8000-000000000008',
      product_id: 'a0000001-0000-4000-8000-000000000007',
      cloudinary_public_id: 'seed/cat-women-wear-1',
      image_url: '/images/cat-women-wear.jpg',
      alt_text: 'Tailored linen garments on wooden atelier rail',
      sort_order: 0,
      created_at: now,
    },
    {
      id: 'b0000001-0000-4000-8000-000000000009',
      product_id: 'a0000001-0000-4000-8000-000000000008',
      cloudinary_public_id: 'seed/draft-1',
      image_url: '/images/cat-women-wear.jpg',
      alt_text: 'Draft women wear garment',
      sort_order: 0,
      created_at: now,
    },
  ];

  return {
    admin_users: [
      {
        id: adminId,
        auth_user_id: adminAuthId,
        username: env.admin.username,
        phone: env.admin.phone,
        role: 'admin',
        is_active: true,
        created_at: now,
      },
    ],
    products,
    product_images,
    appointments: [],
    appointment_status_history: [],
    audit_logs: [],
    cloudinary_cleanup_queue: [],
    site_settings: {
      id: 'c0000001-0000-4000-8000-000000000001',
      business_name: 'SudhaBelur',
      contact_phone: 'Owner contact number — configure in Admin Settings',
      contact_email: 'Owner email — configure in Admin Settings',
      address: 'Belur, Hassan District, Karnataka, India (Full street address pending owner confirmation)',
      map_url: '',
      opening_hours_text: 'Visit & tailoring hours confirmed manually upon appointment approval.',
      updated_at: now,
    },
  };
}

let memoryOverrideFile = null;

export function setLocalDbPathForTest(filePath) {
  memoryOverrideFile = filePath;
}

function getDbFilePath() {
  return memoryOverrideFile || DB_FILE;
}

export async function readLocalDb() {
  const target = getDbFilePath();
  try {
    const raw = await fs.readFile(target, 'utf8');
    return JSON.parse(raw);
  } catch (err) {
    if (err.code === 'ENOENT') {
      const seed = createInitialSeedData();
      await writeLocalDb(seed);
      return seed;
    }
    throw err;
  }
}

export async function writeLocalDb(data) {
  const target = getDbFilePath();
  await fs.mkdir(path.dirname(target), { recursive: true });
  const tmpFile = `${target}.${crypto.randomUUID()}.tmp`;
  await fs.writeFile(tmpFile, JSON.stringify(data, null, 2), 'utf8');
  await fs.rename(tmpFile, target);
}

export async function withLocalTransaction(fn) {
  const run = async () => {
    const snapshot = await readLocalDb();
    const workingCopy = structuredClone(snapshot);
    const result = await fn(workingCopy);
    await writeLocalDb(workingCopy);
    return result;
  };
  const next = writeQueue.then(run, run);
  writeQueue = next.catch(() => {});
  return next;
}
