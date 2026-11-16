import type { Asset, World } from './types'

export type LayoutKind = 'character' | 'look' | 'costume' | 'scene' | 'prop'
export interface ImageLayout { key: string; label: string; ratio: string | null; description: string; text: string }
/** 仅自定义版式允许选择比例；预置版式固定使用目录中的比例。 */
export const IMAGE_RATIOS = ['1:1', '16:9', '9:16', '4:3', '3:4', '3:2', '2:3', '21:9'] as const
export const IMAGE_LAYOUTS: Record<LayoutKind, readonly ImageLayout[]> = {
  character: [
    { key: 'three_view', label: '脸+三视图', ratio: '16:9', description: '左侧正脸特写，右侧正面、侧面、背面全身。定妆首选。', text: "人物设定图排版：单张横向画面，浅灰色（#F0F0F0）不透明纯色摄影棚背景，人物脚下有自然柔和的接地阴影。左侧约1/3区域为一张超大高清正面面部特写，头顶到下巴完整入画并略留余白，清楚呈现五官、皮肤纹理、眼神和发丝；右侧约2/3区域整齐排布同一人物的三张全身站姿视图，依次为正面、侧面、背面，从头顶到脚底完整入画、无遮挡、无裁剪，三张比例和身高一致，双脚落在同一水平线。面部特写与全身图严格统一五官、发型、肤色和体型。空手自然站立，表情放松。中性摄影棚布光，5500K中性色温，主光在相机右侧45度大柔光箱，辅光在相机左侧30度、约为主光一半，背后轻微轮廓光，各视图光线一致。不出现道具、其他人物、环境元素、文字、水印和标签。" },
    { key: 'full_three_view', label: '全身三视图', ratio: '16:9', description: '正面、侧面、背面全身并排，看身材比例。', text: "人物设定图排版：单张横向画面，浅灰色（#F0F0F0）不透明纯色摄影棚背景，人物脚下有自然柔和的接地阴影。同一人物的三张全身站姿视图居中整齐并排，依次为正面、侧面、背面，从头顶到脚底完整入画、无遮挡、无裁剪，三张比例和身高一致，双脚落在同一水平线，视图之间间距均匀。空手自然站立，双臂自然下垂，表情放松。5500K中性色温摄影棚布光，主光在相机右侧45度大柔光箱，辅光在相机左侧30度、约为主光一半，背后轻微轮廓光，各视图光线一致。不出现道具、其他人物、环境元素、文字、水印和标签。" },
    { key: 'seven_view', label: '七视图', ratio: '16:9', description: '上排 4 个全身角度，下排 3 个头肩特写。', text: "人物设定图排版：单张横向画面，浅灰色（#F0F0F0）不透明纯色摄影棚背景，人物脚下有自然柔和的接地阴影，分上下两排。上排4张全身视图并排：正面、左侧45度、右侧45度、背面，放松A字站姿，从头顶到脚底完整入画，比例和身高一致；下排3张头肩特写居中并排：正面、左侧面、右侧面，清楚呈现五官细节。上下排必须是同一个人。5500K中性色温摄影棚布光，主光在相机右侧45度，辅光在左侧30度，背后轻微轮廓光，所有视图光线一致。不出现道具、其他人物、文字、水印和标签。" },
    { key: 'full_body', label: '全身单人', ratio: '9:16', description: '一张正面全身站姿，竖构图。', text: "人物全身照排版：单张竖向画面，浅灰色（#F0F0F0）不透明纯色摄影棚背景，人物脚下有自然柔和的接地阴影。一张正面全身站姿照，平视机位，人物居中，从头顶到脚底完整入画并上下略留余白，自然站立，双臂自然下垂，表情放松。5500K中性色温摄影棚布光，主光在相机右侧45度大柔光箱，辅光在相机左侧30度、约为主光一半，背后轻微轮廓光。不出现道具、其他人物、环境元素、文字、水印和标签。" },
    { key: 'half_body', label: '半身像', ratio: '3:4', description: '腰部以上正面，看脸和上身比例。', text: "人物半身像排版：单张竖向画面，浅灰色（#F0F0F0）不透明纯色摄影棚背景。一张正面平视的半身像，人物居中，从头顶到腰部完整入画，头顶略留余白，清楚呈现五官、发型、肩颈线条和上身比例，双臂自然下垂，表情放松。5500K中性色温摄影棚布光，主光在相机右侧45度大柔光箱，辅光在相机左侧30度、约为主光一半，背后轻微轮廓光。不出现道具、其他人物、文字、水印和标签。" },
    { key: 'headshot', label: '头像', ratio: '1:1', description: '正面头肩特写，适合只露脸的角色。', text: "人物头像排版：单张方形画面，浅灰色（#F0F0F0）不透明纯色摄影棚背景，正面平视的头肩特写，人物居中，头顶到锁骨完整入画并略留余白，清楚呈现五官、皮肤纹理、眼神和发丝。5500K中性色温柔光，主光在相机右侧45度，左侧补光，轻微轮廓光。不出现文字、水印和标签。" },
    { key: 'expressions', label: '表情九宫格', ratio: '1:1', description: '同一张脸的 9 种表情，情绪戏参考。', text: "人物表情表排版：单张方形画面，浅灰色（#F0F0F0）不透明纯色摄影棚背景，以3行3列的干净网格九等分排版，每格都是同一人物的正面头肩特写，依次表现平静、微笑、开怀大笑、生气、悲伤流泪、惊讶、害怕、疑惑、害羞。九格中人物的脸型、五官、发型和肤色完全一致，只有表情变化，表情自然可信、不夸张变形，九格机位和构图一致。5500K中性色温柔光，九格光线一致。不出现文字、数字、水印和标签。" },
    { key: 'custom', label: '自定义', ratio: null, description: '不追加版式，完全按你的提示词出图。', text: "" },
  ],
  look: [
    { key: 'three_view', label: '脸+三视图', ratio: '16:9', description: '左侧正脸特写，右侧正面、侧面、背面全身。', text: "人物造型设定图排版：单张横向画面，浅灰色（#F0F0F0）不透明纯色摄影棚背景，人物脚下有自然柔和的接地阴影。左侧约1/3区域为一张超大高清正面面部特写；右侧约2/3区域为同一人物的三张全身站姿视图，依次为正面、侧面、背面，从头顶到脚底完整入画、无遮挡、无裁剪，完整展示上装、下装、鞋和全部配饰，服装的贴合、褶皱和垂坠自然真实。有参考图时，人物的脸、身材、发型与角色参考图完全一致，服装与服装参考图完全一致，文字与图片冲突时以图片为准。空手自然站立，5500K中性色温摄影棚布光，各视图光线一致。不出现道具、其他人物、环境元素、文字、水印和标签。" },
    { key: 'full_three_view', label: '全身三视图', ratio: '16:9', description: '正面、侧面、背面全身并排，突出整套服装。', text: "人物造型设定图排版：单张横向画面，浅灰色（#F0F0F0）不透明纯色摄影棚背景，人物脚下有自然柔和的接地阴影。同一人物穿着同一套服装的三张全身站姿视图居中并排，依次为正面、侧面、背面，从头顶到脚底完整入画、无遮挡、无裁剪，完整展示上装、下装、鞋和全部配饰，服装的版型、贴合、褶皱和垂坠自然真实，三张比例和身高一致。有参考图时，人物的脸、身材、发型与角色参考图完全一致，服装与服装参考图完全一致，文字与图片冲突时以图片为准。空手自然站立，5500K中性色温摄影棚布光，主光在相机右侧45度大柔光箱，辅光在相机左侧30度、约为主光一半，背后轻微轮廓光，各视图光线一致。不出现道具、其他人物、环境元素、文字、水印和标签。" },
    { key: 'full_body', label: '全身单人', ratio: '9:16', description: '一张正面全身定妆照。', text: "人物定妆照排版：单张竖向画面，浅灰色（#F0F0F0）不透明纯色摄影棚背景，人物脚下有自然柔和的接地阴影。一张同一人物穿着这套服装的正面全身定妆照，平视机位，人物居中，从头顶到脚底完整入画并上下略留余白，自然站立，完整展示发型、妆容、上装、下装、鞋和全部配饰。有参考图时，人物的脸、身材、发型与角色参考图完全一致，服装与服装参考图完全一致，文字与图片冲突时以图片为准。5500K中性色温摄影棚布光，主光在相机右侧45度大柔光箱，辅光在相机左侧30度、约为主光一半，背后轻微轮廓光。不出现道具、其他人物、环境元素、文字、水印和标签。" },
    { key: 'half_body', label: '半身像', ratio: '3:4', description: '腰部以上，看上装和妆发。', text: "人物造型半身像排版：单张竖向画面，浅灰色（#F0F0F0）不透明纯色摄影棚背景。一张同一人物穿着这套服装的正面平视半身像，人物居中，从头顶到腰部完整入画，清楚呈现五官、发型、妆容、领口、上装款式、面料质感和上身配饰，表情放松。有参考图时，人物的脸、身材、发型与角色参考图完全一致，服装与服装参考图完全一致，文字与图片冲突时以图片为准。5500K中性色温摄影棚布光，主光在相机右侧45度大柔光箱，辅光在相机左侧30度、约为主光一半，背后轻微轮廓光。不出现道具、其他人物、文字、水印和标签。" },
    { key: 'poses', label: '动作三连', ratio: '16:9', description: '站、走、坐三个姿势，看服装动起来的样子。', text: "人物造型动态排版：单张横向画面，浅灰色（#F0F0F0）不透明纯色摄影棚背景，人物脚下有自然柔和的接地阴影。同一人物穿着同一套服装的三个全身动作并排：左为正面自然站立，中为侧身迈步行走，右为坐在一张简洁的白色方凳上；每个动作都从头顶到脚底完整入画，三个动作中人物的脸、身材、发型和服装完全一致，服装随动作自然产生褶皱、拉伸和垂坠。有参考图时，人物的脸、身材、发型与角色参考图完全一致，服装与服装参考图完全一致，文字与图片冲突时以图片为准。5500K中性色温摄影棚布光，主光在相机右侧45度大柔光箱，辅光在相机左侧30度、约为主光一半，背后轻微轮廓光，三个动作光线一致。除方凳外不出现其他道具、人物、环境元素、文字、水印和标签。" },
    { key: 'custom', label: '自定义', ratio: null, description: '不追加版式，完全按你的提示词出图。', text: "" },
  ],
  costume: [
    { key: 'flat_lay', label: '平铺图', ratio: '4:3', description: '俯拍平铺：正面、背面、鞋和配饰。', text: "服装平铺排版：浅灰色（#F0F0F0）不透明无缝背景上的俯拍平铺，相机在正上方垂直拍摄。画面中央是整套服装正面完全展开，上装在上、下装在下；左侧是同一套服装的背面；右侧整齐摆放鞋和全部配饰；面料有刺绣、纹理、纽扣、金属件等细节时，右下角加一个面料细节小图。两盏顶部柔光箱均匀照明，阴影很浅，服装平整无褶皱。不出现人体、人台、衣架、文字和水印。" },
    { key: 'mannequin', label: '隐形人台', ratio: '16:9', description: '正面、侧面、背面立体展示，不出现人体。', text: "服装立体展示排版：单张横向画面，浅灰色（#F0F0F0）不透明无缝背景。整套服装以隐形人台效果立体展示：服装保持穿着时的立体形态，但看不到人台和人体，正面、侧面、背面三个视图居中并排，完整展示上装、下装的版型、廓形、领口、袖型和长度，鞋摆在对应视图下方，配饰放在对应的穿戴位置；面料的厚薄、褶皱和垂坠真实。两盏柔光箱均匀照明，阴影柔和，三个视图光线一致。不出现人体、人脸、人台支架、衣架、文字和水印。" },
    { key: 'hanger', label: '衣架悬挂', ratio: '3:4', description: '挂拍整套，看垂坠和长度。', text: "服装挂拍排版：单张竖向画面，浅灰色（#F0F0F0）不透明纯色背景。整套服装挂在一个简洁的木质衣架上正面展示，上装在上，下装叠挂或夹挂在下方，自然下垂，完整呈现长度、垂坠和面料质感；鞋整齐摆在画面底部，小配饰挂在衣架钩上或摆在鞋旁。柔和的正面布光，阴影很浅，颜色准确。不出现人体、人台、文字和水印。" },
    { key: 'model_wear', label: '模特上身', ratio: '16:9', description: '正面、背面上身效果，头部出画，避免和角色撞脸。', text: "服装上身效果排版：单张横向画面，浅灰色（#F0F0F0）不透明纯色摄影棚背景，人物脚下有自然柔和的接地阴影。一位身材标准的模特穿着整套服装，正面和背面两个全身站姿并排，模特的头部在画面上沿之外，只从下巴以下入画，完整展示服装上身后的版型、长度、贴合度、鞋和全部配饰，两个视图比例一致、双脚落在同一水平线。5500K中性色温摄影棚布光，主光在相机右侧45度大柔光箱，辅光在相机左侧30度、约为主光一半，背后轻微轮廓光，两个视图光线一致。不出现人脸、其他人物、道具、环境元素、文字和水印。" },
    { key: 'detail_grid', label: '细节特写', ratio: '1:1', description: '2×2 面料、纽扣、刺绣、配饰特写。', text: "服装细节排版：单张方形画面，以2行2列的干净网格四等分排版，每格是这套服装的一个微距特写，依次为主面料的织纹和质感、纽扣或拉链等闭合件、领口或袖口的车缝工艺、刺绣、印花或配饰等最有辨识度的细节；服装没有对应细节时，用另一处有代表性的局部代替。浅灰色（#F0F0F0）不透明背景，柔和均匀布光，对焦清晰，颜色准确，四格光线一致。不出现人体、文字、水印和标签。" },
    { key: 'custom', label: '自定义', ratio: null, description: '不追加版式，完全按你的提示词出图。', text: "" },
  ],
  scene: [
    { key: 'wide', label: '单张全景', ratio: '16:9', description: '平视大全景，完整展示空间布局。', text: "场景参考图排版：16:9横向单张画面，平视大全景，完整展示空间布局，前中后景层次清楚，景深较深，构图不倾斜、无广角畸变。这是空场景参考图，画面中不出现任何人物、人影、背影、手脚、镜中人或窗外人影。不出现文字和水印。" },
    { key: 'four_view', label: '四视角', ratio: '16:9', description: '2×2 四个视角：正面、左前、右前、反打。', text: "场景参考图排版：横向构图，以2行2列的干净网格四等分排版，每格都是独立的16:9横向大全景，展示同一场景的四个视角：1为正面中心线视图，镜头正对场景中心轴，构图居中对称；2为摄像机移到左前方45度；3为摄像机移到右前方45度；4为从场景最深处朝1的方向反向拍摄。四个视角必须是同一地点、同一时间、同一天气、同一光源和同一空间结构，景深较深，无透视畸变、鱼眼和极端俯仰。这是空场景参考图，不出现任何人物、人影、倒影或剧情事件。不出现文字、水印、边框和标签。" },
    { key: 'ultrawide', label: '宽银幕全景', ratio: '21:9', description: '电影宽画幅大全景，横向空间更完整。', text: "场景参考图排版：21:9超宽横向单张画面，平视的电影宽画幅大全景，横向完整展示空间的左右延展和整体布局，前中后景层次清楚，景深较深，地平线水平，构图不倾斜、无鱼眼和广角畸变。这是空场景参考图，画面中不出现任何人物、人影、背影、手脚、镜中人或窗外人影。不出现文字、水印和上下黑边。" },
    { key: 'top_plan', label: '俯视平面图', ratio: '1:1', description: '正上方俯视的空间布局，便于安排走位。', text: "场景俯视参考图排版：单张方形画面，相机在场景正上方垂直向下拍摄，像去掉屋顶后看到的真实空间，完整呈现墙体、门窗位置、主要家具和陈设的摆放关系与尺寸比例，地面材质清楚，光线均匀柔和、没有强烈投影，画面方正不倾斜。这是空场景参考图，不出现任何人物和人影。不出现文字、尺寸标注、指北针、水印和标签。" },
    { key: 'custom', label: '自定义', ratio: null, description: '不追加版式，完全按你的提示词出图。', text: "" },
  ],
  prop: [
    { key: 'product', label: '产品图', ratio: '4:3', description: '主图加 2–3 个小角度图。', text: "道具参考图排版：浅灰色（#F0F0F0）不透明干净台面与背景，一张主图展示道具最有辨识度的角度和完整外形，底部有自然投影；道具多面都有重要细节时，旁边加2到3个较小的其他角度图。产品摄影布光，主光45度表现形体和表面质感，辅光柔化阴影，轻微轮廓光，对焦清晰。不添加说明文字和水印。" },
    { key: 'prop_three_view', label: '道具三视图', ratio: '16:9', description: '正面、侧面、顶面三个角度。', text: "道具三视图排版：单张横向画面，浅灰色（#F0F0F0）不透明干净台面与背景，同一道具的三个视图在同一水平线上并排：正面、侧面、正上方俯视，三个视图的比例和尺寸严格一致，外形完整无裁剪，底部有自然投影。产品摄影布光，主光45度表现形体和表面质感，辅光柔化阴影，三个视图光线一致，对焦清晰。不出现手、人物、文字、尺寸标注和水印。" },
    { key: 'hand_held', label: '手持比例', ratio: '3:4', description: '手握或手托，看出真实大小（不出现人脸）。', text: "道具手持比例排版：单张竖向画面，浅灰色（#F0F0F0）不透明纯色背景。一只成年人的手按这件道具最常见的使用方式自然握持或托住它，清楚呈现道具相对手掌的真实大小和握持方式，道具主体朝向镜头、细节清晰。画面只出现手和小臂，手的肤色自然、不戴首饰，不出现人脸、身体其他部位和其他人物。柔和的产品摄影布光，对焦在道具上。不出现文字、水印和标签。" },
    { key: 'custom', label: '自定义', ratio: null, description: '不追加版式，完全按你的提示词出图。', text: "" },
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

/** 版式文字只用于预览和组装生成请求，不写入资产提示词。 */
export const layoutTextId = (kind: LayoutKind, key: string) => `${kind}:${key}`
export function layoutText(kind: LayoutKind, key: string, editedText?: string): string {
  const option = layoutOption(kind, key)
  if (!option || key === 'custom') return ''
  return editedText ?? option.text
}
export function composePrompt(prompt: string, kind: LayoutKind, key: string, editedText?: string): string {
  const text = layoutText(kind, key, editedText)
  return text.trim() ? prompt.trimEnd() + '\n\n' + text : prompt
}
