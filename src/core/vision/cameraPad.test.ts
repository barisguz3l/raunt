import { describe, expect, it } from 'vitest'
import { LM, type Pose } from './pose'
import { wristInPad, wristSpeed } from './cameraPad'

function pose(wristX: number, wristY: number): Pose {
  const img = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, z: 0, v: 1 }))
  img[LM.lSh] = { x: 0.35, y: 0.5, z: 0, v: 1 }
  img[LM.rSh] = { x: 0.65, y: 0.5, z: 0, v: 1 }
  img[LM.lWr] = { x: wristX, y: wristY, z: 0, v: 1 }
  img[LM.rWr] = { x: 0.65, y: 0.5, z: 0, v: 1 }
  return { img, world: img.map((p) => ({ ...p })) }
}

describe('cameraPad', () => {
  it('aynalı ekranda sol bileği aktif lapa bölgesinde bulur', () => {
    // Aynalı ekranda sol hedef karşı taraftaki kişisel sağ el ile tutulur.
    const poseData = pose(0.35, 0.3)
    poseData.img[LM.rWr] = { x: 0.65, y: 0.3, z: 0, v: 1 }
    const hit = wristInPad(poseData, { x: 0.35, y: 0.3, w: 0.22, h: 0.18, side: 'left' })
    expect(hit?.side).toBe('left')
  })

  it('omuz genişliğine göre hız verir', () => {
    const a = pose(0.35, 0.5)
    const b = pose(0.2, 0.5)
    expect(wristSpeed(a, b, 'left', 0.1)).toBeGreaterThan(4)
  })

  it('diğer elle aynı bölgeye dokunulduğunu saymaz', () => {
    const hit = wristInPad(pose(0.35, 0.3), { x: 0.9, y: 0.3, w: 0.22, h: 0.18, side: 'right' })
    expect(hit).toBeNull()
  })
})
