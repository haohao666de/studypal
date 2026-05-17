// Deprecated — not referenced by App; cleanup tracked in a follow-up change.
import { useEffect, type RefObject } from 'react'

const MOBILE_BREAKPOINT = 768
const DESKTOP_PARTICLE_COUNT = 80
const MOBILE_PARTICLE_COUNT = 30
const MAX_SPEED = 0.4

type Particle = {
  x: number
  y: number
  dx: number
  dy: number
  r: number
}

function getParticleCount(width: number): number {
  return width < MOBILE_BREAKPOINT ? MOBILE_PARTICLE_COUNT : DESKTOP_PARTICLE_COUNT
}

function computeFill(): string {
  const isDark = document.documentElement.classList.contains('dark')
  return isDark ? 'rgba(192, 132, 252, 0.55)' : 'rgba(99, 102, 241, 0.45)'
}

function initParticles(width: number, height: number, count: number): Particle[] {
  const out: Particle[] = []
  for (let i = 0; i < count; i++) {
    out.push({
      x: Math.random() * width,
      y: Math.random() * height,
      dx: (Math.random() * 2 - 1) * MAX_SPEED,
      dy: (Math.random() * 2 - 1) * MAX_SPEED,
      r: Math.random() * 1.6 + 0.6,
    })
  }
  return out
}

function paintFrame(
  ctx: CanvasRenderingContext2D,
  particles: Particle[],
  fill: string,
  width: number,
  height: number,
): void {
  ctx.clearRect(0, 0, width, height)
  ctx.fillStyle = fill
  for (const p of particles) {
    ctx.beginPath()
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
    ctx.fill()
  }
}

function resizeCanvas(canvas: HTMLCanvasElement): {
  ctx: CanvasRenderingContext2D | null
  w: number
  h: number
} {
  const dpr = window.devicePixelRatio || 1
  const w = canvas.clientWidth
  const h = canvas.clientHeight
  canvas.width = Math.floor(w * dpr)
  canvas.height = Math.floor(h * dpr)
  const ctx = canvas.getContext('2d')
  if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  return { ctx, w, h }
}

export function useParticles(canvasRef: RefObject<HTMLCanvasElement | null>): void {
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    if (typeof canvas.getContext !== 'function') return

    let rafId: number | null = null
    let particles: Particle[] = []
    let currentFill = computeFill()
    let width = 0
    let height = 0
    let ctx: CanvasRenderingContext2D | null = null

    const reducedMotionMQL = window.matchMedia('(prefers-reduced-motion: reduce)')

    const setup = (): void => {
      const r = resizeCanvas(canvas)
      ctx = r.ctx
      width = r.w
      height = r.h
      if (!ctx) return
      particles = initParticles(width, height, getParticleCount(width))
      paintFrame(ctx, particles, currentFill, width, height)
    }

    const tick = (): void => {
      if (!canvas.isConnected) {
        rafId = null
        return
      }
      if (!ctx) {
        rafId = null
        return
      }
      for (const p of particles) {
        p.x += p.dx
        p.y += p.dy
        if (p.x < 0) p.x += width
        else if (p.x > width) p.x -= width
        if (p.y < 0) p.y += height
        else if (p.y > height) p.y -= height
      }
      paintFrame(ctx, particles, currentFill, width, height)
      rafId = requestAnimationFrame(tick)
    }

    const startAnimation = (): void => {
      if (rafId === null) rafId = requestAnimationFrame(tick)
    }

    const stopAnimation = (): void => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId)
        rafId = null
      }
    }

    setup()

    if (!reducedMotionMQL.matches) {
      startAnimation()
    }

    const handleResize = (): void => {
      setup()
      if (!reducedMotionMQL.matches && rafId === null) startAnimation()
    }
    window.addEventListener('resize', handleResize)

    const themeObserver = new MutationObserver(() => {
      currentFill = computeFill()
      if (reducedMotionMQL.matches && ctx) {
        paintFrame(ctx, particles, currentFill, width, height)
      }
    })
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    })

    const handleReducedMotionChange = (e: MediaQueryListEvent): void => {
      if (e.matches) {
        stopAnimation()
        if (ctx) paintFrame(ctx, particles, currentFill, width, height)
      } else {
        startAnimation()
      }
    }
    reducedMotionMQL.addEventListener('change', handleReducedMotionChange)

    return () => {
      stopAnimation()
      window.removeEventListener('resize', handleResize)
      themeObserver.disconnect()
      reducedMotionMQL.removeEventListener('change', handleReducedMotionChange)
    }
  }, [canvasRef])
}
