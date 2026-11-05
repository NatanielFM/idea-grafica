// El cliente `request` de Playwright no manda Origin ni Sec-Fetch-Site como un navegador: sin esto, el csrf()
// de /api/admin rechaza los DELETE de limpieza (worker/routes/admin.ts).
export const sameOrigin = { headers: { 'Sec-Fetch-Site': 'same-origin' } }
