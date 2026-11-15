import { useRef, useState, type ReactElement } from 'react'
import { IMAGE_LAYOUTS, effectiveLayout, type LayoutKind } from '../../data/imageLayouts'
import Overlay from './Overlay'
import styles from './LayoutPicker.module.css'

function Figure({ x, y, scale, back = false }: { x: number; y: number; scale: number; back?: boolean }): ReactElement {
  return <g transform={`translate(${x},${y}) scale(${scale})`} className={back ? styles.figDark : styles.fig}>
    <circle cx="10" cy="6" r="5" /><rect x="4" y="12" width="12" height="20" rx="3" />
    <rect x="1" y="13" width="3" height="17" rx="1.5" /><rect x="16" y="13" width="3" height="17" rx="1.5" />
    <rect x="5" y="32" width="4.5" height="26" rx="2" /><rect x="10.5" y="32" width="4.5" height="26" rx="2" />
  </g>
}

function SideFigure({ x, y, scale }: { x: number; y: number; scale: number }): ReactElement {
  return <g transform={`translate(${x},${y}) scale(${scale})`} className={styles.fig}>
    <circle cx="10" cy="6" r="5" /><rect x="6" y="12" width="8" height="20" rx="3" />
    <rect x="8" y="13" width="4" height="17" rx="2" /><rect x="7" y="32" width="6" height="26" rx="2" />
  </g>
}

function Bust({ x, y, scale }: { x: number; y: number; scale: number }): ReactElement {
  return <g transform={`translate(${x},${y}) scale(${scale})`} className={styles.fig}>
    <circle cx="15" cy="11" r="8" /><path d="M2 30 Q2 20 15 20 Q28 20 28 30 Z" />
  </g>
}

function Room({ x = 0, y = 0, scale = 1 }: { x?: number; y?: number; scale?: number }): ReactElement {
  return <g transform={`translate(${x},${y}) scale(${scale})`}>
    <rect width="160" height="90" className={styles.panel} />
    <rect x="44" y="22" width="72" height="40" className={styles.figDark} />
    <rect x="66" y="28" width="28" height="18" className={styles.fig} />
    <path d="M0 0 L44 22 M160 0 L116 22 M0 90 L44 62 M160 90 L116 62" className={styles.line} strokeWidth={2 / scale} />
  </g>
}

function Shirt(): ReactElement {
  return <>
    <path d="M68 10 L76 8 Q80 12 84 8 L92 10 L98 18 L93 22 L92 20 L92 40 L68 40 L68 20 L67 22 L62 18 Z" />
    <path d="M70 43 L90 43 L91 80 L82 80 L80 56 L78 80 L69 80 Z" />
  </>
}

const DRAWINGS: Record<string, () => ReactElement> = {
  three_view: () => <>
    <rect x="4" y="4" width="50" height="82" rx="3" className={styles.panel} />
    <Bust x={8} y={26} scale={1.4} />
    <Figure x={62} y={10} scale={1.25} /><SideFigure x={92} y={10} scale={1.25} /><Figure x={122} y={10} scale={1.25} back />
  </>,
  seven_view: () => <>
    {[24.5, 56.5, 88.5].map(x => <Figure key={x} x={x} y={4} scale={0.75} />)}
    <Figure x={120.5} y={4} scale={0.75} back />
    {[34, 64, 94].map(x => <Bust key={x} x={x} y={54} scale={1.1} />)}
  </>,
  headshot: () => <>
    <rect x="49" y="4" width="62" height="82" rx="3" className={styles.panel} />
    <Bust x={51.5} y={27} scale={1.9} />
  </>,
  flat_lay: () => <>
    <rect width="160" height="90" className={styles.panel} />
    <g className={styles.fig}><Shirt /></g>
    <g transform="translate(-26,16) scale(0.7)" className={styles.figDark}><Shirt /></g>
    <g className={styles.fig}>
      <ellipse cx="124" cy="22" rx="5" ry="9" /><ellipse cx="138" cy="22" rx="5" ry="9" />
      <rect x="120" y="40" width="22" height="16" rx="2" /><circle cx="150" cy="44" r="4" />
    </g>
    <rect x="136" y="64" width="18" height="18" rx="2" className={styles.outline} />
  </>,
  wide: () => <Room />,
  four_view: () => <>
    <Room x={2} y={2} scale={0.475} /><Room x={82} y={2} scale={0.475} />
    <Room x={2} y={47} scale={0.475} /><Room x={82} y={47} scale={0.475} />
  </>,
  product: () => <>
    <rect y="58" width="160" height="32" className={styles.panel} />
    <path d="M44 20 L68 20 L64 74 L48 74 Z" className={styles.fig} />
    <rect x="40" y="14" width="32" height="7" rx="2" className={styles.fig} />
    <rect x="108" y="12" width="40" height="30" rx="3" className={styles.panel} />
    <rect x="108" y="48" width="40" height="30" rx="3" className={styles.panel} />
    <circle cx="128" cy="63" r="8" className={styles.figDark} />
    <path d="M122 18 L134 18 L132 36 L124 36 Z" className={styles.figDark} />
  </>,
}

