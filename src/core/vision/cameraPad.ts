import { LM, shoulderWidth, visible, type Pose, type Side } from './pose'

export interface PadHitZone {
  x: number
  y: number
  w: number
  h: number
  side: Side | 'center'
  target?: 'hand' | 'kick' | 'knee'
  bounds?: { x0: number; x1: number; y0: number; y1: number }
}

export interface CameraPadHit {
  side: Side
  inZone: boolean
  speed: number
}

/** Omuz genişliğine göre normalize edilmiş bilek hızı. */
export function wristSpeed(prev: Pose, next: Pose, side: Side, dtSec: number): number {
  if (dtSec <= 0) return 0
  const idx = side === 'left' ? LM.lWr : LM.rWr
  const sw = shoulderWidth(next.img)
  return Math.hypot(next.img[idx].x - prev.img[idx].x, next.img[idx].y - prev.img[idx].y) / sw / dtSec
}

export function wristInPad(pose: Pose, zone: PadHitZone): CameraPadHit | null {
  const target = zone.target ?? 'hand'
  const sideTargets: { screen: Side; idx: number }[] =
    zone.side === 'center'
      ? [
          { screen: 'left', idx: LM.rWr },
          { screen: 'right', idx: LM.lWr },
        ]
      : zone.side === 'left'
        ? [{ screen: 'left', idx: target === 'knee' ? LM.rKnee : target === 'kick' ? LM.rAnk : LM.rWr }]
        : [{ screen: 'right', idx: target === 'knee' ? LM.lKnee : target === 'kick' ? LM.lAnk : LM.lWr }]

  for (const { screen, idx } of sideTargets) {
    if (!visible(pose, [idx], 0.55)) continue
    const raw = { x: 1 - pose.img[idx].x, y: pose.img[idx].y }
    const b = zone.bounds
    const point = b
      ? {
          x: (raw.x - b.x0) / Math.max(0.001, b.x1 - b.x0),
          y: (raw.y - b.y0) / Math.max(0.001, b.y1 - b.y0),
        }
      : raw
    const inZone =
      point.x >= zone.x - zone.w / 2 &&
      point.x <= zone.x + zone.w / 2 &&
      point.y >= zone.y - zone.h / 2 &&
      point.y <= zone.y + zone.h / 2
    if (inZone) return { side: screen, inZone, speed: 0 }
  }
  return null
}
