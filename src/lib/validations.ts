import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
});

export const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

export const websiteSchema = z.object({
  name: z.string().min(1, "Name is required").max(120),
  url: z
    .string()
    .min(1, "URL is required")
    .refine((val) => {
      try {
        const withProtocol = /^https?:\/\//i.test(val) ? val : `https://${val}`;
        new URL(withProtocol);
        return true;
      } catch {
        return false;
      }
    }, "Enter a valid URL"),
  isMonitoring: z.boolean().optional(),
});

export const websiteUpdateSchema = z.object({
  name: z.string().min(1).max(120).optional(),
  url: z
    .string()
    .min(1)
    .refine((val) => {
      try {
        const withProtocol = /^https?:\/\//i.test(val) ? val : `https://${val}`;
        new URL(withProtocol);
        return true;
      } catch {
        return false;
      }
    }, "Enter a valid URL")
    .optional(),
  isMonitoring: z.boolean().optional(),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type WebsiteInput = z.infer<typeof websiteSchema>;
export type WebsiteUpdateInput = z.infer<typeof websiteUpdateSchema>;
