import { z } from 'zod';

export const adminLoginStep1Schema = z.object({
  username: z.string({ required_error: 'Username is required.' }).trim().min(1, 'Enter your admin username.').max(120),
  password: z.string({ required_error: 'Password is required.' }).min(1, 'Enter your password.').max(200),
});

export const adminVerifyOtpSchema = z.object({
  challenge_id: z.string().uuid('Invalid verification session.'),
  otp: z
    .string({ required_error: 'Verification code is required.' })
    .trim()
    .regex(/^\d{6}$/, 'Enter the 6-digit verification code.'),
});

export const adminResendOtpSchema = z.object({
  challenge_id: z.string().uuid('Invalid verification session.'),
});
