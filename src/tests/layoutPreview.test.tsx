import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import LayoutTextPreview from '../components/gen/LayoutTextPreview'
import GenSettingsBar from '../components/gen/GenSettingsBar'
import { DEFAULT_IMAGE_PARAMS } from '../data/imageModels'
import { IMAGE_RATIOS, layoutText } from '../data/imageLayouts'

describe('版式预览与底栏参数', () => {
  it('单个默认展开，批量默认收起，全文是只读文本', () => {
    for (const open of [true, false]) {
      const html = renderToStaticMarkup(<LayoutTextPreview kind="character" layoutKey="headshot" defaultOpen={open} />)
      expect(html).toContain(layoutText('character', 'headshot'))
      expect(html).toContain(`aria-expanded="${open}"`)
      expect(html.includes('hidden=""')).toBe(!open)
      expect(html).not.toContain('<textarea')
      expect(html).not.toContain('contenteditable')
    }
  })

  it('自定义只显示提示，未知版式不显示内容', () => {
    const html = renderToStaticMarkup(<LayoutTextPreview kind="scene" layoutKey="custom" defaultOpen={true} />)
    expect(html).toContain('自定义：不追加版式文字，按上面的提示词原样出图')
    expect(html).not.toContain('<button')
    expect(renderToStaticMarkup(<LayoutTextPreview kind="scene" layoutKey="missing" defaultOpen={true} />)).toBe('')
  })

  it('没有版式设置时保留模型行为；锁定值与说明覆盖当前参数', () => {
    const base = { model: 'seedream-4' as const, params: DEFAULT_IMAGE_PARAMS, onModelChange: () => {}, onParamsChange: () => {} }
    expect(renderToStaticMarkup(<GenSettingsBar {...base} />)).not.toContain('aria-label="比例：')
    const locked = renderToStaticMarkup(<GenSettingsBar {...base}
      paramLocks={{ ratio: { value: '16:9', note: '随版式', reason: '预置版式比例固定' } }} />)
    expect(locked).toContain('aria-label="比例：16:9（预置版式比例固定）" aria-disabled="true"')
    expect(locked).toContain('随版式')
    const custom = renderToStaticMarkup(<GenSettingsBar {...base} params={{ ...DEFAULT_IMAGE_PARAMS, ratio: '21:9' }} ratioOptions={IMAGE_RATIOS} />)
    expect(custom).toContain('aria-label="比例：21:9" aria-expanded="false"')
    expect(custom).not.toContain('随版式')
  })
})
