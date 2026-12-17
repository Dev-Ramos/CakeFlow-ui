import { z } from "zod";
import { LIMITE_DA_MENSAGEM } from "../lib/doubts";

const idObrigatorio = (mensagem: string) =>
  z.union([z.number(), z.literal("")]).refine((valor): boolean => valor !== "", { message: mensagem });

export const novaDuvidaSchema = z.object({
  recipientId: idObrigatorio("Escolha para quem é a dúvida."),
  orderId: idObrigatorio("Escolha o pedido."),
  tags: z
    .array(z.enum(["decoration", "delivery_time", "filling_change", "urgent_contact"]))
    .min(1, "Marque ao menos uma tag."),
  body: z
    .string()
    .trim()
    .min(1, "Escreva a dúvida.")
    .max(LIMITE_DA_MENSAGEM, `A mensagem pode ter no máximo ${LIMITE_DA_MENSAGEM} caracteres.`),
});

export type NovaDuvidaDados = z.infer<typeof novaDuvidaSchema>;
