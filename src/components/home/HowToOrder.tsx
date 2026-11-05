import { CurvedArrowDoodle } from '../ui/icons'
import PostIt from '../ui/PostIt'
import SectionTitle from '../ui/SectionTitle'

const steps = [
  { title: 'Elegí tus productos', rotate: -2 },
  { title: 'Armá tu pedido', rotate: 1.5 },
  { title: 'Confirmalo por WhatsApp', rotate: -1 },
]

// Banda Amarillo Suave con tres post-its unidos por flechas (las flechas solo en pantallas anchas).
export default function HowToOrder() {
  return (
    <section
      aria-labelledby="como-pedir"
      className="bg-amarillo-suave py-10 lg:py-16"
    >
      <div className="mx-auto max-w-page px-4 md:px-6 lg:px-8">
        <SectionTitle id="como-pedir" note="¡es muy fácil!">
          Cómo pedir
        </SectionTitle>
        <ol className="mt-8 grid gap-8 md:grid-cols-3 md:gap-12">
          {steps.map((step, index) => (
            <li key={step.title} className="reveal relative">
              <PostIt rotate={step.rotate} className="min-h-32">
                <span className="block text-[40px] leading-none">
                  {index + 1}
                </span>
                {step.title}
              </PostIt>
              {index < steps.length - 1 && (
                <CurvedArrowDoodle className="absolute top-1/2 -right-12 hidden h-8 w-12 -translate-y-1/2 text-tinta md:block" />
              )}
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
