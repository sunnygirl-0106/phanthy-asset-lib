import { beforeAll, beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import { defaultBatchLayouts, defaultLayoutKey, effectiveLayout, effectiveRatio, IMAGE_LAYOUTS, IMAGE_RATIOS, isLayoutOverridden, validImageRatio, layoutKindOf, layoutOption, type LayoutKind } from '../data/imageLayouts'
import type { Asset } from '../data/types'

let store: typeof import('../store/useStore').useStore
beforeAll(async () => {
  const data = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => { data.set(key, value) },
    removeItem: (key: string) => { data.delete(key) },
  })
  store = (await import('../store/useStore')).useStore
})
beforeEach(() => {
  store.getState().resetDemo()
  store.getState().runDemoAnalyze()
})
afterEach(() => { vi.useRealTimers() })
const asset = (id: string) => store.getState().world.assets.find(a => a.id === id)!

describe('出图版式目录与优先级', () => {
  it('每类第一项是默认，最后一项是自定义且没有推荐比例', () => {
    expect(Object.values(IMAGE_LAYOUTS).map(options => options.length)).toEqual([8, 6, 6, 5, 4])
    expect(IMAGE_RATIOS).toEqual(['1:1', '16:9', '9:16', '4:3', '3:4', '3:2', '2:3', '21:9'])
    expect(layoutOption('character', 'headshot')?.ratio).toBe('1:1')
    for (const kind of Object.keys(IMAGE_LAYOUTS) as LayoutKind[]) {
      expect(layoutOption(kind, defaultLayoutKey(kind))).toBe(IMAGE_LAYOUTS[kind][0])
      expect(defaultBatchLayouts()[kind]).toBe(defaultLayoutKey(kind))
      const options = IMAGE_LAYOUTS[kind]
      expect(options[options.length - 1]).toMatchObject({ key: 'custom', ratio: null })
      expect(new Set(options.map(option => option.key)).size).toBe(options.length)
      for (const option of options.slice(0, -1)) expect(IMAGE_RATIOS).toContain(option.ratio)
    }
  })
  it('资产级服装槽识别造型；图级槽、失效引用和其它类目不会误判', () => {
    const world = store.getState().world
    expect(layoutKindOf(asset('d_ajie_suit'), world)).toBe('look')
    expect(layoutKindOf(asset('d_suke_pajamas'), world)).toBe('look')
    expect(layoutKindOf(asset('d_ajie'), world)).toBe('character')
    expect(layoutKindOf(asset('d_living_room'), world)).toBe('scene')
    const a = asset('d_ajie')
    expect(layoutKindOf({ ...a, references: [{ kind: 'asset', assetId: 'missing' }] }, world)).toBe('character')
    expect(layoutKindOf({ ...a, references: [{ kind: 'image', url: '/costume.png' }] }, world)).toBe('character')
    for (const category of ['costume', 'prop', 'audio', 'other'] as Asset['category'][]) {
      expect(layoutKindOf({ ...a, category }, world)).toBe(category === 'audio' || category === 'other' ? null : category)
    }
  })
  it('单行优先于本批默认，清掉单行后跟随本批；非法历史 key 回退', () => {
    expect(effectiveLayout('character', 'headshot', 'seven_view').key).toBe('headshot')
    expect(effectiveLayout('character', undefined, 'seven_view').key).toBe('seven_view')
    expect(effectiveLayout('character').key).toBe('three_view')
    expect(effectiveLayout('character', 'flat_lay', 'seven_view').key).toBe('seven_view')
    expect(effectiveLayout('character', 'unknown', 'unknown').key).toBe('three_view')
    expect(effectiveLayout('look', 'headshot', 'seven_view').key).toBe('three_view')
    expect(layoutOption('character', 'unknown')).toBeUndefined()
  })
})

describe('比例与单独设置', () => {
  it('所有预置版式固定比例，忽略历史单行比例和底栏比例', () => {
    for (const kind of Object.keys(IMAGE_LAYOUTS) as LayoutKind[]) {
      for (const layout of IMAGE_LAYOUTS[kind].filter(option => option.key !== 'custom')) {
        expect(effectiveRatio(kind, layout)).toBe(layout.ratio)
        for (const ratio of IMAGE_RATIOS) {
          expect(effectiveRatio(kind, layout, ratio, '21:9')).toBe(layout.ratio)
          expect(effectiveRatio(kind, layout, undefined, ratio)).toBe(layout.ratio)
        }
      }
    }
    expect(effectiveRatio('character', effectiveLayout('character', 'seven_view'), '1:1', '9:16')).toBe('16:9')
  })
  it('自定义忽略非法历史比例，逐级回退', () => {
    const layout = effectiveLayout('character', 'custom')
    expect(effectiveRatio('character', layout, 'bad', '21:9')).toBe('21:9')
    expect(effectiveRatio('character', layout, 'bad', 'bad')).toBe('16:9')
    expect(validImageRatio('bad')).toBeUndefined()
    expect(validImageRatio('')).toBeUndefined()
    for (const ratio of IMAGE_RATIOS) expect(effectiveRatio('character', layout, ratio, '16:9')).toBe(ratio)
  })
  it('自定义仍服从行内和底栏比例，否则回退到该类默认推荐比例', () => {
    for (const kind of Object.keys(IMAGE_LAYOUTS) as LayoutKind[]) {
      const layout = effectiveLayout(kind, 'custom')
      expect(effectiveRatio(kind, layout, '2:3', '21:9')).toBe('2:3')
      expect(effectiveRatio(kind, layout, undefined, '21:9')).toBe('21:9')
      expect(effectiveRatio(kind, layout)).toBe(IMAGE_LAYOUTS[kind][0].ratio)
    }
  })
  it('版式不同或自定义设有单行比例即单独设置；预置的历史比例不标记', () => {
    expect(isLayoutOverridden('character', 'headshot', 'three_view')).toBe(true)
    expect(isLayoutOverridden('character', 'headshot', 'headshot')).toBe(false)
    expect(isLayoutOverridden('character', 'headshot', 'headshot', '1:1')).toBe(false)
    expect(isLayoutOverridden('character', 'custom', 'custom', '1:1')).toBe(true)
    expect(isLayoutOverridden('character', 'custom', 'custom')).toBe(false)
    expect(isLayoutOverridden('character', undefined, 'headshot', '21:9')).toBe(false)
    expect(isLayoutOverridden('character', undefined, 'custom', '21:9')).toBe(true)
    expect(isLayoutOverridden('character', undefined, 'headshot')).toBe(false)
    expect(isLayoutOverridden('character', 'bad', 'headshot', 'bad')).toBe(false)
  })
})

