import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import DataTable from '../../components/admin/DataTable'
import PageHeader from '../../components/admin/PageHeader'
import QueryState from '../../components/admin/QueryState'
import { adminStatsQuery } from '../../lib/admin-queries'
import type { Stats } from '../../shared/admin-schema'

const count = new Intl.NumberFormat('es-AR')
// "2026-10-07" → "7 de octubre". Al mediodía, para que ningún huso horario lo corra de día.
const day = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString('es-AR', {
    day: 'numeric',
    month: 'long',
  })

// Resumen: cuántas veces se tocó "Confirmar pedido" y "Consultar" en la tienda en los últimos 30 días, y los
// 5 productos más consultados. Lo cuenta el Worker por día (worker/routes/events.ts).
export default function SummaryPage() {
  const query = useQuery(adminStatsQuery)
  return (
    <>
      <PageHeader title="Resumen" />
      <QueryState query={query} what="el resumen">
        {(stats) => <Summary stats={stats} />}
      </QueryState>
    </>
  )
}

function Stat({
  label,
  value,
  hint,
}: {
  label: string
  value: number
  hint: string
}) {
  return (
    <div className="rounded-card border border-borde bg-blanco p-4 md:p-5">
      <dt className="text-label font-extrabold tracking-label text-grafito uppercase">
        {label}
      </dt>
      <dd className="mt-1 text-heading font-extrabold tabular-nums">
        {count.format(value)}
      </dd>
      <dd className="mt-1 text-small text-grafito">{hint}</dd>
    </div>
  )
}

type Top = Stats['topProducts'][number]

function Summary({ stats }: { stats: Stats }) {
  return (
    <div className="space-y-6">
      <p className="text-grafito">
        Del {day(stats.from)} al {day(stats.to)}. Son las veces que tocaron los
        botones: el pedido o la consulta se termina de confirmar por WhatsApp.
      </p>
      <dl className="grid gap-3 sm:grid-cols-2">
        <Stat
          label="Pedidos"
          value={stats.orders}
          hint="Tocaron «Confirmar pedido por WhatsApp» en el carrito"
        />
        <Stat
          label="Consultas"
          value={stats.inquiries}
          hint="Tocaron «Consultar por WhatsApp» en un producto"
        />
      </dl>

      <section aria-labelledby="mas-consultados" className="space-y-3">
        <h2 id="mas-consultados" className="text-subheading font-extrabold">
          Los más consultados
        </h2>
        {stats.topProducts.length === 0 ? (
          <p className="rounded-card border border-borde bg-blanco p-4 text-grafito">
            Todavía no hubo consultas en estos 30 días.
          </p>
        ) : (
          <DataTable<Top>
            caption="Los 5 productos más consultados en los últimos 30 días"
            rows={stats.topProducts}
            getKey={(row) => row.productId}
            columns={[
              {
                key: 'name',
                header: 'Producto',
                full: true,
                cell: (row) =>
                  row.name === null ? (
                    <span className="text-grafito">Producto eliminado</span>
                  ) : (
                    <Link
                      to={`/admin/productos/${row.productId}`}
                      className="font-bold underline decoration-borde underline-offset-4 hover:decoration-tinta"
                    >
                      {row.name}
                    </Link>
                  ),
              },
              {
                key: 'inquiries',
                header: 'Consultas',
                className: 'tabular-nums',
                cell: (row) => count.format(row.inquiries),
              },
              {
                key: 'orders',
                header: 'En pedidos',
                className: 'tabular-nums',
                cell: (row) => count.format(row.orders),
              },
            ]}
          />
        )}
      </section>
    </div>
  )
}
