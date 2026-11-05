import type { StoreEvent } from '../shared/api-schema'

// Avisa al Worker que se tocó "Confirmar pedido" o "Consultar": suma 1 al contador del día de cada producto
// (worker/routes/events.ts). Sin cookies ni datos de la persona. keepalive: el aviso sale aunque la pestaña pase a
// WhatsApp. Si falla (sin red, límite por IP), no importa: nunca frena el pedido ni la consulta.
export function trackEvent(type: StoreEvent['type'], productIds: string[]) {
  void fetch('/api/events', {
    method: 'POST',
    keepalive: true,
    headers: { 'Content-Type': 'application/json' },
    // El Worker acepta hasta 50 (EventSchema); un carrito con más cuenta los primeros 50.
    body: JSON.stringify({ type, productIds: productIds.slice(0, 50) }),
  }).catch(() => {})
}
