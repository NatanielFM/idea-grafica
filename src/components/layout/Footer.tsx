import {
  buildGeneralInquiryMessage,
  buildWhatsAppUrl,
} from '../../lib/whatsapp'
import type { Settings } from '../../shared/catalog-schema'
import { HeartDoodle, InstagramIcon, WhatsAppIcon } from '../ui/icons'
import Logo from './Logo'

const linkClass =
  'inline-flex min-h-11 items-center gap-2 font-bold underline-offset-4 hover:underline'

export default function Footer({ settings }: { settings: Settings }) {
  const { businessName, tagline, instagramUrl, whatsappNumber } = settings
  return (
    <footer className="bg-tinta text-papel">
      {/* pb-24: deja libre la esquina donde flota el botón de WhatsApp */}
      <div className="mx-auto flex max-w-page flex-col gap-8 px-4 pt-12 pb-24 md:flex-row md:items-start md:justify-between md:px-6 lg:px-8">
        <div>
          <Logo name={businessName} inverted />
          <p className="mt-3 flex items-center gap-2 font-mano text-nota font-bold">
            {tagline}
            <HeartDoodle className="size-5 shrink-0 -rotate-12 text-amarillo" />
          </p>
        </div>

        <ul className="flex flex-col gap-1">
          <li>
            <a
              href={instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={linkClass}
            >
              <InstagramIcon className="size-6" />
              Instagram
            </a>
          </li>
          <li>
            <a
              href={buildWhatsAppUrl(
                whatsappNumber,
                buildGeneralInquiryMessage(businessName),
              )}
              aria-label="Escribinos por WhatsApp (se abre en una pestaña nueva)"
              target="_blank"
              rel="noopener noreferrer"
              className={linkClass}
            >
              <WhatsAppIcon className="size-6" />
              WhatsApp
            </a>
          </li>
        </ul>

        <p className="text-caption text-borde md:self-end">
          © {new Date().getFullYear()} {businessName}
        </p>
      </div>
    </footer>
  )
}
