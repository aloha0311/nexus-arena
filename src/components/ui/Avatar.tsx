import { cn, hashString, hueColor } from '../../lib/utils'

const sizes = {
  xs: 'h-6 w-6 text-[8px]',
  sm: 'h-9 w-9 text-[9px]',
  md: 'h-10 w-10 text-[10px]',
  lg: 'h-16 w-16 text-xs',
  xl: 'h-20 w-20 text-sm',
}

/**
 * 原创几何选手头像。
 * 由用户 ID / 姓名稳定派生：背景、发型、面罩与肩线各不相同，
 * 在 24 / 36 / 64 px 下都保持清晰剪影。同一选手在导航、榜单、
 * 队伍与个人页得到完全相同的图像。
 */
export function Avatar({
  name,
  hue = 258,
  size = 'md',
  className,
  ring,
  isMe,
  id,
}: {
  name: string
  hue?: number
  size?: keyof typeof sizes
  className?: string
  ring?: boolean
  isMe?: boolean
  id?: string
}) {
  const seed = hashString(id ?? name)
  const variant = seed % 5
  const bg = hueColor(hue, 26)
  const mid = hueColor(hue, 44)
  const light = hueColor(hue, 72)
  const accent = hueColor((hue + 42) % 360, 68)
  const skin = variant === 3 ? hueColor(28, 70) : hueColor((hue + 12) % 360, 62)

  return (
    <span
      className={cn(
        'relative inline-flex shrink-0 select-none items-center justify-center overflow-visible rounded-lg',
        ring && 'ring-2 ring-bg',
        className,
      )}
      title={name}
      role="img"
      aria-label={isMe ? `${name}（我）` : name}
    >
      <svg
        viewBox="0 0 32 32"
        className={cn('block rounded-lg', sizes[size])}
        style={{ background: bg }}
        shapeRendering="crispEdges"
        aria-hidden
      >
        {/* halo blocks */}
        <rect x="0" y="0" width="32" height="32" fill={bg} />
        <rect x="3" y="3" width="3" height="3" fill={mid} opacity=".55" />
        <rect x="26" y="5" width="3" height="3" fill={accent} opacity=".45" />

        {/* shoulders */}
        <rect x="5" y="25" width="22" height="7" fill={mid} />
        <rect x="8" y="25" width="16" height="3" fill={light} opacity=".75" />
        <rect x="14" y="27" width="4" height="5" fill={bg} opacity=".55" />

        {/* neck */}
        <rect x="13" y="20" width="6" height="6" fill={skin} />

        {/* head */}
        <rect x="9" y="8" width="14" height="14" fill={skin} />
        <rect x="9" y="8" width="14" height="3" fill={variant === 2 ? accent : light} opacity=".85" />

        {/* hair / helmet variants */}
        {variant === 0 && (
          <>
            <rect x="8" y="6" width="16" height="5" fill={mid} />
            <rect x="8" y="10" width="2" height="7" fill={mid} />
            <rect x="22" y="10" width="2" height="6" fill={mid} />
          </>
        )}
        {variant === 1 && (
          <>
            <rect x="9" y="5" width="14" height="4" fill={accent} />
            <rect x="23" y="7" width="3" height="3" fill={accent} />
            <rect x="7" y="12" width="2" height="2" fill={accent} />
          </>
        )}
        {variant === 2 && (
          <>
            <rect x="8" y="7" width="16" height="6" fill={mid} />
            <rect x="12" y="4" width="8" height="2" fill={light} />
            <rect x="7" y="13" width="2" height="2" fill={light} />
          </>
        )}
        {variant === 3 && (
          <>
            <rect x="8" y="6" width="16" height="4" fill={mid} />
            <rect x="10" y="4" width="4" height="3" fill={accent} />
            <rect x="18" y="4" width="4" height="3" fill={accent} />
          </>
        )}
        {variant === 4 && (
          <>
            <rect x="9" y="6" width="14" height="3" fill={mid} />
            <rect x="11" y="4" width="2" height="2" fill={light} />
            <rect x="16" y="3" width="2" height="3" fill={light} />
            <rect x="12" y="9" width="8" height="2" fill={accent} opacity=".55" />
          </>
        )}

        {/* visor / eyes */}
        <rect x="11" y="13" width="10" height="3" fill={bg} opacity=".82" />
        <rect x="12" y="14" width="2" height="1" fill={light} />
        <rect x="18" y="14" width="2" height="1" fill={light} />

        {/* cheek marks keep identity at 24px */}
        <rect x="11" y="18" width="3" height="1.5" fill={accent} opacity=".8" />
        <rect x="18" y="18" width="3" height="1.5" fill={accent} opacity=".55" />
      </svg>
      {isMe && (
        <span className="absolute -bottom-1 -right-1 flex h-3.5 min-w-3.5 items-center justify-center rounded-full border border-bg bg-brand px-0.5 font-sans text-[8px] font-semibold leading-none text-white">
          我
        </span>
      )}
    </span>
  )
}