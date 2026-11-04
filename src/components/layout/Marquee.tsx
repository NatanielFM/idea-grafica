import { HeartDoodle } from '../ui/icons'

// Cinta de avisos: dos copias iguales que se corren -50% en bucle; así el empalme no se nota.
// Cada copia mide al menos el ancho de la pantalla para que no quede un hueco con pocos mensajes.
export default function Marquee({ messages }: { messages: string[] }) {
  if (messages.length === 0) return null

  const copy = (hidden: boolean) => (
    <ul
      aria-hidden={hidden || undefined}
      className="flex min-w-screen shrink-0 items-center justify-around"
    >
      {messages.map((message) => (
        <li key={message} className="flex items-center gap-6 pl-6">
          <span className="whitespace-nowrap">{message}</span>
          <HeartDoodle className="size-3.5 shrink-0" />
        </li>
      ))}
    </ul>
  )

  return (
    <aside
      aria-label="Avisos"
      className="h-8 overflow-hidden bg-tinta text-label font-extrabold tracking-label text-amarillo uppercase"
    >
      <div className="flex h-full w-max animate-marquee hover:[animation-play-state:paused] motion-reduce:animate-none">
        {copy(false)}
        {copy(true)}
      </div>
    </aside>
  )
}
