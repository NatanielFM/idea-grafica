import { z } from 'zod'

// Datos que pide el panel antes de abrir WhatsApp. Los mensajes de error son los que lee la clienta.
export const OrderFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Escribí tu nombre para armar el pedido')
    .max(60, 'Tu nombre es muy largo (máximo 60 caracteres)'),
  comments: z
    .string()
    .trim()
    .max(500, 'Los comentarios pueden tener hasta 500 caracteres'),
})

export type OrderForm = z.infer<typeof OrderFormSchema>
