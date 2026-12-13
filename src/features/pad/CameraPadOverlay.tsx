import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { Move } from '../../core/content/types'
import type { Stance } from '../../core/speech/stanceMapper'
import { wristInPad } from '../../core/vision/cameraPad'
import { visibleBounds } from '../../core/vision/hunt'
import type { VisionSession } from '../camera/visionSession'
import { activeStep, padSpec, stepProgress } from './padLayout'

interface Props {
  moves: Move[]
  stance: Stance
  cueT?: number
  speakSec?: number
  elapsed: number
  preview?: boolean
  session: VisionSession
  onHit?: (label: string) => void
}

export function CameraPadOverlay({ moves, stance, cueT, speakSec = 0, elapsed, preview, session, onHit }: Props) {
  const version = useSyncExternalStore(session.subscribe.bind(session), () => session.lastPose)
  const [hit, setHit] = useState<string | null>(null)
  const hitUntil = useRef(0)
  const live = !preview && cueT !== undefined
  const act = live ? activeStep(moves.length, cueT, speakSec, elapsed) : -1
  const progress = live ? stepProgress(moves.length, cueT, speakSec, elapsed) : 0
  const specs = moves.map((m) => padSpec(m, stance))
  const current = act >= 0 ? specs[act] : undefined
  const currentMove = act >= 0 ? moves[act] : undefined

  useEffect(() => {
    if (!version || !current || preview || elapsed < cueT!) return
    if (elapsed < hitUntil.current) return
    const video = document.querySelector<HTMLVideoElement>('.mirror-video')
    const bounds =
      video?.videoWidth && video.videoHeight
        ? visibleBounds(video.videoWidth, video.videoHeight, window.innerWidth, window.innerHeight)
        : undefined
    const found = wristInPad(version, {
      x: current.x,
      y: current.y,
      w: Math.max(current.w, 0.18),
      h: Math.max(current.h, 0.16),
      side: current.side,
      target: currentMove?.category === 'kick' ? 'kick' : currentMove?.category === 'knee' ? 'knee' : 'hand',
      bounds,
    })
    if (!found) return
    hitUntil.current = elapsed + 0.28
    setHit(current.label)
    onHit?.(current.label)
  }, [version, current, preview, elapsed, cueT, onHit])

  useEffect(() => {
    if (!hit) return
    const id = window.setTimeout(() => setHit(null), 260)
    return () => window.clearTimeout(id)
  }, [hit])

  const display = current ?? specs[0]
  if (!display) return null

  return (
    <div className="camera-pad-overlay" aria-live="polite" aria-label={currentMove ? `${currentMove.nameTr} hedefi` : 'Lapa hedefi'}>
      {specs.map((pad, i) => {
        const active = i === act
        const reached = hit === pad.label && active
        return (
          <div
            key={`${pad.kind}-${i}`}
            className="camera-pad"
            data-active={active || undefined}
            data-hit={reached || undefined}
            style={{
              left: `${pad.x * 100}%`,
              top: `${pad.y * 100}%`,
              width: `${Math.max(pad.w * 100, 18)}%`,
              height: `${Math.max(pad.h * 100, 10)}%`,
              ['--pad-progress' as string]: active ? progress : 0,
            }}
          >
            <span>{pad.label || i + 1}</span>
            {active && <i aria-hidden="true" />}
          </div>
        )
      })}
      {preview && <div className="camera-pad-preview">Sıradaki lapa</div>}
    </div>
  )
}
