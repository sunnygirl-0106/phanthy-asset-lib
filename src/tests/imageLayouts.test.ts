import { beforeAll, beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import { composePrompt, layoutText, layoutTextId, defaultBatchLayouts, defaultLayoutKey, effectiveLayout, effectiveRatio, IMAGE_LAYOUTS, IMAGE_RATIOS, isLayoutOverridden, validImageRatio, layoutKindOf, layoutOption, type LayoutKind } from '../data/imageLayouts'
import type { Asset } from '../data/types'
import layoutTextFixture from '../../doc/附件-1116-版式文字.json'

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


describe('版式文字与完整提示词', () => {
  it('24 段预置文字与生产附件逐字一致，自定义文字为空', () => {
    let count = 0
    for (const kind of Object.keys(IMAGE_LAYOUTS) as LayoutKind[]) {
      const expected: Record<string, string> = layoutTextFixture[kind]
      expect(IMAGE_LAYOUTS[kind].filter(o => o.key !== 'custom').map(o => o.key).sort()).toEqual(Object.keys(expected).sort())
      for (const layout of IMAGE_LAYOUTS[kind]) {
        expect(layout.text).toBe(layout.key === 'custom' ? '' : expected[layout.key])
        expect(layoutText(kind, layout.key)).toBe(layout.text)
        if (layout.key !== 'custom') count++
      }
      expect(layoutText(kind, 'unknown')).toBe('')
    }
    expect(count).toBe(24)
  })
  it('预置文字以空行追加，仅去掉用户提示词的尾部空白', () => {
    for (const kind of Object.keys(IMAGE_LAYOUTS) as LayoutKind[]) {
      for (const layout of IMAGE_LAYOUTS[kind].filter(o => o.key !== 'custom')) {
        expect(composePrompt('  人物描述  \n\t', kind, layout.key)).toBe('  人物描述\n\n' + layout.text)
        expect(composePrompt('', kind, layout.key)).toBe('\n\n' + layout.text)
      }
      expect(composePrompt('  原提示词  \n', kind, 'custom')).toBe('  原提示词  \n')
      expect(composePrompt('原提示词  ', kind, 'unknown')).toBe('原提示词  ')
    }
  })
})

describe('单个生成保存版式', () => {
  it('自定义保存有效比例，预置、未传及非法比例清除历史值，不污染提示词', () => {
    const original = asset('d_suke')
    const other = asset('d_ajie')
    for (const ratio of IMAGE_RATIOS) {
      expect(store.getState().setImageLayout('d_suke', 'custom', ratio).ok).toBe(true)
      expect(asset('d_suke').imageRatio).toBe(ratio)
    }
    for (const [key, ratio] of [['headshot', '21:9'], ['custom', undefined], ['custom', 'bad']]) {
      store.getState().setImageLayout('d_suke', 'custom', '21:9')
      store.getState().setImageLayout('d_suke', key!, ratio)
      expect(asset('d_suke').imageLayout).toBe(key)
      expect(asset('d_suke').imageRatio).toBeUndefined()
      expect(asset('d_suke').prompt).toBe(original.prompt)
      expect(asset('d_suke').candidates).toEqual(original.candidates)
    }
    expect(asset('d_ajie')).toBe(other)
  })
  it('没有生成权限或资产不存在时不写入', () => {
    const before = store.getState().world
    expect(store.getState().setImageLayout('missing', 'headshot').ok).toBe(false)
    expect(store.getState().setImageLayout('a_cyber_police', 'custom', '1:1').ok).toBe(false)
    expect(store.getState().world).toBe(before)
  })
  it('生成候选图仍保留原提示词，回滚定义层不撤销已生成时的版式', () => {
    const original = asset('d_suke')
    store.getState().setImageLayout('d_suke', 'headshot')
    store.getState().appendCandidates('d_suke', ['/generated.png'])
    store.getState().revertAssetFields('d_suke', original)
    expect(asset('d_suke').imageLayout).toBe('headshot')
    expect(asset('d_suke').candidates?.slice(-1)[0]?.prompt).toBe(original.prompt)
  })
})


describe('资产级版式文字编辑', () => {
  it('完整提示词使用编辑值，清空不追加；自定义始终不追加', () => {
    expect(composePrompt('  主提示词  \n', 'character', 'headshot', '白色背景。')).toBe('  主提示词\n\n白色背景。')
    expect(composePrompt('  主提示词  \n', 'character', 'headshot', '')).toBe('  主提示词  \n')
    expect(composePrompt('主提示词  ', 'character', 'headshot', ' \n\t')).toBe('主提示词  ')
    expect(composePrompt('主提示词', 'character', 'custom', '忽略这段')).toBe('主提示词')
    expect(composePrompt('主提示词', 'character', 'missing', '忽略这段')).toBe('主提示词')
  })

  it('保存当前资产各版式的修改，空字符串不回退，不影响其他资产和公共模板', () => {
    const original = asset('d_suke').prompt
    const preset = layoutText('character', 'headshot')
    const other = asset('d_ajie')
    store.getState().setImageLayout('d_suke', 'headshot', undefined, '白色背景。')
    store.getState().setImageLayout('d_suke', 'three_view', undefined, '')
    store.getState().setImageLayout('d_suke', 'custom', '21:9', '不应保存')
    expect(asset('d_suke').imageLayoutTexts).toEqual({ 'character:headshot': '白色背景。', 'character:three_view': '' })
    store.getState().setImageLayout('d_suke', 'headshot')
    expect(asset('d_suke').imageLayoutTexts?.['character:headshot']).toBe('白色背景。')
    expect(asset('d_suke').prompt).toBe(original)
    expect(asset('d_ajie')).toBe(other)
    expect(layoutText('character', 'headshot')).toBe(preset)
    store.getState().setImageLayout('d_suke', 'headshot', undefined, preset)
    expect(asset('d_suke').imageLayoutTexts).toEqual({ 'character:three_view': '' })
  })

  it('角色与造型即使同名版式也分别保存；无权限和未知版式不会写入文字', () => {
    expect(layoutTextId('character', 'three_view')).not.toBe(layoutTextId('look', 'three_view'))
    store.getState().setImageLayout('d_ajie_suit', 'three_view', undefined, '保留西装。')
    expect(asset('d_ajie_suit').imageLayoutTexts).toEqual({ 'look:three_view': '保留西装。' })
    expect(store.getState().setImageLayout('a_cyber_police', 'headshot', undefined, '无权修改').ok).toBe(false)
    expect(asset('a_cyber_police').imageLayoutTexts).toBeUndefined()
    store.getState().setImageLayout('d_suke', 'missing', undefined, '未知版式')
    expect(asset('d_suke').imageLayoutTexts).toBeUndefined()
  })

  it('单个生成保存完整提示词快照，资产提示词仍不混入版式文字', () => {
    const prompt = asset('d_suke').prompt!
    const text = '改为白色背景。'
    store.getState().setImageLayout('d_suke', 'headshot', undefined, text)
    const full = composePrompt(prompt, 'character', 'headshot', text)
    store.getState().appendCandidates('d_suke', ['/generated.png'], full)
    expect(asset('d_suke').candidates?.slice(-1)[0]).toMatchObject({ prompt, generationPrompt: full })
    expect(asset('d_suke').prompt).toBe(prompt)
  })

  it('批量仅保存实际生成行的文字，分波生成使用点击生成时的完整提示词', () => {
    vi.useFakeTimers()
    const prompt = asset('d_ajie').prompt!
    const lookPrompt = asset('d_ajie_suit').prompt!
    store.getState().batchGenerate(['d_ajie', 'd_ajie_suit', 'a_cyber_police'], '/placeholder.png', 1, {
      d_ajie: { layout: 'headshot', text: '' },
      d_ajie_suit: { layout: 'three_view', text: '只保留正面和背面。' },
      d_suke: { layout: 'headshot', text: '未勾选，不保存' },
      a_cyber_police: { layout: 'headshot', text: '无权限，不保存' },
    })
    store.getState().setPrompt('d_ajie_suit', '生成中改了主提示词')
    vi.runAllTimers()
    expect(asset('d_ajie').imageLayoutTexts).toEqual({ 'character:headshot': '' })
    expect(asset('d_ajie').candidates?.[0].generationPrompt).toBe(prompt)
    expect(asset('d_ajie_suit').imageLayoutTexts).toEqual({ 'look:three_view': '只保留正面和背面。' })
    expect(asset('d_ajie_suit').candidates?.[0].generationPrompt).toBe(lookPrompt.trimEnd() + '\n\n只保留正面和背面。')
    expect(asset('d_suke').imageLayoutTexts).toBeUndefined()
    expect(asset('a_cyber_police').imageLayoutTexts).toBeUndefined()
    store.getState().batchGenerate(['d_ajie_suit'], '/placeholder.png')
    vi.runAllTimers()
    expect(asset('d_ajie_suit').candidates?.[0].generationPrompt).toBe('生成中改了主提示词\n\n只保留正面和背面。')
  })
})
