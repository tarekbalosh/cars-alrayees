import { z } from 'zod/v4';

const PHONE_REGEX = /^[+\d][\d\s\-()]{6,24}$/;
const TIME_REGEX = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

const optionalTrimmedString = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined));

const optionalValidDateString = z
  .string()
  .trim()
  .optional()
  .refine(
    (val) => !val || !Number.isNaN(new Date(val).getTime()),
    'Invalid date value'
  )
  .transform((val) => (val && val.length > 0 ? new Date(val) : undefined));

export const createBookingRequestSchema = z.object({
  carId: z.string().trim().min(1, 'Car ID is required').max(100),
  firstName: z
    .string()
    .trim()
    .min(1, 'First name is required')
    .max(100, 'First name is too long'),
  lastName: z
    .string()
    .trim()
    .min(1, 'Last name is required')
    .max(100, 'Last name is too long'),
  email: z
    .email('Invalid email address')
    .trim()
    .toLowerCase()
    .max(254, 'Email is too long'),
  phone: z
    .string()
    .trim()
    .regex(PHONE_REGEX, 'Invalid phone number format'),
  pickupDate: z
    .string()
    .trim()
    .min(1, 'Pickup date is required')
    .refine((val) => !Number.isNaN(new Date(val).getTime()), 'Invalid pickup date'),
  pickupTime: z
    .string()
    .trim()
    .regex(TIME_REGEX, 'Pickup time must be in HH:MM format'),
  returnDate: z
    .string()
    .trim()
    .min(1, 'Return date is required')
    .refine((val) => !Number.isNaN(new Date(val).getTime()), 'Invalid return date'),
  returnTime: z
    .string()
    .trim()
    .regex(TIME_REGEX, 'Return time must be in HH:MM format'),
  pickupLocation: z
    .string()
    .trim()
    .min(1, 'Pickup location is required')
    .max(200),
  returnLocation: z
    .string()
    .trim()
    .min(1, 'Return location is required')
    .max(200),
  customerNotes: optionalTrimmedString(1000),
  dateOfBirth: optionalValidDateString,
  nationality: optionalTrimmedString(100),
  passportOrIdNumber: optionalTrimmedString(64),
  drivingLicenseNumber: optionalTrimmedString(64),
  drivingLicenseExpiry: optionalValidDateString,
  address: optionalTrimmedString(300),
  city: optionalTrimmedString(100),
  state: optionalTrimmedString(100),
  postcode: optionalTrimmedString(20),
  country: optionalTrimmedString(100),
  locale: z.enum(['en', 'ar']).optional(),
});

export const bookingSchema = z.object({
  carId: z.string().min(1, 'Car ID is required'),
  customerName: z.string().min(2, 'Name must be at least 2 characters'),
  phone: z.string().min(8, 'Phone number must be at least 8 characters'),
  email: z.email('Invalid email address'),
  startDate: z.string().min(1, 'Start date is required'),
  endDate: z.string().min(1, 'End date is required'),
  rentalPeriod: z.enum(['DAILY', 'WEEKLY', 'MONTHLY']),
  notes: z.string().optional(),
});

export const contactSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.email('Invalid email address'),
  phone: z.string().optional(),
  message: z.string().min(10, 'Message must be at least 10 characters'),
});

export type CreateBookingRequestData = z.infer<typeof createBookingRequestSchema>;
export type BookingFormData = z.infer<typeof bookingSchema>;
export type ContactFormData = z.infer<typeof contactSchema>;
