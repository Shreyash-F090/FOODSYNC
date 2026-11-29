import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  rememberMe: z.boolean().optional(),
});

export const registerSchema = z
  .object({
    name: z.string().min(2, 'Full name is required'),
    email: z.string().email('Enter a valid email address'),
    organisationName: z.string().min(2, 'Organisation name is required'),
    role: z.enum(['DONOR', 'RECIPIENT', 'VERIFIER', 'ADMIN']),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const forgotPasswordSchema = z.object({
  email: z.string().email('Enter a valid email address'),
});

export const resetPasswordSchema = z
  .object({
    token: z.string().min(4, 'Reset token is required'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const eventSchema = z.object({
  name: z.string().min(3, 'Event name must be at least 3 characters'),
  type: z.string().min(1, 'Select an event type'),
  date: z.string().min(1, 'Event date is required'),
  location: z.string().min(2, 'Location is required'),
  expectedAttendance: z.coerce.number().int().min(10, 'Minimum 10 attendees').max(50000),
  servingStyle: z.string().min(1, 'Serving style is required'),
  status: z.string().min(1, 'Status is required'),
  description: z.string().min(5, 'Provide a brief description'),
  notes: z.string().optional(),
});

export const ingredientSchema = z.object({
  name: z.string().min(2, 'Ingredient name is required'),
  category: z.string().min(1, 'Select a category'),
  unit: z.string().min(1, 'Unit is required'),
  pricePerUnit: z.coerce.number().min(0, 'Price must be 0 or greater'),
  inventoryQty: z.coerce.number().min(0, 'Inventory cannot be negative'),
  storageInfo: z.string().min(2, 'Storage information is required'),
  supplier: z.string().optional(),
});

export const surplusSchema = z.object({
  eventId: z.string().min(1, 'Select a source event'),
  foodItem: z.string().min(2, 'Food item name is required'),
  quantity: z.coerce.number().positive('Quantity must be greater than 0'),
  unit: z.string().min(1, 'Unit is required'),
  preparedAt: z.string().min(1, 'Preparation date & time is required'),
  availabilityDeadline: z.string().min(1, 'Availability deadline is required'),
  storageConditions: z.string().min(2, 'Storage condition is required'),
  foodCategory: z.string().min(1, 'Food category is required'),
  dietaryClassification: z.string().min(1, 'Dietary classification is required'),
  declaredAllergens: z.string().min(1, 'Specify allergens or "None Declared"'),
  packagingInfo: z.string().min(2, 'Packaging details are required'),
  handlingInfo: z.string().min(2, 'Handling details are required'),
  description: z.string().min(5, 'Description is required'),
});

export const demandSchema = z.object({
  foodCategory: z.string().min(1, 'Food category is required'),
  preferredItems: z.string().min(2, 'Specify preferred food items'),
  requiredQuantity: z.coerce.number().positive('Quantity must be greater than 0'),
  unit: z.string().min(1, 'Unit is required'),
  urgency: z.enum(['Low', 'Medium', 'High', 'Critical']),
  deadline: z.string().min(1, 'Required deadline is mandatory'),
  dietaryRestrictions: z.string().min(1, 'Specify dietary requirements'),
  allergenRestrictions: z.string().min(1, 'Specify allergen restrictions or "None"'),
  recipientCapacityKg: z.coerce.number().positive('Capacity must be greater than 0'),
  collectionAvailability: z.string().min(3, 'Specify collection availability window'),
  notes: z.string().optional(),
});

export const feedbackSchema = z.object({
  eventId: z.string().min(1, 'Select an event'),
  actualPreparedKg: z.coerce.number().positive('Must be positive'),
  actualConsumedKg: z.coerce.number().min(0, 'Cannot be negative'),
  actualLeftoversKg: z.coerce.number().min(0, 'Cannot be negative'),
  actualAttendance: z.coerce.number().int().positive('Must be positive'),
  feedback: z.string().min(3, 'Add a brief observation'),
  notes: z.string().optional(),
});
