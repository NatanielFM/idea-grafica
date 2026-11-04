import { useState, type ReactNode } from 'react'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import Chip from '../components/ui/Chip'
import PostIt from '../components/ui/PostIt'
import QuantityStepper from '../components/ui/QuantityStepper'
import Resaltador from '../components/ui/Resaltador'

// Página solo para desarrollo (ver main.tsx). Todo sale de DESIGN.md; no inventa valores.

const colors = [
  {
    name: 'Tinta',
    token: 'tinta',
    hex: '#1A1A1A',
    swatch: 'bg-tinta',
    text: 'text-blanco',
  },
  {
    name: 'Amarillo Idea',
    token: 'amarillo',
    hex: '#FFD43B',
    swatch: 'bg-amarillo',
    text: 'text-tinta',
  },
  {
    name: 'Amarillo Post-it',
    token: 'postit',
    hex: '#FFE680',
    swatch: 'bg-postit',
    text: 'text-tinta',
  },
  {
    name: 'Amarillo Suave',
    token: 'amarillo-suave',
    hex: '#FFF6D1',
    swatch: 'bg-amarillo-suave',
    text: 'text-tinta',
  },
  {
    name: 'Papel',
    token: 'papel',
    hex: '#FBF7EF',
    swatch: 'bg-papel',
    text: 'text-tinta',
  },
  {
    name: 'Blanco',
    token: 'blanco',
    hex: '#FFFFFF',
    swatch: 'bg-blanco',
    text: 'text-tinta',
  },
  {
    name: 'Grafito',
    token: 'grafito',
    hex: '#4A4740',
    swatch: 'bg-grafito',
    text: 'text-blanco',
  },
  {
    name: 'Lápiz',
    token: 'lapiz',
    hex: '#6F6A5F',
    swatch: 'bg-lapiz',
    text: 'text-blanco',
  },
  {
    name: 'Borde Suave',
    token: 'borde',
    hex: '#E7E0D0',
    swatch: 'bg-borde',
    text: 'text-tinta',
  },
  {
    name: 'Error',
    token: 'error',
    hex: '#C62828',
    swatch: 'bg-error',
    text: 'text-blanco',
  },
  {
    name: 'Error Suave',
    token: 'error-suave',
    hex: '#FDECEA',
    swatch: 'bg-error-suave',
    text: 'text-tinta',
  },
]

const typeScale = [
  {
    role: 'caption',
    spec: 'Nunito 600 · 12px',
    cls: 'text-caption font-semibold',
    sample: 'Pedidos por WhatsApp',
  },
  {
    role: 'small',
    spec: 'Nunito 400 · 14px',
    cls: 'text-small',
    sample: 'Tarjetas personalizadas para tu evento',
  },
  {
    role: 'body',
    spec: 'Nunito 400 · 16px',
    cls: 'text-body',
    sample: 'Diseñamos e imprimimos lo que imaginás.',
  },
  {
    role: 'body-lg',
    spec: 'Nunito 400 · 18px',
    cls: 'text-body-lg',
    sample: 'Hacemos realidad tus ideas.',
  },
  {
    role: 'label',
    spec: 'Nunito 800 · 12px · mayúsculas',
    cls: 'text-label font-extrabold tracking-label uppercase',
    sample: 'Diseños personalizados',
  },
  {
    role: 'product-name',
    spec: 'Nunito 700 · 16px / 18px',
    cls: 'text-product font-bold',
    sample: 'Tarjetas personales x100',
  },
  {
    role: 'price',
    spec: 'Nunito 800 · 18px / 20px · tnum',
    cls: 'text-price font-extrabold tabular-nums',
    sample: '$ 12.000',
  },
  {
    role: 'subheading',
    spec: 'Nunito 700 · 22px',
    cls: 'text-subheading font-bold',
    sample: 'Cómo pedir',
  },
  {
    role: 'heading',
    spec: 'Nunito 800 · 28px / 40px',
    cls: 'text-heading font-extrabold',
    sample: 'Bolsas personalizadas',
  },
  {
    role: 'nota',
    spec: 'Caveat 700 · 22px / 28px',
    cls: 'font-mano text-nota font-bold',
    sample: 'los más pedidos ♡',
  },
  {
    role: 'display-sm',
    spec: 'Kaushan Script 400 · 32px / 40px',
    cls: 'font-display text-display-sm',
    sample: 'Destacados',
  },
  {
    role: 'display',
    spec: 'Kaushan Script 400 · 48px / 72px',
    cls: 'font-display text-display',
    sample: 'Tus ideas',
  },
  {
    role: 'display-lg',
    spec: 'Kaushan Script 400 · 56px / 96px',
    cls: 'font-display text-display-lg',
    sample: 'Ideas',
  },
]

// Estados forzados para poder verlos sin mouse (hover y presionado se ven igual al interactuar de verdad).
const forced = {
  hover: '-translate-x-0.5 -translate-y-0.5 shadow-sello',
  pressed: 'translate-x-px translate-y-px',
  focus:
    'outline-3 outline-offset-2 outline-amarillo shadow-[0_0_0_5px_#1a1a1a]',
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-10 lg:mt-16">
      <h2 className="mb-6 text-heading font-extrabold">{title}</h2>
      {children}
    </section>
  )
}

function Caption({ children }: { children: ReactNode }) {
  return (
    <p className="mb-2 text-caption font-semibold text-lapiz">{children}</p>
  )
}

const variants = ['tinta', 'amarillo', 'contorno', 'whatsapp'] as const
const labels = {
  tinta: 'Ver catálogo',
  amarillo: 'Agregar',
  contorno: 'Seguir mirando',
  whatsapp: 'Consultar por WhatsApp',
}

