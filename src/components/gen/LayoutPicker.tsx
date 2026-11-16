import { useEffect, useRef, useState, type ReactElement } from 'react'
import { IMAGE_LAYOUTS, IMAGE_RATIOS, effectiveLayout, effectiveRatio, type LayoutKind } from '../../data/imageLayouts'
import { assetUrl } from '../../utils/assets'
import Overlay from './Overlay'
import styles from './LayoutPicker.module.css'

interface LayoutThumbProps {
  kind: LayoutKind
  layoutKey: string
  label: string
  width: number | '100%'
  active?: boolean
}

/** 使用原始透明 PNG；角色与造型各用对应图片，自定义图标共用。 */
export function LayoutThumb({ kind, layoutKey, label, width, active = false }: LayoutThumbProps): ReactElement {
  const imageKey = layoutKey === 'custom' || layoutKey === 'prop_three_view' ? layoutKey : `${kind}_${layoutKey}`
  return <span className={`${styles.thumb} ${active ? styles.thumbActive : ''}`}
    style={{ width, aspectRatio: '16 / 9' }}>
    <img src={assetUrl(`assets/layout-icons/${imageKey}.png`)} alt={label} draggable={false} />
  </span>
}

interface LayoutChipProps {
  kind: LayoutKind; value: string; title: string
  disabled?: boolean
  overridden?: boolean; size?: 'small' | 'medium'; categoryLabel?: string
  rowRatio?: string; batchRatio?: string; onRatioChange?: (ratio?: string) => void
  onChange: (key: string) => void; onReset?: () => void
}

export function LayoutChip({ kind, value, title, disabled = false, overridden = false, size = 'small', categoryLabel, rowRatio, batchRatio, onRatioChange, onChange, onReset }: LayoutChipProps) {
  const [open, setOpen] = useState(false)
  useEffect(() => { if (disabled) setOpen(false) }, [disabled])
  const anchor = useRef<HTMLButtonElement>(null)
  const options = IMAGE_LAYOUTS[kind]
  const current = effectiveLayout(kind, value)
  const ratio = effectiveRatio(kind, current, rowRatio, batchRatio)
  const inheritedRatio = effectiveRatio(kind, current, undefined, batchRatio)
  const ratioOverridden = current.key === 'custom' && !!onRatioChange && (!!rowRatio || !!batchRatio)
  const className = `${styles.chip} ${size === 'medium' ? styles.medium : ''} ${overridden ? styles.overridden : ''}`
  const body = <>
    {categoryLabel && <span className={styles.categoryLabel}>{categoryLabel}</span>}
    <LayoutThumb kind={kind} layoutKey={current.key} label={current.label} width={size === 'medium' ? 44 : 36} active={overridden || open} />
    <span>{current.label}</span><span className={`${styles.ratio} ${ratioOverridden ? styles.ratioAccent : ''}`}>{onRatioChange ? ratio : current.ratio ?? '—'}</span>
    <span aria-hidden>⌄</span>
  </>
  return <>
    <button ref={anchor} type="button" disabled={disabled} className={className} aria-label={`${title}：${current.label}`} aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(v => !v)}>{body}</button>
    {open && !disabled && <Overlay anchor={anchor} label={title} onClose={() => setOpen(false)} className={styles.popover}>
      <div className={styles.panelHead}><strong>{title}</strong></div>
      <div className={styles.options}>
        {options.map((option, index) => {
          const active = option.key === current.key
          return <button type="button" key={option.key} aria-pressed={active} className={`${styles.option} ${active ? styles.active : ''}`}
            onClick={() => { onChange(option.key); if (!onRatioChange) setOpen(false) }}>
            <LayoutThumb kind={kind} layoutKey={option.key} label={option.label} width="100%" active={active} />
            <span className={styles.optionName}><strong>{option.label}</strong>{option.ratio && <span className={styles.badge}>{option.ratio}</span>}{index === 0 && <span className={styles.badge}>默认</span>}</span>
            <span className={styles.description}>{option.description}</span>
            {active && <span className={styles.check} aria-hidden>✓</span>}
          </button>
        })}
      </div>
      {onRatioChange && current.key === 'custom' && <div className={styles.ratioSection}>
        <div className={styles.ratioChoices} role="group" aria-label="画面比例">
          <span>画面比例</span>
          <button type="button" aria-pressed={!rowRatio} onClick={() => onRatioChange(undefined)}>
            {batchRatio ? '跟随底栏' : '默认'} · {inheritedRatio}
          </button>
          {IMAGE_RATIOS.map(option => <button type="button" key={option} aria-pressed={rowRatio === option}
            onClick={() => onRatioChange(option)}>{option}</button>)}
        </div>
      </div>}
      {onReset && <div className={styles.footer}>
        <button type="button" onClick={() => { onReset(); setOpen(false) }}>恢复本批默认</button>
      </div>}
    </Overlay>}
  </>
}
