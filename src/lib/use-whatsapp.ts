import { useQuery, useSuspenseQuery } from '@tanstack/react-query'
import type { Product } from '../shared/catalog-schema'
import { settingsQuery } from './queries'
import { FALLBACK_WHATSAPP_NUMBER, productUrl } from './site'
import {
  buildCatalogErrorMessage,
  buildGeneralInquiryMessage,
  buildProductInquiryMessage,
  buildWhatsAppUrl,
} from './whatsapp'

// Hooks que arman los links wa.me con los datos de settings (número y nombre del negocio) y SITE_URL.
export const useSettings = () => useSuspenseQuery(settingsQuery).data

/** Link para consultar un producto: lleva el link a su página y la cantidad elegida. */
export function useProductInquiryUrl(product: Product, quantity: number) {
  const { whatsappNumber, businessName } = useSettings()
  return buildWhatsAppUrl(
    whatsappNumber,
    buildProductInquiryMessage(
      product,
      productUrl(product.slug),
      quantity,
      businessName,
    ),
  )
}

export function useGeneralInquiryUrl() {
  const { whatsappNumber, businessName } = useSettings()
  return buildWhatsAppUrl(
    whatsappNumber,
    buildGeneralInquiryMessage(businessName),
  )
}

/**
 * Link de WhatsApp para la pantalla de error. No suspende ni dispara pedidos (enabled: false: solo lee el caché):
 * usa el número de settings si ya se había cargado y, si no, el de VITE_WHATSAPP_NUMBER. Sin ninguno, null.
 */
export function useErrorInquiryUrl(): string | null {
  const { data } = useQuery({ ...settingsQuery, enabled: false })
  const number = data?.whatsappNumber ?? FALLBACK_WHATSAPP_NUMBER
  return number && /^\d{10,}$/.test(number)
    ? buildWhatsAppUrl(number, buildCatalogErrorMessage())
    : null
}
