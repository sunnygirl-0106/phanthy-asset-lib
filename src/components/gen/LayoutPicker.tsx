import { useRef, useState, type ReactElement } from 'react'
import { IMAGE_LAYOUTS, IMAGE_RATIOS, effectiveLayout, effectiveRatio, type LayoutKind } from '../../data/imageLayouts'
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

function Headless({ x, y, scale, back = false }: { x: number; y: number; scale: number; back?: boolean }) {
  return <g transform={`translate(${x},${y}) scale(${scale})`} className={back ? styles.figDark : styles.fig}>
    <rect x="4" y="0" width="12" height="20" rx="3" />
    <rect x="1" y="1" width="3" height="17" rx="1.5" /><rect x="16" y="1" width="3" height="17" rx="1.5" />
    <rect x="5" y="20" width="4.5" height="26" rx="2" /><rect x="10.5" y="20" width="4.5" height="26" rx="2" />
  </g>
}
const MOUTHS = ['M-4 3 Q0 7 4 3', 'M-4 5 Q0 1 4 5', 'M-3 4 L3 4', 'M-4 2 Q0 8 4 2', 'M-2 3 Q0 6 2 3',
  'M-4 5 Q0 2 4 5', 'M-4 3 Q0 6 4 3', 'M-3 3 L3 5', 'M-4 4 Q0 7 4 4']