export default function StyleGuidePage() {
  const [activeChip, setActiveChip] = useState('b')
  const [quantity, setQuantity] = useState(3)
  const [cartCount, setCartCount] = useState(2)

  return (
    <main className="mx-auto max-w-page px-4 py-10 md:px-6 lg:px-8 lg:py-16">
      <header>
        <h1 className="font-display text-display-sm">
          Guía de <Resaltador>estilo</Resaltador>
        </h1>
        <p className="mt-4 text-body-lg text-grafito">
          Tokens y componentes base de DESIGN.md. Solo visible en desarrollo.
        </p>
      </header>

      <Section title="Colores">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 lg:gap-5">
          {colors.map((c) => (
            <div
              key={c.token}
              className="overflow-hidden rounded-card border border-borde bg-blanco"
            >
              <div
                className={`${c.swatch} ${c.text} grid h-20 place-items-center text-small font-bold`}
              >
                Aa
              </div>
              <div className="p-3">
                <p className="text-small font-bold">{c.name}</p>
                <p className="text-caption text-grafito">
                  {c.hex} · --color-{c.token}
                </p>
              </div>
            </div>
          ))}
        </div>
        <p className="mt-4 text-small text-grafito">
          Prohibido: texto Amarillo sobre Papel, Blanco o Amarillo Suave. Solo
          Amarillo sobre Tinta.
        </p>
      </Section>

      <Section title="Escala tipográfica">
        <ul className="divide-y divide-borde rounded-card border border-borde bg-blanco">
          {typeScale.map((t) => (
            <li key={t.role} className="p-4 lg:p-5">
              <p className="mb-1 text-caption font-semibold text-lapiz">
                {t.role} · {t.spec}
              </p>
              <p className={`${t.cls} break-words`}>{t.sample}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Botones">
        <div className="grid gap-8 md:grid-cols-2">
          {variants.map((v) => (
            <div
              key={v}
              className="rounded-card border border-borde bg-blanco p-4 lg:p-5"
            >
              <p className="mb-4 text-small font-bold">{v}</p>
              <div className="flex flex-wrap items-start gap-x-4 gap-y-5">
                <div>
                  <Caption>normal</Caption>
                  <Button variant={v}>{labels[v]}</Button>
                </div>
                <div>
                  <Caption>hover</Caption>
                  <Button variant={v} className={forced.hover}>
                    {labels[v]}
                  </Button>
                </div>
                <div>
                  <Caption>presionado</Caption>
                  <Button variant={v} className={forced.pressed}>
                    {labels[v]}
                  </Button>
                </div>
                <div>
                  <Caption>foco</Caption>
                  <Button variant={v} className={forced.focus}>
                    {labels[v]}
                  </Button>
                </div>
                <div>
                  <Caption>deshabilitado</Caption>
                  <Button variant={v} disabled>
                    {labels[v]}
                  </Button>
                </div>
                <div>
                  <Caption>ícono</Caption>
                  <Button
                    variant={v}
                    size="icon"
                    aria-label={labels[v]}
                    icon={
                      v === 'whatsapp' ? undefined : <span aria-hidden>✕</span>
                    }
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
        <p className="mt-4 text-small text-grafito">
          Probá el hover real con el mouse y el foco real con la tecla Tab.
        </p>
      </Section>

      <Section title="Chips">
        <div className="flex gap-2 overflow-x-auto py-1">
          {[
            ['a', 'Todos'],
            ['b', 'Tarjetas'],
            ['c', 'Bolsas'],
            ['d', 'Agendas'],
          ].map(([id, label]) => (
            <Chip
              key={id}
              active={activeChip === id}
              onClick={() => setActiveChip(id)}
            >
              {label}
            </Chip>
          ))}
        </div>
        <p className="mt-4 text-small text-grafito">
          Los nombres son de ejemplo para esta guía; en el catálogo salen
          siempre de la base de datos.
        </p>
      </Section>

      <Section title="Resaltador, PostIt y Badge">
        <div className="grid gap-8 md:grid-cols-3">
          <div>
            <Caption>Resaltador</Caption>
            <p className="font-display text-display-sm">
              Hacemos realidad tus <Resaltador>ideas</Resaltador>
            </p>
          </div>
          <div>
            <Caption>PostIt (rotado 3°)</Caption>
            <PostIt rotate={3}>
              Ideas + Diseño + Impresión = Grandes proyectos ♡
            </PostIt>
          </div>
          <div>
            <Caption>PostIt (sin rotación, aviso de mínimo)</Caption>
            <PostIt>Cantidad mínima: 50 unidades</PostIt>
          </div>
        </div>
        <div className="mt-8 flex flex-wrap items-center gap-8">
          <div>
            <Caption>Badge destacado</Caption>
            <div className="flex gap-3">
              <Badge>Destacado</Badge>
              <Badge>Nuevo</Badge>
            </div>
          </div>
          <div>
            <Caption>Badge contador (tocá + para ver el rebote)</Caption>
            <div className="flex items-center gap-3">
              <Badge
                variant="contador"
                label={`${cartCount} productos en el carrito`}
              >
                {cartCount}
              </Badge>
              <Button
                variant="contorno"
                onClick={() => setCartCount((n) => n + 1)}
              >
                Sumar uno
              </Button>
            </div>
          </div>
        </div>
      </Section>

      <Section title="QuantityStepper">
        <div className="flex flex-wrap items-center gap-6">
          <div>
            <Caption>mínimo 1 (valor {quantity})</Caption>
            <QuantityStepper value={quantity} onChange={setQuantity} />
          </div>
          <div>
            <Caption>en el mínimo (− deshabilitado)</Caption>
            <QuantityStepper value={1} onChange={() => {}} />
          </div>
        </div>
      </Section>
    </main>
  )
}
