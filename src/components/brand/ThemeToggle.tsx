import { AnimatePresence, motion } from 'framer-motion'
import { Moon, Sun } from 'lucide-react'
import { useApp } from '../../lib/store'
import { cn } from '../../lib/utils'

export function ThemeToggle({ className, compact = false }: { className?: string; compact?: boolean }) {
  const { theme, toggleTheme } = useApp()
  const isDark = theme === 'dark'
  return (
    <button
      onClick={toggleTheme}
      aria-label={isDark ? '切换到亮色主题' : '切换到暗色主题'}
      title={isDark ? '切换到亮色主题' : '切换到暗色主题'}
      className={cn(
        'group relative inline-flex items-center justify-center rounded-lg border border-line bg-ghost text-muted transition hover:border-line-strong hover:text-ink',
        compact ? 'h-9 w-9' : 'h-9 gap-2 px-2.5',
        className,
      )}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={theme}
          initial={{ opacity: 0, rotate: -35, scale: 0.7 }}
          animate={{ opacity: 1, rotate: 0, scale: 1 }}
          exit={{ opacity: 0, rotate: 35, scale: 0.7 }}
          transition={{ duration: 0.25 }}
          className="inline-flex"
        >
          {isDark ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
        </motion.span>
      </AnimatePresence>
      {!compact && <span className="hidden text-[10px] sm:block">{isDark ? 'Dark' : 'Light'}</span>}
    </button>
  )
}