const DRAWINGS: Record<string, () => ReactElement> = {
  full_three_view: () => <>
    <Figure x={40} y={8} scale={1.25} /><SideFigure x={68} y={8} scale={1.25} /><Figure x={96} y={8} scale={1.25} back />
  </>,
  full_body: () => <>
    <rect x="56.5" y="4" width="47" height="82" rx="3" className={styles.panel} />
    <Figure x={68} y={11} scale={1.2} />
  </>,
  half_body: () => <>
    <rect x="49" y="4" width="62" height="82" rx="3" className={styles.panel} />
    <g className={styles.fig}><circle cx="80" cy="32" r="12" /><path d="M54 86 Q54 52 80 50 Q106 52 106 86 Z" /></g>
  </>,
  headshot: () => <>
    <rect x="39" y="4" width="82" height="82" rx="3" className={styles.panel} />
    <Bust x={51.5} y={20} scale={1.9} />
  </>,
  expressions: () => <>
    <rect x="39" y="4" width="82" height="82" rx="3" className={styles.panel} />
    {MOUTHS.map((d, i) => <g key={i} transform={`translate(${52.7 + (i % 3) * 27.3},${17.7 + Math.floor(i / 3) * 27.3})`}>
      <circle r="10" className={styles.fig} /><path d={d} className={styles.cut} />
    </g>)}
  </>,
  poses: () => <>
    <Figure x={30} y={10} scale={1.2} />
    <g transform="translate(66,10) scale(1.2)" className={styles.fig}>
      <circle cx="10" cy="6" r="5" /><rect x="6" y="12" width="8" height="20" rx="3" />
      <rect x="8" y="13" width="4" height="17" rx="2" transform="rotate(18 10 13)" />
      <rect x="7" y="31" width="5" height="27" rx="2" transform="rotate(16 9 32)" />
      <rect x="9" y="31" width="5" height="27" rx="2" transform="rotate(-16 11 32)" />
    </g>
    <g className={styles.fig}>
      <circle cx="116" cy="30" r="6" /><rect x="110" y="37" width="12" height="22" rx="3" />
      <rect x="110" y="55" width="24" height="6" rx="2" /><rect x="129" y="55" width="5" height="25" rx="2" />
    </g>
    <rect x="104" y="61" width="26" height="4" rx="1" className={styles.figDark} />
    <rect x="106" y="65" width="3" height="16" className={styles.figDark} />
  </>,
  mannequin: () => <>
    {([[36, 1], [80, 0.62], [124, 1]] as const).map(([cx, sx], i) => <g key={i} transform={`translate(${cx},0) scale(${sx},1)`}>
      <path d="M-14 16 Q0 8 14 16 L16 44 L11 66 L-11 66 L-16 44 Z" className={i === 2 ? styles.figDark : styles.fig} />
      <rect x="-1.5" y="66" width="3" height="14" className={styles.figDark} />
      <rect x="-9" y="80" width="18" height="3" rx="1.5" className={styles.figDark} />
    </g>)}
  </>,
  hanger: () => <>
    <rect x="49" y="4" width="62" height="82" rx="3" className={styles.panel} />
    <path d="M80 9 Q84 9 84 13 Q84 16 80 18 L60 27 L100 27 Z" className={styles.outline} />
    <g transform="translate(16,22) scale(0.8)" className={styles.fig}><Shirt /></g>
  </>,
  model_wear: () => <>
    <rect x="20" y="4" width="120" height="82" rx="3" className={styles.panel} />
    <Headless x={44} y={8} scale={1.5} /><Headless x={92} y={8} scale={1.5} back />
  </>,
  detail_grid: () => <>
    {([[41, 6], [81, 6], [41, 46], [81, 46]] as const).map(([x, y]) =>
      <rect key={`${x}-${y}`} x={x} y={y} width="38" height="38" rx="3" className={styles.panel} />)}
    <circle cx="54" cy="25" r="5" className={styles.fig} /><circle cx="68" cy="25" r="5" className={styles.fig} />
    <path d="M84 40 L116 9 M84 30 L106 9 M94 40 L116 19" className={styles.line} strokeWidth={2} />
    <g className={styles.fig}><circle cx="60" cy="65" r="5" /><circle cx="52" cy="59" r="3" /><circle cx="68" cy="59" r="3" />
      <circle cx="52" cy="71" r="3" /><circle cx="68" cy="71" r="3" /></g>
    <path d="M100 49 L100 81 M95 53 L105 57 M95 61 L105 65 M95 69 L105 73" className={styles.outline} />
  </>,
  ultrawide: () => <>
    <g transform="translate(0,10.7) scale(1,0.762)"><Room /></g>
    <rect width="160" height="10.7" className={styles.bar} /><rect y="79.3" width="160" height="10.7" className={styles.bar} />
  </>,
  top_plan: () => <>
    <rect x="39" y="4" width="82" height="82" rx="3" className={styles.panel} />
    <rect x="45" y="10" width="70" height="70" className={styles.outline} />
    <path d="M95 80 A14 14 0 0 1 109 66" className={styles.line} strokeWidth={1.5} />
    <rect x="50" y="15" width="34" height="12" rx="2" className={styles.fig} />
    <rect x="60" y="38" width="20" height="14" rx="2" className={styles.figDark} />
    <rect x="96" y="15" width="14" height="30" rx="2" className={styles.fig} />
  </>,
  prop_three_view: () => <>
    <rect y="74" width="160" height="16" className={styles.panel} />
    <path d="M16 22 L40 22 L36 74 L20 74 Z" className={styles.fig} />
    <path d="M71 22 L89 22 L87 74 L73 74 Z" className={styles.fig} />
    <circle cx="132" cy="48" r="17" className={styles.fig} /><circle cx="132" cy="48" r="8" className={styles.figDark} />
  </>,
  hand_held: () => <>
    <rect x="49" y="4" width="62" height="82" rx="3" className={styles.panel} />
    <g className={styles.figDark}><rect x="72" y="44" width="26" height="30" rx="8" /><rect x="77" y="70" width="17" height="16" /></g>
    <rect x="68" y="12" width="24" height="44" rx="3" className={styles.fig} />
    <rect x="70" y="15" width="20" height="36" rx="1.5" className={styles.figDark} />
    <g className={styles.fig}><rect x="84" y="36" width="15" height="6.5" rx="3.2" /><rect x="84" y="44" width="16" height="6.5" rx="3.2" />
      <rect x="84" y="52" width="15" height="6.5" rx="3.2" /><rect x="60" y="40" width="9" height="20" rx="4.5" /></g>
  </>,
  custom: () => <>
    <rect x="30" y="12" width="100" height="66" rx="5" className={styles.dash} />
    <rect x="46" y="31" width="68" height="5" rx="2.5" className={styles.fig} />
    <rect x="46" y="42" width="54" height="5" rx="2.5" className={styles.fig} />
    <rect x="46" y="53" width="38" height="5" rx="2.5" className={styles.fig} />
  </>,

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
  rowRatio?: string; batchRatio?: string; onRatioChange?: (ratio?: string) => void
  onChange: (key: string) => void; onReset?: () => void
}

