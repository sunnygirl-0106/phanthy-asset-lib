/**
 * 【组件】ProjectAssetLibrary —— 项目资产库（画布模式 / 工作流模式共用）
 *
 * 外显对齐团队资产库（复用 AssetCard 满幅大图 + 批量/排序/搜索工具条），
 * 但按截图把类目 Tab 横排在顶部（不再走团队库的左侧类目边栏），
 * 因为项目工作台左栏已经被项目导航占用，类目只能上置。
 *
 * 数据仍走「单一数据源 + 派生视图」：只对同一份 world 里 scope=project & scopeId=pid
 * 那批资产做过滤/排序，不复制数据；切类目/搜索/排序/批量都是页面局部状态。
 * 点卡片开 AssetDetail（存入团队库等操作都在详情里，本次不改）。
 */

import { useEffect, useMemo, useRef, useState } from 'react'
import type { Category, Asset } from '../data/types'
import { useStore, useCurrentUser } from '../store/useStore'
import { refsReady, coverOf } from '../services/assetService'
import { AssetCard } from './AssetCard'
import { AssetDetail } from './AssetDetail'
import { VideoLightbox } from './VideoLightbox'
import { AudioList, audioSrcOf, audioDurationOf } from './AudioList'
import { AssetSaveModal, type SaveIntent } from './AssetSaveModal'
import { BatchGenerateModal } from './BatchGenerateModal'
import { ConfirmDialog } from './ConfirmDialog'
import { Pager, PAGE_SIZE } from './Pager'
import { SortMenu, compareBySort, type SortKey } from './SortMenu'
import { assetUrl } from '../utils/assets'
import styles from './ProjectAssetLibrary.module.css'

/** 生产类目（跨类目"全部没图"的口径）。音频 /「其他」不参与生成。 */
const PRODUCTION_CATS: Category[] = ['character', 'costume', 'scene', 'prop']

/** 顶部类目 Tab：顺序对齐团队库与截图。末尾「其他」是另一层东西，单独隔出（见 tabOther）。 */
const CATEGORIES: { key: Category; label: string; icon: string }[] = [
  { key: 'character', label: '角色', icon: assetUrl('assets/icons/cat-character.svg') },
  { key: 'costume', label: '服装', icon: assetUrl('assets/icons/cat-costume.svg') },
  { key: 'scene', label: '场景', icon: assetUrl('assets/icons/cat-scene.svg') },
  { key: 'prop', label: '道具', icon: assetUrl('assets/icons/cat-prop.svg') },
  // TODO: 替换音频 icon（产品后续提供正式链接，先用占位音符图标）
  { key: 'audio', label: '音频', icon: assetUrl('assets/icons/cat-audio.svg') },
  // TODO: 替换「其他」icon（先用占位九宫格图标）；「其他」= 创作留存物，仅项目库有，不存入。
  { key: 'other', label: '其他', icon: assetUrl('assets/icons/grid.svg') },
]

/** 支持手动新增的四个生产类目（0808 · 规则 27）。「音频」无文生图、「其他」是画布留存物，都不给入口。 */
const CREATABLE: Category[] = ['character', 'costume', 'scene', 'prop']
const CAT_LABEL: Record<Category, string> = {
  character: '角色', costume: '服装', scene: '场景', prop: '道具', audio: '音频', other: '其他',
}
/** 新增资产弹窗主文案（0810 · §5.2.2）。 */
const CREATE_DESC: Partial<Record<Category, string>> = {
  character: '新增一个角色。形象、提示词与声音可在详情页中逐步完善。',
  costume: '新增一件服装。款式描述与参考图可在详情页中逐步完善。',
  scene: '新增一个场景。环境描述与参考图可在详情页中逐步完善。',
  prop: '新增一件道具。外观描述与参考图可在详情页中逐步完善。',
}
/** 新增资产弹窗输入框 placeholder（0810 · §5.2.2）。 */
const CREATE_PLACEHOLDER: Partial<Record<Category, string>> = {
  character: '输入角色名称，如：便利店老板',
  costume: '输入服装名称，如：黑色风衣',
  scene: '输入场景名称，如：便利店门口',
  prop: '输入道具名称，如：折叠伞',
}

