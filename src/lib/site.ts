// La URL pública sale de VITE_SITE_URL (.env local y variable de build en Cloudflare); nunca se escribe a mano.
export const SITE_URL: string = import.meta.env.VITE_SITE_URL ?? ''

export const productUrl = (slug: string) => `${SITE_URL}/producto/${slug}`
