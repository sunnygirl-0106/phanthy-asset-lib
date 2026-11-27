/** 【测试】1127b：画布资产面板的类目 tab 随所在库收窄 */
import { describe, it, expect } from 'vitest'
import { visibleTabs, normalizeCategory } from '../components/canvas/CanvasAssetPanel'

describe('画布资产面板 · 类目 tab', () => {
  it('各库可见 tab', () => {
    expect(visibleTabs('project', false, false)).toHaveLength(7)
    expect(visibleTabs('team', false, false)).not.toContain('other')
    expect(visibleTabs('team', false, false)).toContain('audio')
    expect(visibleTabs('plaza', false, false)).not.toContain('audio')
    expect(visibleTabs('plaza', false, false)).not.toContain('other')
  })
  it('搜索中不收窄', () => {
    expect(visibleTabs('plaza', true, false)).toHaveLength(7)
  })
  it('选图模式三库都不含 audio / other', () => {
    for (const s of ['project', 'team', 'plaza'] as const) {
      expect(visibleTabs(s, false, true)).not.toContain('audio')
      expect(visibleTabs(s, false, true)).not.toContain('other')
    }
  })
  it('normalizeCategory 复位', () => {
    expect(normalizeCategory('other', 'team', false, false)).toBe('all')
    expect(normalizeCategory('audio', 'team', false, false)).toBe('audio')
    expect(normalizeCategory('audio', 'plaza', false, false)).toBe('all')
    expect(normalizeCategory('other', 'plaza', true, false)).toBe('other')
  })
})
