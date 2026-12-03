import { z } from "zod";

const emailSchema = z.email("Informe um e-mail válido.");

export const signupSchema = z.object({
  name: z.string().trim().min(2, "Informe seu nome."),
  email: emailSchema,
  password: z.string().min(8, "A senha deve ter pelo menos 8 caracteres."),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Informe sua senha."),
});

export const emailSchemaBody = z.object({ email: emailSchema });

export const passwordSchema = z.object({
  password: z.string().min(8, "A senha deve ter pelo menos 8 caracteres."),
});
