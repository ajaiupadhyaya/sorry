import clsx from 'clsx'
import type { TextareaHTMLAttributes } from 'react'

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={clsx(
        'w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm',
        'placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-400',
        'dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:ring-zinc-600',
        className,
      )}
      {...props}
    />
  )
}