export function LayoutChip({ kind, value, title, hint, overridden = false, size = 'small', rowRatio, batchRatio, onRatioChange, onChange, onReset }: LayoutChipProps) {
  const [open, setOpen] = useState(false)
  const anchor = useRef<HTMLButtonElement>(null)
  const options = IMAGE_LAYOUTS[kind]
  const current = effectiveLayout(kind, value)
  const ratio = effectiveRatio(kind, current, rowRatio, batchRatio)
  const inheritedRatio = effectiveRatio(kind, current, undefined, batchRatio)
  const ratioOverridden = !!onRatioChange && (!!rowRatio || !!batchRatio)
  const className = `${styles.chip} ${size === 'medium' ? styles.medium : ''} ${overridden ? styles.overridden : ''}`
  const body = <>
    <LayoutThumb layoutKey={current.key} label={current.label} width={size === 'medium' ? 44 : 36} active={overridden || open} />
    <span>{current.label}</span><span className={`${styles.ratio} ${ratioOverridden ? styles.ratioAccent : ''}`}>{onRatioChange ? ratio : current.ratio ?? '—'}</span>
    <span aria-hidden>⌄</span>
  </>
  return <>
    <button ref={anchor} type="button" className={className} aria-label={`${title}：${current.label}`} aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(v => !v)}>{body}</button>
    {open && <Overlay anchor={anchor} label={title} onClose={() => setOpen(false)} className={styles.popover}>
      <div className={styles.panelHead}><strong>{title}</strong><span>{hint}</span></div>
      <div className={styles.options}>
        {options.map((option, index) => {
          const active = option.key === current.key
          return <button type="button" key={option.key} aria-pressed={active} className={`${styles.option} ${active ? styles.active : ''}`}
            onClick={() => { onChange(option.key); if (!onRatioChange) setOpen(false) }}>
            <LayoutThumb layoutKey={option.key} label={option.label} width={136} active={active} />
            <span className={styles.optionName}><strong>{option.label}</strong>{option.ratio && <span className={styles.badge}>{option.ratio}</span>}{index === 0 && <span className={styles.badge}>默认</span>}</span>
            <span className={styles.description}>{option.description}</span>
            {active && <span className={styles.check} aria-hidden>✓</span>}
          </button>
        })}
      </div>
      {current.key === 'custom' && <p className={styles.customNote}>提示词里自己写了排版时选这个，系统不会再追加版式，避免两段排版冲突。</p>}
      {onRatioChange && <div className={styles.ratioSection}>
        <div className={styles.ratioChoices} role="group" aria-label="画面比例">
          <span>画面比例</span>
          <button type="button" aria-pressed={!rowRatio} onClick={() => onRatioChange(undefined)}>
            {batchRatio ? '跟随底栏' : '跟随版式'} · {inheritedRatio}
          </button>
          {IMAGE_RATIOS.map(option => <button type="button" key={option} aria-pressed={rowRatio === option}
            onClick={() => onRatioChange(option)}>{option}</button>)}
        </div>
        {rowRatio && current.ratio && rowRatio !== current.ratio && <p className={styles.ratioWarning}>
          ⓘ 「{current.label}」按 {current.ratio} 设计，改成 {rowRatio} 后排版可能被压缩或留白
        </p>}
      </div>}
      {onReset && <div className={styles.footer}>
        <span>这一张将按 <strong>{ratio}</strong> 出图，其他资产不受影响</span>
        <button type="button" onClick={() => { onReset(); setOpen(false) }}>恢复本批默认</button>
      </div>}
    </Overlay>}
  </>
}
