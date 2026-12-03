import { z } from 'zod';

const optionalTrimmed = (max = 300) =>
  z.preprocess(
    (val) => (typeof val === 'string' && val.trim() === '' ? null : val),
    z.string().trim().max(max).nullable().optional()
  );

export const updateSettingsSchema = z.object({
  business_name: z.string().trim().min(2).max(120).optional(),
  contact_phone: optionalTrimmed(40),
  contact_email: optionalTrimmed(120),
  address: optionalTrimmed(400),
  map_url: optionalTrimmed(500),
  opening_hours_text: optionalTrimmed(300),
});
