import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'
import { GripIcon } from './admin-icons'

export type Column<T> = {
  key: string
  /** Encabezado en escritorio y etiqueta de la fila en celular. Vacío = columna de acciones. */
  header: string
  cell: (row: T) => ReactNode
  /** En celular ocupa todo el ancho de la tarjeta, sin etiqueta (nombre, acciones). */
  full?: boolean
  className?: string
}

type DataTableProps<T> = {
  /** Describe la tabla para el lector de pantalla. */
  caption: string
  rows: T[]
  columns: Column<T>[]
  getKey: (row: T) => string
  /** Con esto las filas se arrastran; recibe los ids en el orden nuevo. */
  onReorder?: (ids: string[]) => void
  /** Nombre de la fila para el asa de arrastre: "Tarjetas personales". */
  rowLabel?: (row: T) => string
}

const spanish: Announcements = {
  onDragStart: ({ active }) => `Levantaste ${active.data.current?.label}.`,
  onDragOver: ({ active, over }) =>
    over
      ? `${active.data.current?.label} está sobre ${over.data.current?.label}.`
      : undefined,
  onDragEnd: ({ active, over }) =>
    over
      ? `Soltaste ${active.data.current?.label} en el lugar de ${over.data.current?.label}.`
      : `Soltaste ${active.data.current?.label} sin moverla.`,
  onDragCancel: ({ active }) =>
    `Cancelaste: ${active.data.current?.label} no se movió.`,
}

const cellClass = (full?: boolean) =>
  cn(
    'px-4 py-2 md:align-middle',
    // Celular: cada celda es una línea "ETIQUETA ........ valor" dentro de la tarjeta.
    'max-md:flex max-md:items-center max-md:justify-between max-md:gap-3 max-md:px-0 max-md:py-1.5',
    'max-md:before:text-label max-md:before:font-extrabold max-md:before:tracking-label max-md:before:text-grafito max-md:before:uppercase max-md:before:content-[attr(data-label)]',
    full && 'max-md:block max-md:before:hidden',
  )

function Row<T>({
  row,
  id,
  label,
  columns,
  sortable,
}: {
  row: T
  id: string
  label: string
  columns: Column<T>[]
  sortable: boolean
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id, data: { label }, disabled: !sortable })
  return (
    <tr
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn(
        'border-t border-borde bg-blanco first:border-t-0 md:h-14',
        'max-md:relative max-md:my-3 max-md:block max-md:rounded-card max-md:border max-md:p-3 max-md:first:border-t',
        isDragging && 'relative z-10 bg-amarillo-suave',
      )}
    >
      {sortable && (
        <td className="w-12 px-2 max-md:absolute max-md:top-1 max-md:right-1 max-md:w-auto max-md:p-0">
          <button
            type="button"
            ref={setActivatorNodeRef}
            {...attributes}
            {...listeners}
            aria-label={`Mover ${label}`}
            className="inline-flex size-11 cursor-grab touch-none items-center justify-center rounded-pill text-grafito active:cursor-grabbing"
          >
            <GripIcon className="size-5" />
          </button>
        </td>
      )}
      {columns.map((c) => (
        <td
          key={c.key}
          data-label={c.header}
          className={cn(cellClass(c.full), c.className)}
        >
          {c.cell(row)}
        </td>
      ))}
    </tr>
  )
}

// Tabla de DESIGN.md (Panel de administración): filas de 56px con divisor en escritorio; en celular cada fila
// pasa a ser una tarjeta. Es la misma tabla con otro CSS, no dos listas: el HTML y los tests son los mismos.
export default function DataTable<T>({
  caption,
  rows,
  columns,
  getKey,
  onReorder,
  rowLabel,
}: DataTableProps<T>) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  )
  const ids = rows.map(getKey)
  const sortable = !!onReorder

  function handleDragEnd({ active, over }: DragEndEvent) {
    if (!onReorder || !over || active.id === over.id) return
    onReorder(
      arrayMove(
        ids,
        ids.indexOf(String(active.id)),
        ids.indexOf(String(over.id)),
      ),
    )
  }

  return (
    <div className="overflow-hidden rounded-card border border-borde bg-blanco max-md:border-0 max-md:bg-transparent">
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
        accessibility={{
          announcements: spanish,
          screenReaderInstructions: {
            draggable:
              'Para mover, apretá Espacio, usá las flechas arriba y abajo y soltá con Espacio. Escape cancela.',
          },
        }}
      >
        <table className="w-full text-left max-md:block">
          <caption className="sr-only">{caption}</caption>
          <thead className="max-md:sr-only">
            <tr className="border-b border-borde">
              {sortable && (
                <th scope="col" className="w-12 px-2">
                  <span className="sr-only">Orden</span>
                </th>
              )}
              {columns.map((c) => (
                <th
                  key={c.key}
                  scope="col"
                  className={cn(
                    'px-4 py-3 text-label font-extrabold tracking-label text-grafito uppercase',
                    c.className,
                  )}
                >
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <SortableContext items={ids} strategy={verticalListSortingStrategy}>
            <tbody className="max-md:block">
              {rows.map((row) => (
                <Row
                  key={getKey(row)}
                  row={row}
                  id={getKey(row)}
                  label={rowLabel?.(row) ?? getKey(row)}
                  columns={columns}
                  sortable={sortable}
                />
              ))}
            </tbody>
          </SortableContext>
        </table>
      </DndContext>
    </div>
  )
}
