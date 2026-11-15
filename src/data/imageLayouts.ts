import type { Asset, World } from './types'

export type LayoutKind = 'character' | 'look' | 'costume' | 'scene' | 'prop'
export interface ImageLayout { key: string; label: string; ratio: string; description: string }
const threeView: ImageLayout = { key: 'three_view', label: '脸+三视图', ratio: '16:9', description: '左侧正脸特写，右侧正面、侧面、背面全身。' }
export const IMAGE_LAYOUTS: Record<LayoutKind, readonly ImageLayout[]> = {
  character: [threeView,
    { key: 'seven_view', label: '七视图', ratio: '16:9', description: '上排 4 个全身角度，下排 3 个头肩特写。' },
    { key: 'headshot', label: '头像', ratio: '3:4', description: '正面头肩特写，适合只露脸的角色。' }],
  look: [threeView],
  costume: [{ key: 'flat_lay', label: '平铺图', ratio: '4:3', description: '俯拍平铺：正面、背面、鞋和配饰。' }],
  scene: [
    { key: 'wide', label: '单张全景', ratio: '16:9', description: '平视大全景，完整展示空间布局。' },
    { key: 'four_view', label: '四视角', ratio: '16:9', description: '2×2 四个视角：正面、左前、右前、反打。' }],
  prop: [{ key: 'product', label: '产品图', ratio: '4:3', description: '主图加 2–3 个小角度图。' }],
}
export type BatchLayouts = Partial<Record<LayoutKind, string>>
export const defaultLayoutKey = (kind: LayoutKind) => IMAGE_LAYOUTS[kind][0].key
export const layoutOption = (kind: LayoutKind, key?: string) => IMAGE_LAYOUTS[kind].find(o => o.key === key)
export function layoutKindOf(asset: Asset, world: World): LayoutKind | null {
  if (asset.category === 'character' && asset.references?.some(ref =>
    ref.kind === 'asset' && world.assets.some(a => a.id === ref.assetId && a.category === 'costume'))) return 'look'
  const cat = asset.category
  return cat === 'character' || cat === 'costume' || cat === 'scene' || cat === 'prop' ? cat : null
}
/** 非法的历史 key 忽略，逐级回退到有效版式。 */
export function effectiveLayout(kind: LayoutKind, rowKey?: string, batchKey?: string): ImageLayout {
  return layoutOption(kind, rowKey) ?? layoutOption(kind, batchKey) ?? IMAGE_LAYOUTS[kind][0]
}
export function defaultBatchLayouts(): BatchLayouts {
  return Object.fromEntries(Object.keys(IMAGE_LAYOUTS).map(k => [k, defaultLayoutKey(k as LayoutKind)]))
}
