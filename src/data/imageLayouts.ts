import type { Asset, World } from './types'

export type LayoutKind = 'character' | 'look' | 'costume' | 'scene' | 'prop'
export interface ImageLayout { key: string; label: string; ratio: string | null; description: string }
/** 仅自定义版式允许选择比例；预置版式固定使用目录中的比例。 */
export const IMAGE_RATIOS = ['1:1', '16:9', '9:16', '4:3', '3:4', '3:2', '2:3', '21:9'] as const
export const IMAGE_LAYOUTS: Record<LayoutKind, readonly ImageLayout[]> = {
  character: [
    { key: 'three_view', label: '脸+三视图', ratio: '16:9', description: '左侧正脸特写，右侧正面、侧面、背面全身。定妆首选。' },
    { key: 'full_three_view', label: '全身三视图', ratio: '16:9', description: '正面、侧面、背面全身并排，看身材比例。' },
    { key: 'seven_view', label: '七视图', ratio: '16:9', description: '上排 4 个全身角度，下排 3 个头肩特写。' },
    { key: 'full_body', label: '全身单人', ratio: '9:16', description: '一张正面全身站姿，竖构图。' },
    { key: 'half_body', label: '半身像', ratio: '3:4', description: '腰部以上正面，看脸和上身比例。' },
    { key: 'headshot', label: '头像', ratio: '1:1', description: '正面头肩特写，适合只露脸的角色。' },
    { key: 'expressions', label: '表情九宫格', ratio: '1:1', description: '同一张脸的 9 种表情，情绪戏参考。' },
    { key: 'custom', label: '自定义', ratio: null, description: '不追加版式，完全按你的提示词出图。' },
  ],
  look: [
    { key: 'three_view', label: '脸+三视图', ratio: '16:9', description: '左侧正脸特写，右侧正面、侧面、背面全身。' },
    { key: 'full_three_view', label: '全身三视图', ratio: '16:9', description: '正面、侧面、背面全身并排，突出整套服装。' },
    { key: 'full_body', label: '全身单人', ratio: '9:16', description: '一张正面全身定妆照。' },
    { key: 'half_body', label: '半身像', ratio: '3:4', description: '腰部以上，看上装和妆发。' },
    { key: 'poses', label: '动作三连', ratio: '16:9', description: '站、走、坐三个姿势，看服装动起来的样子。' },
    { key: 'custom', label: '自定义', ratio: null, description: '不追加版式，完全按你的提示词出图。' },
  ],
  costume: [
    { key: 'flat_lay', label: '平铺图', ratio: '4:3', description: '俯拍平铺：正面、背面、鞋和配饰。' },
    { key: 'mannequin', label: '隐形人台', ratio: '16:9', description: '正面、侧面、背面立体展示，不出现人体。' },
    { key: 'hanger', label: '衣架悬挂', ratio: '3:4', description: '挂拍整套，看垂坠和长度。' },
    { key: 'model_wear', label: '模特上身', ratio: '16:9', description: '正面、背面上身效果，头部出画，避免和角色撞脸。' },
    { key: 'detail_grid', label: '细节特写', ratio: '1:1', description: '2×2 面料、纽扣、刺绣、配饰特写。' },
    { key: 'custom', label: '自定义', ratio: null, description: '不追加版式，完全按你的提示词出图。' },
  ],
  scene: [
    { key: 'wide', label: '单张全景', ratio: '16:9', description: '平视大全景，完整展示空间布局。' },
    { key: 'four_view', label: '四视角', ratio: '16:9', description: '2×2 四个视角：正面、左前、右前、反打。' },
    { key: 'ultrawide', label: '宽银幕全景', ratio: '21:9', description: '电影宽画幅大全景，横向空间更完整。' },
    { key: 'top_plan', label: '俯视平面图', ratio: '1:1', description: '正上方俯视的空间布局，便于安排走位。' },
    { key: 'custom', label: '自定义', ratio: null, description: '不追加版式，完全按你的提示词出图。' },
  ],
  prop: [
    { key: 'product', label: '产品图', ratio: '4:3', description: '主图加 2–3 个小角度图。' },
    { key: 'prop_three_view', label: '道具三视图', ratio: '16:9', description: '正面、侧面、顶面三个角度。' },
    { key: 'hand_held', label: '手持比例', ratio: '3:4', description: '手握或手托，看出真实大小（不出现人脸）。' },
    { key: 'custom', label: '自定义', ratio: null, description: '不追加版式，完全按你的提示词出图。' },
  ],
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

/** 忽略非法历史比例，也用于弹窗初始化。 */
export function validImageRatio(value?: string): string | undefined {
  return IMAGE_RATIOS.find(ratio => ratio === value)
}
/** 预置版式固定比例；自定义按单行 → 底栏 → 该类默认比例。 */
export function effectiveRatio(kind: LayoutKind, layout: ImageLayout, rowRatio?: string, batchRatio?: string): string {
  if (layout.key !== 'custom') return layout.ratio ?? IMAGE_LAYOUTS[kind][0].ratio!
  return validImageRatio(rowRatio) ?? validImageRatio(batchRatio) ?? IMAGE_LAYOUTS[kind][0].ratio!
}
export function isLayoutOverridden(kind: LayoutKind, rowKey?: string, batchKey?: string, rowRatio?: string): boolean {
  const layout = effectiveLayout(kind, rowKey, batchKey)
  return layout.key !== effectiveLayout(kind, undefined, batchKey).key
    || (layout.key === 'custom' && validImageRatio(rowRatio) !== undefined)
}
