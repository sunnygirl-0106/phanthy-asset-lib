import { beforeAll, beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import { defaultBatchLayouts, defaultLayoutKey, effectiveLayout, IMAGE_LAYOUTS, layoutKindOf, layoutOption, type LayoutKind } from '../data/imageLayouts'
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
  it('每类的默认 key 存在，目录共八项，默认批次覆盖所有类', () => {
    expect(Object.values(IMAGE_LAYOUTS).flat()).toHaveLength(8)
    for (const kind of Object.keys(IMAGE_LAYOUTS) as LayoutKind[]) {
      expect(layoutOption(kind, defaultLayoutKey(kind))).toBe(IMAGE_LAYOUTS[kind][0])
      expect(defaultBatchLayouts()[kind]).toBe(defaultLayoutKey(kind))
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

describe('批量生成保存版式', () => {
  it('仅实际生成的资产保存选择，分波生成和重新生成保留版式', () => {
    vi.useFakeTimers()
    const r = store.getState().batchGenerate(['d_ajie', 'd_ajie_suit', 'a_cyber_police'], '/placeholder.png', 2, {
      d_ajie: 'headshot', d_ajie_suit: 'three_view', d_suke: 'seven_view', a_cyber_police: 'headshot',
    })
    expect(r.ok).toBe(true)
    expect(asset('d_ajie').imageLayout).toBe('headshot')
    vi.runAllTimers()
    expect(asset('d_ajie_suit').imageLayout).toBe('three_view')
    expect(asset('d_suke').imageLayout).toBeUndefined()
    expect(asset('a_cyber_police').imageLayout).toBeUndefined()
    expect(asset('d_ajie').candidates).toHaveLength(2)
    store.getState().batchGenerate(['d_ajie'], '/placeholder.png')
    vi.runAllTimers()
    expect(asset('d_ajie').imageLayout).toBe('headshot')
  })
  it('生成中的资产被跳过，不覆盖已保存的版式', () => {
    vi.useFakeTimers()
    store.getState().batchGenerate(['d_suke'], '/placeholder.png', 1, { d_suke: 'headshot' })
    expect(store.getState().batchGenerate(['d_suke'], '/placeholder.png', 1, { d_suke: 'seven_view' }).ok).toBe(false)
    vi.runAllTimers()
    expect(asset('d_suke').imageLayout).toBe('headshot')
  })
})
