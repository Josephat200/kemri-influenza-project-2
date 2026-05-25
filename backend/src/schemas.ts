import { z } from 'zod';

const minDob = new Date('1972-01-01T00:00:00.000Z');
const maxDob = new Date('2006-01-01T23:59:59.999Z');

const dobSchema = z
  .string()
  .trim()
  .datetime()
  .refine((value) => {
    const dob = new Date(value);
    return dob >= minDob && dob <= maxDob;
  }, 'Date of birth must be between 1972-01-01 and 2006-01-01');

export const loginSchema = z.object({
  username: z.string().trim().min(1),
  password: z.string().min(4),
});

export const screeningSchema = z.object({
  screeningId: z.string().trim().min(3).max(64),
  dateInterview: z.string().trim().datetime().optional(),
  healthFacility: z.enum(['Bondo', 'Siaya', 'Kuoyo', 'Lumumba']),
  dob: dobSchema.nullable().optional(),
  ageYears: z.number().int().min(0).max(120).nullable().optional(),
  ageMonths: z.number().int().min(0).max(11).nullable().optional(),
  studyEligibility: z.boolean().optional(),
  consented: z.boolean().optional(),
  notes: z.record(z.any()).optional(),
});

export const enrolmentSchema = z.object({
  screeningId: z.string().trim().min(3).max(64),
  demographics: z.record(z.any()).optional(),
});

export const deliverySchema = z.object({
  screeningId: z.string().trim().min(3).max(64),
  deliveryData: z.record(z.any()).optional(),
});

export const closeoutSchema = z.object({
  screeningId: z.string().trim().min(3).max(64),
  status: z.string().trim().min(3).max(120),
  closeoutData: z.record(z.any()).optional(),
});