describe('批量生成保存版式与单行比例', () => {
  it('仅实际生成的资产保存选择，分波生成和重新生成保留版式', () => {
    vi.useFakeTimers()
    const r = store.getState().batchGenerate(['d_ajie', 'd_ajie_suit', 'a_cyber_police'], '/placeholder.png', 2, {
      d_ajie: { layout: 'custom', ratio: '1:1' }, d_ajie_suit: { layout: 'three_view', ratio: '1:1' }, d_suke: { layout: 'seven_view', ratio: '1:1' }, a_cyber_police: { layout: 'custom', ratio: '1:1' },
    })
    expect(r.ok).toBe(true)
    expect(asset('d_ajie').imageLayout).toBe('custom')
    expect(asset('d_ajie').imageRatio).toBe('1:1')
    vi.runAllTimers()
    expect(asset('d_ajie_suit').imageLayout).toBe('three_view')
    expect(asset('d_ajie_suit').imageRatio).toBeUndefined()
    expect(asset('d_suke').imageLayout).toBeUndefined()
    expect(asset('d_suke').imageRatio).toBeUndefined()
    expect(asset('a_cyber_police').imageLayout).toBeUndefined()
    expect(asset('a_cyber_police').imageRatio).toBeUndefined()
    expect(asset('d_ajie').candidates).toHaveLength(2)
    store.getState().batchGenerate(['d_ajie'], '/placeholder.png')
    vi.runAllTimers()
    expect(asset('d_ajie').imageLayout).toBe('custom')
    expect(asset('d_ajie').imageRatio).toBe('1:1')
  })
  it('提供版式但未提供单行比例时清除旧比例，自定义和原提示词均保留', () => {
    vi.useFakeTimers()
    const prompt = asset('d_suke').prompt
    store.getState().batchGenerate(['d_suke'], '/placeholder.png', 1, { d_suke: { layout: 'custom', ratio: '1:1' } })
    vi.runAllTimers()
    store.getState().batchGenerate(['d_suke'], '/placeholder.png', 1, { d_suke: { layout: 'custom' } })
    expect(asset('d_suke').imageLayout).toBe('custom')
    expect(asset('d_suke').imageRatio).toBeUndefined()
    vi.runAllTimers()
    expect(asset('d_suke').imageRatio).toBeUndefined()
    expect(asset('d_suke').prompt).toBe(prompt)
    expect(asset('d_suke').candidates?.[0].prompt).toBe(prompt)
  })
  it('自定义改为七视图时清除旧比例，即使传入比例也不能保存', () => {
    vi.useFakeTimers()
    store.getState().batchGenerate(['d_suke'], '/placeholder.png', 1, { d_suke: { layout: 'custom', ratio: '1:1' } })
    vi.runAllTimers()
    expect(asset('d_suke').imageRatio).toBe('1:1')
    store.getState().batchGenerate(['d_suke'], '/placeholder.png', 1, { d_suke: { layout: 'seven_view', ratio: '1:1' } })
    vi.runAllTimers()
    expect(asset('d_suke').imageLayout).toBe('seven_view')
    expect(asset('d_suke').imageRatio).toBeUndefined()
  })
  it('自定义也不保存不支持的比例', () => {
    vi.useFakeTimers()
    store.getState().batchGenerate(['d_suke'], '/placeholder.png', 1, { d_suke: { layout: 'custom', ratio: 'bad' } })
    vi.runAllTimers()
    expect(asset('d_suke').imageLayout).toBe('custom')
    expect(asset('d_suke').imageRatio).toBeUndefined()
  })
  it('生成中的资产被跳过，不覆盖已保存的版式', () => {
    vi.useFakeTimers()
    store.getState().batchGenerate(['d_suke'], '/placeholder.png', 1, { d_suke: { layout: 'custom', ratio: '1:1' } })
    expect(store.getState().batchGenerate(['d_suke'], '/placeholder.png', 1, { d_suke: { layout: 'seven_view', ratio: '21:9' } }).ok).toBe(false)
    vi.runAllTimers()
    expect(asset('d_suke').imageLayout).toBe('custom')
    expect(asset('d_suke').imageRatio).toBe('1:1')
  })
})
