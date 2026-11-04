import { use } from 'react'
import type { Product } from '../shared/catalog-schema'
import { cached } from './cached'
import { getSettings } from './catalog'
import { productUrl } from './site'
import {
  buildGeneralInquiryMessage,
  buildProductInquiryMessage,
  buildWhatsAppUrl,
} from './whatsapp'

// Hooks que arman los links wa.me con los datos de settings (número y nombre del negocio) y SITE_URL.
export const useSettings = () => use(cached('settings', getSettings))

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
