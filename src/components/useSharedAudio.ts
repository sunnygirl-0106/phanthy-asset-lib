/**
 * 一个共享的 <audio>：同一时刻只播一段。用 key 标识正在播的是谁（行 id / 'voice' 等）。
 * 组件卸载时自动停止。（1127：存入申请抽屉 / 大图审核 / 提交弹窗试听共用）
 */
import { useCallback, useEffect, useRef, useState } from 'react'

export function useSharedAudio() {
  const ref = useRef<HTMLAudioElement | null>(null)
  const [playingKey, setPlayingKey] = useState<string | null>(null)

  const stop = useCallback(() => {
    ref.current?.pause()
    setPlayingKey(null)
  }, [])

  const toggle = useCallback((key: string, src: string) => {
    if (!src) return
    if (!ref.current) ref.current = new Audio()
    const el = ref.current
    if (playingKey === key) {
      el.pause()
      setPlayingKey(null)
      return
    }
    el.src = src
    el.onended = () => setPlayingKey(null)
    el.play().catch(() => setPlayingKey(null))
    setPlayingKey(key)
  }, [playingKey])

  useEffect(() => () => { ref.current?.pause() }, [])

  return { playingKey, toggle, stop }
}
