/**
 * 【测试】audio-deposit.test.ts —— 1127：画布音频存入团队库、角色声音随申请一起审
 */

import { describe, it, expect, beforeAll, beforeEach } from 'vitest'
import { canEditVoice } from '../services/permission'
import { contributeToPlaza } from '../services/assetService'
import { AUDIO_COVER } from '../utils/assets'
import type { Asset, FlatImagePayload, User, Voice } from '../data/types'

function memStorage() {
  const m = new Map<string, string>()
  return {
    getItem: (k: string) => (m.has(k) ? m.get(k)! : null),
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let store: any
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let storeMod: any
beforeAll(async () => {
  ;(globalThis as unknown as { localStorage: unknown }).localStorage = memStorage()
  storeMod = await import('../store/useStore')
  store = storeMod.useStore
})
beforeEach(() => {
  store.getState().resetDemo()
  store.getState().runDemoAnalyze()
  store.getState().runDemoGenerate()
})

const audioPayload = (audioUrl: string, name = '雨声'): FlatImagePayload => ({
  url: AUDIO_COVER, name, category: 'audio', audioUrl,
})
const teamAudio = () =>
  store.getState().world.assets.filter((a: Asset) => a.scope === 'team' && a.category === 'audio')
const teamCount = () => store.getState().world.assets.filter((a: Asset) => a.scope === 'team').length
const user = (id: string): User => store.getState().world.users.find((u: User) => u.id === id)
const voice: Voice = { id: 'v_test', type: 'preset', name: '测试声', previewUrl: '/v.mp3' }

describe('画布音频存入团队库', () => {
  it('1 主账号直接存入：团队库多一条音频，fields.audioUrl 是节点音源', () => {
    store.getState().setCurrentUser('u_sunny')
    const before = teamAudio().length
    const r = store.getState().runSendImage({ target: 'team', payload: audioPayload('/a/rain.mp3') })
    expect(r.ok).toBe(true)
    expect(teamAudio().length).toBe(before + 1)
    expect(teamAudio().at(-1).fields.audioUrl).toBe('/a/rain.mp3')
  })

  it('2 子账号提交 → pending，团队库不变；主账号通过后入库', () => {
    store.getState().setCurrentUser('u_lin')
    const before = teamCount()
    expect(store.getState().runSendImage({ target: 'team', payload: audioPayload('/a/rain.mp3') }).ok).toBe(true)
    expect(teamCount()).toBe(before)
    const appl = store.getState().applications.at(-1)
    expect(appl.status).toBe('pending')
    store.getState().setCurrentUser('u_sunny')
    expect(store.getState().approveApplication(appl.id).ok).toBe(true)
    expect(teamCount()).toBe(before + 1)
    expect(teamAudio().at(-1).fields.audioUrl).toBe('/a/rain.mp3')
  })

  it('3 pending 时同一音频再提交被拦', () => {
    store.getState().setCurrentUser('u_lin')
    store.getState().runSendImage({ target: 'team', payload: audioPayload('/a/rain.mp3') })
    const r = store.getState().runSendImage({ target: 'team', payload: audioPayload('/a/rain.mp3', '雨声2') })
    expect(r.ok).toBe(false)
    expect(r.message).toContain('已提交，等待主账号审批')
  })

  it('4 团队库已有同音源的音频，再提交被拦', () => {
    store.getState().setCurrentUser('u_sunny')
    store.getState().runSendImage({ target: 'team', payload: audioPayload('/a/rain.mp3') })
    const r = store.getState().runSendImage({ target: 'team', payload: audioPayload('/a/rain.mp3?x=1', '雨声2') })
    expect(r.ok).toBe(false)
    expect(r.message).toContain('已存入团队库')
  })

  it('5 封面相同、音源不同的两段音频都能提交', () => {
    store.getState().setCurrentUser('u_lin')
    expect(store.getState().runSendImage({ target: 'team', payload: audioPayload('/a/1.mp3', '甲') }).ok).toBe(true)
    expect(store.getState().runSendImage({ target: 'team', payload: audioPayload('/a/2.mp3', '乙') }).ok).toBe(true)
  })

  it('6 音频投广场被拒', () => {
    expect(() => contributeToPlaza(audioPayload('/a/rain.mp3'), user('u_sunny'))).toThrow('音频暂不进素材广场')
  })
})

describe('角色声音随存入申请', () => {
  it('7 子账号存入带声音的角色：payload 带 voice，通过后团队资产声音相同', () => {
    store.getState().setCurrentUser('u_sunny')
    store.getState().setVoice('d_ajie', voice)
    store.getState().setCurrentUser('u_lin')
    const ajie = store.getState().world.assets.find((a: Asset) => a.id === 'd_ajie')
    store.getState().runSendImage({
      target: 'team',
      payload: { url: ajie.cover, name: '阿杰', category: 'character', voice: ajie.voice },
      sourceAssetId: 'd_ajie',
    })
    const appl = store.getState().applications.at(-1)
    expect(appl.payload.voice.id).toBe('v_test')
    store.getState().setCurrentUser('u_sunny')
    expect(store.getState().approveApplication(appl.id).ok).toBe(true)
    const made = store.getState().world.assets.find(
      (a: Asset) => a.scope === 'team' && a.category === 'character' && a.name === '阿杰',
    )
    expect(made.voice.id).toBe(ajie.voice.id)
  })

  it('8 selectDepositRows 透传 audioUrl、voice', () => {
    store.getState().setCurrentUser('u_lin')
    store.getState().runSendImage({ target: 'team', payload: { ...audioPayload('/a/rain.mp3'), duration: '0:12' } })
    store.getState().runSendImage({
      target: 'team', payload: { url: '/c.png', name: '带声音', category: 'character', voice },
    })
    store.getState().setCurrentUser('u_sunny')
    const rows = storeMod.selectDepositRows(store.getState())
    expect(rows.find((r: { name: string }) => r.name === '雨声')).toMatchObject({ audioUrl: '/a/rain.mp3', duration: '0:12' })
    expect(rows.find((r: { name: string }) => r.name === '带声音').voice.id).toBe('v_test')
  })
})

describe('权限', () => {
  it('9 团队资产改名：子账号失败，主账号成功', () => {
    const t = store.getState().world.assets.find((a: Asset) => a.scope === 'team')
    store.getState().setCurrentUser('u_lin')
    expect(store.getState().renameAsset(t.id, '新名字甲').ok).toBe(false)
    store.getState().setCurrentUser('u_sunny')
    expect(store.getState().renameAsset(t.id, '新名字甲').ok).toBe(true)
  })

  it('10 canEditVoice：子账号能改项目角色、不能改团队角色；主账号都能', () => {
    const w = store.getState().world
    const proj = w.assets.find((a: Asset) => a.id === 'd_ajie')
    const team = w.assets.find((a: Asset) => a.scope === 'team' && a.category === 'character')
    expect(canEditVoice(user('u_lin'), proj)).toBe(true)
    expect(canEditVoice(user('u_lin'), team)).toBe(false)
    expect(canEditVoice(user('u_sunny'), team)).toBe(true)
  })
})
