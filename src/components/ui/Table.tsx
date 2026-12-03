import type { HTMLAttributes, ReactNode, TdHTMLAttributes, ThHTMLAttributes } from 'react'
import { cn } from '../../lib/utils'

export function Table({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className="overflow-x-auto">
      <table
        className={cn(
          'w-full border-collapse text-left text-xs',
          '[&_th]:table-head [&_th]:whitespace-nowrap [&_th]:border-b [&_th]:border-line [&_th]:px-4 [&_th]:py-3',
          '[&_td]:border-b [&_td]:border-line [&_td]:px-4 [&_td]:py-3',
          '[&_tbody_tr]:transition-colors [&_tbody_tr:hover]:bg-ghost',
          '[&_tbody_tr:last-child_td]:border-b-0',
          className,
        )}
      >
        {children}
      </table>
    </div>
  )
}

export function Th({ className, children, ...props }: ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th className={className} {...props}>
      {children}
    </th>
  )
}

export function Td({ className, children, ...props }: TdHTMLAttributes<HTMLTableCellElement>) {
  return (
    <td className={cn('text-muted', className)} {...props}>
      {children}
    </td>
  )
}

export function Tr({ className, children, ...props }: HTMLAttributes<HTMLTableRowElement>) {
  return (
    <tr className={className} {...props}>
      {children}
    </tr>
  )
}