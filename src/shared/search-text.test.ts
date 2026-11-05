import { describe, expect, it } from 'vitest'
import { toSearchText } from './search-text'

describe('toSearchText', () => {
  it('junta nombre y descripciones en minúsculas, sin tildes y en una línea', () => {
    expect(
      toSearchText({
        name: 'Tarjetón 15 AÑOS',
        shortDescription: 'Invitación',
        description: 'Línea uno.\nLínea  dos.',
      }),
    ).toBe('tarjeton 15 anos invitacion linea uno. linea dos.')
  })
})
