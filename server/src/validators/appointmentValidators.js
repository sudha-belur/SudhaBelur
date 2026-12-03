import { z } from 'zod';
import { DEFAULT_SERVICE_TYPE, SUPPORTED_SERVICE_TYPES } from '../config/constants.js';

const indianPhoneRegex = /^(?:\+?91[\s-]?)?[6-9]\d{9}$/;
const indianPincodeRegex = /^[1-9]\d{5}$/;

export const createAppointmentSchema = z.object({
  customer_name: z
    .string({ required_error: 'Name is required.' })
    .trim()
    .min(2, 'Enter your full name (at least 2 characters).')
    .max(120, 'Name must be at most 120 characters.'),
  phone: z
    .string({ required_error: 'Phone number is required.' })
    .trim()
    .transform((v) => v.replace(/\s+/g, ''))
    .refine((v) => indianPhoneRegex.test(v), 'Enter a valid 10-digit Indian mobile number.'),
  address: z
    .string({ required_error: 'Address is required.' })
    .trim()
    .min(5, 'Enter your complete address.')
    .max(500, 'Address must be at most 500 characters.'),
  pincode: z
    .string({ required_error: 'Pincode is required.' })
    .trim()
    .refine((v) => indianPincodeRegex.test(v), 'Enter a valid 6-digit Indian pincode.'),
  service_type: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .optional()
    .default(DEFAULT_SERVICE_TYPE)
    .refine(
      (v) => SUPPORTED_SERVICE_TYPES.includes(v),
      'Select a supported tailoring service.'
    ),
  additional_message: z.preprocess(
    (val) => (typeof val === 'string' && val.trim() === '' ? null : val),
    z.string().trim().max(1000, 'Additional message must be at most 1000 characters.').nullable().optional()
  ),
  product_id: z.preprocess(
    (val) => (val === '' || val === undefined ? null : val),
    z.string().uuid('Invalid product reference.').nullable().optional()
  ),
});

export const statusLookupSchema = z.object({
  tracking_credential: z
    .string({ required_error: 'Tracking credential is required.' })
    .trim()
    .min(8, 'Enter the complete private tracking credential issued after submission.')
    .max(120),
});

export const updateAppointmentStatusSchema = z.object({
  status: z.enum(['approved', 'rejected'], {
    errorMap: () => ({ message: 'Status must be approved or rejected.' }),
  }),
  note: z.preprocess(
    (val) => (typeof val === 'string' && val.trim() === '' ? null : val),
    z.string().trim().max(500, 'Internal note must be at most 500 characters.').nullable().optional()
  ),
});
