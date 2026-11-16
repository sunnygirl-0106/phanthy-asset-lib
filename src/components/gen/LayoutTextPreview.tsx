import { useId, useState } from 'react'
import { layoutOption, layoutText, type LayoutKind } from '../../data/imageLayouts'
import styles from './LayoutTextPreview.module.css'

interface Props { kind: LayoutKind; layoutKey: string; defaultOpen: boolean }

export default function LayoutTextPreview({ kind, layoutKey, defaultOpen }: Props) {
  const [open, setOpen] = useState(defaultOpen)
  const textId = useId()
  const layout = layoutOption(kind, layoutKey)
  if (!layout) return null
  if (layoutKey === 'custom') return <div className={styles.custom}>
    自定义：不追加版式文字，按上面的提示词原样出图
  </div>
  const text = layoutText(kind, layoutKey)
  return <div className={`${styles.preview} ${open ? styles.open : styles.collapsed}`}>
    <div className={styles.head}>
      <span className={styles.tag}>版式文字 · {layout.label}</span>
      {open ? <span className={styles.hint}>出图时自动追加，不存进提示词</span>
        : <span className={styles.summary}>{text}</span>}
      <button type="button" aria-expanded={open} aria-controls={textId} onClick={() => setOpen(v => !v)}>
        {open ? '收起 ⌃' : '展开 ⌄'}
      </button>
    </div>
    <div id={textId} className={styles.text} hidden={!open}>{text}</div>
  </div>
}