interface LayoutThumbProps {
  layoutKey: string
  label: string
  width: number
  active?: boolean
}

/** 版式示意图（16:9 底框）。TOML 里新增的未知版式显示通用占位。 */
export function LayoutThumb({ layoutKey, label, width, active = false }: LayoutThumbProps): ReactElement {
  const drawing = DRAWINGS[layoutKey]
  return <span className={[styles.thumb, active ? styles.thumbActive : ''].filter(Boolean).join(' ')}
    style={{ width, height: Math.round(width * 9 / 16) }}>
    <svg viewBox="0 0 160 90" width="100%" height="100%" role="img" aria-label={label}>
      {drawing ? drawing() : <rect x="40" y="15" width="80" height="60" rx="4" className={styles.panel} />}
    </svg>
  </span>
}

interface LayoutChipProps {
  kind: LayoutKind; value: string; title: string; hint: string
  overridden?: boolean; size?: 'small' | 'medium'
  onChange: (key: string) => void; onReset?: () => void
}

export function LayoutChip({ kind, value, title, hint, overridden = false, size = 'small', onChange, onReset }: LayoutChipProps) {
  const [open, setOpen] = useState(false)
  const anchor = useRef<HTMLButtonElement>(null)
  const options = IMAGE_LAYOUTS[kind]
  const current = effectiveLayout(kind, value)
  const selectable = options.length > 1
  const className = `${styles.chip} ${size === 'medium' ? styles.medium : ''} ${overridden ? styles.overridden : ''}`
  const body = <>
    <LayoutThumb layoutKey={current.key} label={current.label} width={size === 'medium' ? 44 : 36} active={overridden || open} />
    <span>{current.label}</span><span className={styles.ratio}>{current.ratio}</span>
    {selectable && <span aria-hidden>⌄</span>}
  </>
  if (!selectable) return <span className={`${className} ${styles.fixed}`} title="该类资产只有这一种版式">{body}</span>
  return <>
    <button ref={anchor} type="button" className={className} aria-label={`${title}：${current.label}`} aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(v => !v)}>{body}</button>
    {open && <Overlay anchor={anchor} label={title} onClose={() => setOpen(false)} className={styles.popover}>
      <div className={styles.panelHead}><strong>{title}</strong><span>{hint}</span></div>
      <div className={styles.options}>
        {options.map((option, index) => {
          const active = option.key === current.key
          return <button type="button" key={option.key} aria-pressed={active} className={`${styles.option} ${active ? styles.active : ''}`}
            onClick={() => { onChange(option.key); setOpen(false) }}>
            <LayoutThumb layoutKey={option.key} label={option.label} width={186} active={active} />
            <span className={styles.optionName}><strong>{option.label}</strong><span className={styles.badge}>{option.ratio}</span>{index === 0 && <span className={styles.badge}>默认</span>}</span>
            <span className={styles.description}>{option.description}</span>
            {active && <span className={styles.check} aria-hidden>✓</span>}
          </button>
        })}
      </div>
      {onReset && <div className={styles.footer}>
        <span>这一张将按 <strong>{current.ratio}</strong> 出图，其他资产不受影响</span>
        <button type="button" onClick={() => { onReset(); setOpen(false) }}>恢复本批默认</button>
      </div>}
    </Overlay>}
  </>
}
