import { z } from "zod";

// Runtime validation for every mutation endpoint. Never trust client input.

export const signupSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email().max(254),
  password: z
    .string()
    .min(10, "Password must be at least 10 characters.")
    .max(128)
    .regex(/[a-z]/, "Include a lowercase letter.")
    .regex(/[A-Z]/, "Include an uppercase letter.")
    .regex(/[0-9]/, "Include a digit."),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(1).max(128),
});

export const resetRequestSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
});

export const resetConfirmSchema = z.object({
  token: z.string().min(32).max(128),
  password: signupSchema.shape.password,
});

export const cartItemSchema = z.object({
  productId: z.string().cuid(),
  quantity: z.number().int().min(0).max(99),
});

export const cartMergeSchema = z.object({
  items: z.array(cartItemSchema.extend({ quantity: z.number().int().min(1).max(99) })).max(100),
});

export const deliverySlots = [
  "Today 4-6 PM",
  "Today 6-8 PM",
  "Tomorrow 8-10 AM",
  "Tomorrow 10-12 AM",
  "Tomorrow 4-6 PM",
] as const;

export const checkoutSchema = z.object({
  address: z.object({
    label: z.string().trim().min(2).max(40),
    line1: z.string().trim().min(4).max(120),
    city: z.string().trim().min(2).max(60),
    postcode: z.string().trim().min(3).max(12),
    phone: z.string().trim().regex(/^[+0-9 ()-]{7,20}$/, "Enter a valid phone number."),
  }),
  deliverySlot: z.enum(deliverySlots),
});

export const productSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().regex(/^[a-z0-9-]{2,80}$/, "Lowercase letters, digits and dashes only."),
  description: z.string().trim().min(4).max(2000),
  imageUrl: z.string().trim().url().max(500),
  priceCents: z.number().int().min(1).max(10_000_000),
  unit: z.enum(["kg", "lb", "pack", "each", "dozen", "litre"]),
  stock: z.number().int().min(0).max(1_000_000),
  lowStockAt: z.number().int().min(0).max(10_000),
  categoryId: z.string().cuid(),
  nutrition: z.string().trim().max(500).optional().nullable(),
});

export const bulkStockSchema = z.object({
  adjustments: z
    .array(z.object({ productId: z.string().cuid(), delta: z.number().int().min(-100_000).max(100_000) }))
    .min(1)
    .max(200),
});

export const orderStatusSchema = z.object({
  status: z.enum(["PENDING", "CONFIRMED", "PACKED", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"]),
});

export const productQuerySchema = z.object({
  q: z.string().trim().max(80).optional(),
  category: z.string().trim().max(80).optional(),
  min: z.coerce.number().int().min(0).optional(),
  max: z.coerce.number().int().min(0).optional(),
  inStock: z.coerce.boolean().optional(),
  sort: z.enum(["price-asc", "price-desc", "newest", "popular"]).default("popular"),
  page: z.coerce.number().int().min(1).default(1),
});