/** 批量生成图标（闪光 / 魔法棒——「一键出图」语义）。 */
function BatchGenIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6L12 3Z" />
      <path d="M18.5 14.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7.7-1.8Z" />
    </svg>
  )
}

/** 批量删除图标（垃圾桶）。 */
function BatchTrashIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M3 6h18" />
      <path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      <path d="M10 11v6M14 11v6" />
    </svg>
  )
}

export function ProjectAssetLibrary({ projectId }: { projectId: string }) {
  const world = useStore((s) => s.world)
  const renameAsset = useStore((s) => s.renameAsset)
  const runDeleteAsset = useStore((s) => s.runDeleteAsset)
  const createShellAsset = useStore((s) => s.createShellAsset)
  const runSendImage = useStore((s) => s.runSendImage)
  const user = useCurrentUser()
  // 演示脚手架（0805）：左下角「演示」控件用，只服务于讲解、交付时移除。
  const demoStep = useStore((s) => s.demoStep)
  const runDemoAnalyze = useStore((s) => s.runDemoAnalyze)
  const runDemoGenerate = useStore((s) => s.runDemoGenerate)
  const runDemoLooks = useStore((s) => s.runDemoLooks)
  const runDemoReset = useStore((s) => s.runDemoReset)

  const [category, setCategory] = useState<Category>('character')
  const [query, setQuery] = useState('')
  // 排序（PRD #2）：固定四项枚举，默认时间倒序。
  const [sortKey, setSortKey] = useState<SortKey>('timeDesc')
  // 分页（PRD #2）：每页 24 项。分页存在的意义之一，是让「全选 = 当前页」有明确作用域。
  const [page, setPage] = useState(1)
  const [selecting, setSelecting] = useState(false) // 选择态（悬停勾选框 + 顶部选择条）
  const [batchMenu, setBatchMenu] = useState(false) // 「批量操作」下拉：批量生成 / 批量删除
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [confirmDelete, setConfirmDelete] = useState(false) // 批量删除二次确认弹窗
  const [confirmSingle, setConfirmSingle] = useState<Asset | null>(null) // 单份删除二次确认弹窗
  const [depositAudio, setDepositAudio] = useState<Asset | null>(null) // 音频行「存入团队库」弹窗
  const [detailAssetId, setDetailAssetId] = useState<string | null>(null)
  // 「其他」视频：在库里点卡片即全屏播放（不进详情，直接预览）。
  const [videoPreview, setVideoPreview] = useState<{ asset: Asset; src?: string; poster?: string; name: string } | null>(null)
  const [demoOpen, setDemoOpen] = useState(false) // 演示控件收起/展开
  const [toast, setToast] = useState<string | null>(null)
  // 生成前确认弹窗（0812 · §6）：三个入口统一走它，各自喂不同的候选 id 列表。
  const [batchModal, setBatchModal] = useState<{ title: string; ids: string[]; cat: Category | null } | null>(null)
  // 新增资产弹窗（0808）：只填名称，建完直接开详情页。
  const [creating, setCreating] = useState(false)
  const [newName, setNewName] = useState('')
  const [createErr, setCreateErr] = useState<string | null>(null)

  /**
   * 点开一份资产：统一进详情弹窗（0814 · PRD #23/#24）。
   * 「其他」里的视频不再单开大屏播放器——它和图片、文本走同一条路径，
   * 都是"点开 → 详情里看 / 用"，行为一致，用户不用记两套规矩。
   */
  const openAsset = (a: Asset) => {
    // 「其他」视频：库里点开即直接播放（不走详情弹窗）。
    if (a.category === 'other' && a.fields.media === 'video') {
      setVideoPreview({ asset: a, src: (a.fields.videoUrl as string | undefined) || undefined, poster: coverOf(a), name: a.name })
      return
    }
    setDetailAssetId(a.id)
  }

  // 本项目资产池（与画布共享同一批数据）。
  const projectAssets = useMemo(
    () => world.assets.filter((a) => a.scope === 'project' && a.scopeId === projectId),
    [world, projectId],
  )

  // 每个类目的真实数量（Tab 角标）。
  const counts = useMemo(() => {
    const m: Record<Category, number> = { character: 0, costume: 0, scene: 0, prop: 0, audio: 0, other: 0 }
    for (const a of projectAssets) m[a.category]++
    return m
  }, [projectAssets])

  // 批量生成的候选池：本项目全部生产类资产，不按 status 过滤——已生成的也要进弹窗，
  // 由弹窗分区展示、默认不勾（列出来 ≠ 默认勾上）。
  const allProducible = useMemo(
    () => projectAssets.filter((a) => PRODUCTION_CATS.includes(a.category)),
    [projectAssets],
  )

  // 「参考图就位」判据（状态 #2）：status==='empty' 且挂了参考槽 且 refsReady——可以生成。
  // 判据是通用的：用户手动新建、自己从素材库挂了参考图的资产同样会被捞出来，这是对的（它陈述的是事实）。
  const readyToGen = useMemo(
    () =>
      projectAssets.filter(
        (a) => a.status === 'empty' && (a.references?.length ?? 0) > 0 && refsReady(world, a),
      ),
    [projectAssets, world],
  )

  // 参考图从「未就位」变到「就位」的那一刻，弹一条会自动淡出的 toast 告知（不再常驻引导条）。
  // 用 mounted 守卫跳过首帧：只在真正发生 0→N 的更新时报，避免重进页面（已就位）时误弹。
  const mountedRef = useRef(false)
  const prevReadyRef = useRef(0)
  useEffect(() => {
    const n = readyToGen.length
    if (mountedRef.current && prevReadyRef.current === 0 && n > 0) {
      showToast(`参考图准备完成，共 ${n} 份资产待生成`)
    }
    mountedRef.current = true
    prevReadyRef.current = n
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [readyToGen.length])

  // 类目 → 搜索 → 排序，派生出当前类目要摆的全部资产（分页在这之后做）。
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return projectAssets
      .filter((a) => a.category === category)
      .filter((a) => (q ? a.name.toLowerCase().includes(q) : true))
      .sort((a, b) => {
        // 列表恒定把已出图的资产排在待生成之前（这条不随排序项变），
        // 所选排序（时间倒序/正序、名称 A→Z/Z→A）在组内生效——PRD #2。
        const ae = a.status === 'done' ? 0 : 1
        const be = b.status === 'done' ? 0 : 1
        if (ae !== be) return ae - be
        return compareBySort(a, b, sortKey)
      })
  }, [projectAssets, category, query, sortKey])

  // 分页派生：切类目 / 改搜索 / 换排序都回到第 1 页；删到当前页空了也要往回收一页。
  const pageCount = Math.max(1, Math.ceil(visible.length / PAGE_SIZE))
  const safePage = Math.min(page, pageCount)
  const paged = useMemo(
    () => visible.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [visible, safePage],
  )
  useEffect(() => { setPage(1) }, [category, query, sortKey])
  useEffect(() => { if (page !== safePage) setPage(safePage) }, [page, safePage])

  /** 勾选一张卡：进入选择态并翻转该卡的选中。 */
  function toggleSelect(id: string) {
    setSelecting(true)
    setSelected((prev) => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  // 「全选」的作用域是【当前页】（PRD #2），不是当前类目、更不是全部——
  // 页码是用户看得见的边界，用它当作用域，勾了多少心里有数。
  const pageIds = useMemo(() => paged.map((a) => a.id), [paged])
  const allPageSelected = pageIds.length > 0 && pageIds.every((id) => selected.has(id))

  /** 全选 / 取消全选：只翻转当前页这批卡；其他页与其他类目已勾的保持不动。 */
  function toggleSelectAll() {
    setSelecting(true)
    setSelected((prev) => {
      const next = new Set(prev)
      if (pageIds.every((id) => next.has(id))) pageIds.forEach((id) => next.delete(id))
      else pageIds.forEach((id) => next.add(id))
      return next
    })
  }

  function exitSelect() {
    setSelecting(false)
    setSelected(new Set())
  }

  function showToast(message: string) {
    setToast(message)
    window.setTimeout(() => setToast((t) => (t === message ? null : t)), 2600)
  }

  /** 批量删除（二次确认后执行）：逐份整删，汇总成一条 toast。 */
  function runBatchDelete() {
    if (selected.size === 0) return
    let done = 0
    for (const id of selected) {
      if (runDeleteAsset(id).ok) done++
    }
    setConfirmDelete(false)
    showToast(done > 0 ? `已删除 ${done} 项` : '没有可删除的资产')
    exitSelect()
  }

  /** 单份删除（PRD #2）：卡片 hover 出垃圾桶 → 二次确认 → 整份删除。 */
  function runSingleDelete() {
    const target = confirmSingle
    if (!target) return
    const r = runDeleteAsset(target.id)
    setConfirmSingle(null)
    // 删掉的那份如果还在选中集合里，一并清掉，免得"已选 N 项"里挂着一个不存在的 id。
    setSelected((prev) => {
      if (!prev.has(target.id)) return prev
      const next = new Set(prev)
      next.delete(target.id)
      return next
    })
    showToast(r.ok ? `已删除「${target.name}」` : r.message)
  }

  /** 批量操作 · 批量生成：喂全量生产类资产 + 当前 Tab 作为初始作用域，弹窗内可一键扩到全部。 */
  function openBatchModal() {
    if (allProducible.length === 0) return
    setBatchModal({
      title: '批量生成',
      ids: allProducible.map((a) => a.id),
      cat: PRODUCTION_CATS.includes(category) ? category : null,
    })
  }

  /** 建完直接打开详情页——用户接着就要写提示词、点生成，别让他再去网格里找一遍。 */
  function submitCreate() {
    const r = createShellAsset(projectId, category, newName)
    if (!r.ok) { setCreateErr(r.message); return }
    setCreating(false)
    setCreateErr(null)
    setDetailAssetId(r.message) // 成功时 message 是新资产 id
  }

  /** 演示控件的三步动作：走 store 的演示脚手架动作，toast 汇报。 */
  function onDemoStep(run: () => { ok: boolean; message: string }) {
    const r = run()
    showToast(r.message)
  }

  // AudioList 库模式（改名 / 删除）——音频类目专用（「其他」不含音频）。
  const audioLibMode = {
    kind: 'library' as const,
    onRename: (a: Asset, name: string) => renameAsset(a.id, name),
    // 删除不再直接执行：和卡片一样先弹二次确认（PRD #2）。
    onDelete: (a: Asset) => setConfirmSingle(a),
    onDeposit: (a: Asset) => setDepositAudio(a),
  }

  /** 音频存入团队库：主账号直接入库，子账号提交申请；重复拦截在 runSendImage 里。 */
  function confirmDeposit(intent: SaveIntent) {
    if (intent.kind === 'flat') {
      const r = runSendImage({ target: intent.target, payload: intent.payload, sourceAssetId: intent.sourceAssetId })
      showToast(r.message)
    }
    setDepositAudio(null)
  }

  /** 音频行的批量选择（PRD #2：批量删除要包含音频与「其他」）。 */
  const audioSelection = {
    selecting,
    isSelected: (a: Asset) => selected.has(a.id),
    onToggle: (a: Asset) => toggleSelect(a.id),
  }

  /** 卡片网格（支持批量勾选）——普通类目 &「其他」的图片/视频/文本子分区共用。 */
  function renderGrid(items: Asset[]) {
    return (
      <div className={`${styles.grid} ${selecting ? styles.gridSelecting : ''}`}>
        {items.map((a) => (
          <div
            key={a.id}
            className={`${styles.cell} ${selected.has(a.id) ? styles.cellSelected : ''}`}
          >
            {/* 卡片主体点击照常开详情——不再模式互斥；选择只走左上角勾选框。 */}
            <AssetCard asset={a} onClick={() => openAsset(a)} />
            {/* 勾选框：hover 浮出、选择态常驻；点它翻转选中并进入选择态（阻止冒泡不触发开详情）。 */}
            <button
              type="button"
              className={`${styles.check} ${selected.has(a.id) ? styles.checkOn : ''}`}
              title={selected.has(a.id) ? '取消选择' : '选择'}
              aria-pressed={selected.has(a.id)}
              onClick={(e) => { e.stopPropagation(); toggleSelect(a.id) }}
            >
              {selected.has(a.id) ? '✓' : ''}
            </button>
            {/* 最外层网格不再给单份删除入口（hover 垃圾桶）：删除一律点进详情里操作，避免误删。 */}
          </div>
        ))}
      </div>
    )
  }

  /** 分区小标题（复用画布资产面板设计）：灰字标签 + 数字角标 + 横线。 */
  function sectionHead(label: string, count: number, spaced = false) {
    return (
      <div className={`${styles.sectionHead} ${spaced ? styles.sectionHeadSpaced : ''}`}>
        <span className={styles.sectionLabel}>{label}</span>
        <span className={styles.sectionCount}>{count}</span>
        <span className={styles.sectionRule} aria-hidden />
      </div>
    )
  }

  // 「其他」按媒介分区（复用画布资产面板的分区设计）：图片 → 视频 → 文本（音频不进「其他」）。
  // 注意分区取的是【当前页】的资产：分页在前、分组在后，
  // 否则"第 1–24 项"这句话和屏幕上实际摆了多少张就对不上了。
  const otherGroups = [
    { key: 'image', label: '图片', items: paged.filter((a) => (a.fields.media ?? 'image') === 'image') },
    { key: 'video', label: '视频', items: paged.filter((a) => a.fields.media === 'video') },
    { key: 'text', label: '文本', items: paged.filter((a) => a.fields.media === 'text') },
  ].filter((g) => g.items.length > 0)

  return (
    <div className={styles.wrap}>
      {/* ── 页头：标题 + 副标题（左） · 工具条（右） ── */}
      <header className={styles.header}>
        <div className={styles.heading}>
          <h1 className={styles.title}>项目资产库</h1>
          <p className={styles.subtitle}>浏览项目内的所有资产</p>
        </div>

        <div className={styles.tools}>
          {CREATABLE.includes(category) && !selecting && (
            <button className={`${styles.btn} ${styles.btnAccent}`} onClick={() => { setNewName(''); setCreateErr(null); setCreating(true) }}>
              ＋ 新增{CAT_LABEL[category]}
            </button>
          )}

          {/* 批量操作（§6）：点开后二选一——批量生成（走弹窗、在里面挑资产）/ 批量删除（进入选择态）。 */}
          {!selecting && (
            <div className={styles.batchWrap}>
              <button
                className={`${styles.btn} ${batchMenu ? styles.btnOn : ''}`}
                onClick={() => setBatchMenu((v) => !v)}
              >
                <img className={styles.btnIcon} src={assetUrl('assets/icons/batch-all.svg')} alt="" aria-hidden />
                批量操作
                <img className={styles.btnCaret} src={assetUrl('assets/icons/chevron-down.svg')} alt="" aria-hidden />
              </button>
              {batchMenu && (
                <>
                  <div className={styles.batchMenuBackdrop} onClick={() => setBatchMenu(false)} />
                  <div className={styles.batchMenu}>
                    <button
                      className={styles.batchMenuItem}
                      disabled={allProducible.length === 0}
                      onClick={() => { setBatchMenu(false); openBatchModal() }}
                    >
                      <span className={styles.batchMenuIcon}><BatchGenIcon /></span>
                      <span>批量生成</span>
                    </button>
                    <button
                      className={styles.batchMenuItem}
                      onClick={() => { setBatchMenu(false); setSelecting(true) }}
                    >
                      <span className={styles.batchMenuIcon}><BatchTrashIcon /></span>
                      <span>批量删除</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          {/* 排序（PRD #2）：时间倒序 / 时间正序 / 名称 A→Z / 名称 Z→A，与团队库同一套。 */}
          <SortMenu
            value={sortKey}
            onChange={setSortKey}
            className={styles.btn}
            icon={assetUrl('assets/icons/sort-two.svg')}
            caret={assetUrl('assets/icons/chevron-down.svg')}
          />

          <div className={styles.search}>
            <img className={styles.btnIcon} src={assetUrl('assets/icons/filter-search.svg')} alt="" aria-hidden />
            <input
              className={styles.searchInput}
              placeholder="搜索"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </div>
      </header>

      {/* ── 选择态顶部条（Option A）：全选 · 已选 N · 删除 · 完成 ── */}
      {selecting && (
        <div className={styles.selectBar}>
          <button
            type="button"
            className={styles.selectAll}
            onClick={toggleSelectAll}
            aria-pressed={allPageSelected}
          >
            <span className={`${styles.selectAllBox} ${allPageSelected ? styles.selectAllBoxOn : ''}`}>
              {allPageSelected ? '✓' : ''}
            </span>
            {allPageSelected ? '取消全选（当前页）' : '全选（当前页）'}
          </button>
          <span className={styles.selectCount} title="全选仅作用于当前页，已选中的其他页与其他类目会保留">
            已选 {selected.size} 项（跨类目）
          </span>
          <span className={styles.selectSpacer} />
          <button
            className={styles.btnDanger}
            disabled={selected.size === 0}
            onClick={() => setConfirmDelete(true)}
          >
            删除选中（{selected.size}）
          </button>
          <button type="button" className={styles.selectDone} onClick={exitSelect}>完成</button>
        </div>
      )}

      {/* ── 类目 Tab（独立一行） ── */}
      <nav className={styles.tabs}>
        {CATEGORIES.map((c) => (
          <button
            key={c.key}
            className={`${styles.tab} ${category === c.key ? styles.tabActive : ''}`}
            onClick={() => setCategory(c.key)}
          >
            <img className={styles.tabIcon} src={c.icon} alt="" aria-hidden />
            <span>{c.label}（{counts[c.key]}）</span>
          </button>
        ))}

        {/* 原 Tab 行右端「一键生成剩余素材」已删除（0812）——它按类目切分，和「资产生成是一次把
            基础素材全出完」的语义打架；语义被工具条主 CTA「一键生成全部资产」覆盖。 */}
      </nav>

      {/* 参考图就位不再用常驻引导条：改由 useEffect 在 0→N 那一刻弹一条会淡出的 toast（见上）。
          批量生成入口仍在工具条「一键生成全部资产」与批量菜单里，未丢失。 */}

      {/* ── 网格 ── */}
      {visible.length === 0 ? (
        <div className={styles.empty}>
          该类目下暂无资产。
          <br />
          试试切换上方类目、清空搜索。
        </div>
      ) : category === 'audio' ? (
        // 音频为一等展示类目（R3）：条状行列表，支持改名 / 删除；
        // 0814 起也参与批量删除（PRD #2），选择态下行首出勾选框。
        <AudioList items={paged} mode={audioLibMode} selection={audioSelection} />
      ) : category === 'other' ? (
        // 「其他」按媒介分区（复用画布资产面板设计）：图片 → 视频 → 文本，从上到下（不含音频）。
        <div className={styles.otherSections}>
          {otherGroups.map((g, i) => (
            <section key={g.key}>
              {sectionHead(g.label, g.items.length, i > 0)}
              {renderGrid(g.items)}
            </section>
          ))}
        </div>
      ) : (
        renderGrid(paged)
      )}

      {/* 分页条（PRD #2）：第 a–b 项，共 N 项 + 页码。 */}
      {visible.length > 0 && (
        <Pager page={safePage} total={visible.length} onChange={setPage} />
      )}

      {/* 资产详情弹窗（自带外壳；存入团队库等操作都在里面，本次不改） */}
      {detailAssetId && (
        <AssetDetail assetId={detailAssetId} onClose={() => setDetailAssetId(null)} />
      )}

      {/* 「其他」视频播放器：点视频卡片直接预览（音量 / 倍速 / 下载 / 扩大显示） */}
      {videoPreview && (
        <VideoLightbox
          src={videoPreview.src}
          poster={videoPreview.poster}
          name={videoPreview.name}
          prompt={videoPreview.asset.prompt ?? undefined}
          onClose={() => setVideoPreview(null)}
          onDelete={() => { const a = videoPreview.asset; setVideoPreview(null); setConfirmSingle(a) }}
          onDownload={() => {
            const url = videoPreview.src || videoPreview.poster
            if (!url) return
            const el = document.createElement('a')
            el.href = url
            el.download = videoPreview.name || 'video'
            document.body.appendChild(el)
            el.click()
            el.remove()
          }}
        />
      )}

      {/* 新增资产弹窗（0808）：只填名称，建完直接开详情页写提示词 / 点生成。 */}
      {creating && (
        <div className={styles.msubroot}>
          <div className={styles.sscrim} onClick={() => setCreating(false)} />
          <div className={styles.createCard} onKeyDown={(e) => { if (e.key === 'Escape') setCreating(false) }}>
            <h4 className={styles.createTitle}>新增{CAT_LABEL[category]}</h4>
            <p className={styles.createDesc}>
              {CREATE_DESC[category] ?? '建好后是一份待生成的空壳，进详情页写提示词、加参考图，再点生成。'}
            </p>
            <input
              className={styles.createInput}
              autoFocus
              placeholder={CREATE_PLACEHOLDER[category] ?? `给这个${CAT_LABEL[category]}起个名字`}
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') submitCreate() }}
            />
            {createErr && <div className={styles.createErr}>⚠️ {createErr}</div>}
            <div className={styles.createActs}>
              <button className={styles.btn} onClick={() => setCreating(false)}>取消</button>
              <button className={styles.btnGen} disabled={!newName.trim()} onClick={submitCreate}>创建</button>
            </div>
          </div>
        </div>
      )}

      {/* 批量删除二次确认：整份删除不可恢复，连带图片 / 候选池 / 提示词一起删。 */}
      {confirmDelete && (
        <div className={styles.msubroot}>
          <div className={styles.sscrim} onClick={() => setConfirmDelete(false)} />
          <div className={`${styles.createCard} ${styles.confirmDeleteCard}`} onKeyDown={(e) => { if (e.key === 'Escape') setConfirmDelete(false) }}>
            <h4 className={styles.createTitle}>删除选中的 {selected.size} 项？</h4>
            <p className={styles.createDesc}>
              这些资产的全部图片、提示词与声音会一并删除，<b>删除后无法恢复</b>。
              已复用到画布、团队库或素材广场的副本不受影响。
            </p>
            <div className={styles.createActs}>
              <button className={styles.btn} onClick={() => setConfirmDelete(false)}>取消</button>
              <button className={styles.btnDanger} onClick={runBatchDelete}>删除 {selected.size} 项</button>
            </div>
          </div>
        </div>
      )}

      {/* 单份删除二次确认（PRD #2）：与团队库共用 ConfirmDialog，文案口径一致。 */}
      {confirmSingle && (
        <ConfirmDialog
          title={`删除「${confirmSingle.name}」？`}
          body={
            <>
              该资产的全部图片、提示词与声音会一并删除，<b>删除后无法恢复</b>。
              已复用到画布、团队库或素材广场的副本不受影响。
            </>
          }
          onCancel={() => setConfirmSingle(null)}
          onConfirm={runSingleDelete}
        />
      )}

      {/* 生成前确认弹窗（§6）：三个入口统一走它。生成后 toast 汇报。 */}
      {batchModal && (
        <BatchGenerateModal
          title={batchModal.title}
          assetIds={batchModal.ids}
          initialCat={batchModal.cat}
          onClose={() => setBatchModal(null)}
          onDone={showToast}
        />
      )}

      {depositAudio && (
        <AssetSaveModal
          source={{ kind: 'libraryAudio', assetId: depositAudio.id, defaultName: depositAudio.name, audioUrl: audioSrcOf(depositAudio), duration: audioDurationOf(depositAudio) || undefined }}
          projectId={projectId}
          projectName={world.projects.find((p) => p.id === projectId)?.name ?? '当前项目'}
          allowedScopes={['team']}
          defaultScope="team"
          projectAssets={[]}
          characters={[]}
          allAssets={world.assets}
          currentUser={user}
          currentTeamId={user.teamId}
          onConfirm={confirmDeposit}
          onClose={() => setDepositAudio(null)}
        />
      )}

      {/* 批量生成结果 toast */}
      {toast && <div className={styles.toast}>{toast}</div>}

      {/* ── 左下角「演示」浮动控件（0805 · 演示脚手架，仅项目资产库页出现，交付时移除）── */}
      <div className={styles.demoDock}>
        {demoOpen ? (
          <div className={styles.demoCard}>
            <div className={styles.demoHead}>
              <span className={styles.demoTitle}>演示流程</span>
              <button className={styles.demoClose} title="收起" onClick={() => setDemoOpen(false)}>✕</button>
            </div>
            <p className={styles.demoScaffold}>演示脚手架 · 交付时移除</p>

            <button
              className={`${styles.demoStep} ${demoStep !== 'idle' ? styles.demoStepDone : ''}`}
              disabled={demoStep !== 'idle'}
              onClick={() => onDemoStep(runDemoAnalyze)}
            >
              <span className={styles.demoStepNo}>①</span>
              <span className={styles.demoStepLabel}>剧本分析</span>
              <span className={styles.demoStepState}>{demoStep !== 'idle' ? '✓ 已完成' : '执行'}</span>
            </button>

            <button
              className={`${styles.demoStep} ${demoStep === 'generated' || demoStep === 'looked' ? styles.demoStepDone : ''}`}
              disabled={demoStep !== 'analyzed'}
              onClick={() => onDemoStep(runDemoGenerate)}
            >
              <span className={styles.demoStepNo}>②</span>
              <span className={styles.demoStepLabel}>资产生成</span>
              <span className={styles.demoStepState}>{demoStep === 'generated' || demoStep === 'looked' ? '✓ 已完成' : '执行'}</span>
            </button>

            <button
              className={`${styles.demoStep} ${demoStep === 'looked' ? styles.demoStepDone : ''}`}
              disabled={demoStep !== 'generated'}
              onClick={() => onDemoStep(runDemoLooks)}
            >
              <span className={styles.demoStepNo}>③</span>
              <span className={styles.demoStepLabel}>批量生成造型</span>
              <span className={styles.demoStepState}>{demoStep === 'looked' ? '✓ 已完成' : '执行'}</span>
            </button>

            <button className={styles.demoReset} onClick={() => onDemoStep(runDemoReset)}>↺ 重置演示</button>
          </div>
        ) : (
          <button className={styles.demoPill} onClick={() => setDemoOpen(true)}>▷ 演示</button>
        )}
      </div>
    </div>
  )
}
