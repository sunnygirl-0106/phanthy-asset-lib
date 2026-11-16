import { useEffect, useId, useRef, useState } from 'react'
import { layoutOption, type LayoutKind } from '../../data/imageLayouts'
import styles from './LayoutTextPreview.module.css'

interface Props {
  kind: LayoutKind
  layoutKey: string
  defaultOpen: boolean
  value: string
  onChange: (text: string) => void
  disabled?: boolean
}

export default function LayoutTextPreview({ kind, layoutKey, defaultOpen, value, onChange, disabled = false }: Props) {
  const [open, setOpen] = useState(defaultOpen)
  const textId = useId()
  const input = useRef<HTMLTextAreaElement>(null)
  useEffect(() => {
    if (!open || !input.current) return
    input.current.style.height = 'auto'
    input.current.style.height = `${input.current.scrollHeight}px`
  }, [value, open, kind, layoutKey])
  const layout = layoutOption(kind, layoutKey)
  if (!layout) return null
  if (layoutKey === 'custom') return <div className={styles.custom}>
    自定义：不追加版式文字，按上面的提示词原样出图
  </div>
  return <div className={`${styles.preview} ${open ? styles.open : styles.collapsed}`}>
    <div className={styles.head}>
      <span className={styles.tag}>版式文字 · {layout.label}</span>
      {!open && <span className={styles.summary}>{value}</span>}
      <button type="button" aria-expanded={open} aria-controls={textId} onClick={() => setOpen(v => !v)}>
        {open ? '收起 ⌃' : '展开 ⌄'}
      </button>
    </div>
    <textarea ref={input} id={textId} className={styles.text} hidden={!open}
      aria-label={`版式文字 · ${layout.label}`} value={value} disabled={disabled}
      onChange={event => onChange(event.target.value)} rows={3} />
  </div>
}
