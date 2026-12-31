import { useLayoutEffect, type RefObject } from 'react'
import { animate, stagger, type AnimationPlaybackControls } from 'framer-motion'

const ease = [0.16, 1, 0.3, 1] as const
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')

function openingAssets() {
  const images = Array.from(document.images).filter((image) => {
    if (image.matches('.swapper img + img')) return false
    const rect = image.getBoundingClientRect()
    return rect.width > 0 && rect.top < innerHeight && rect.bottom > 0
  })
  return Promise.allSettled([
    document.fonts.load('700 32px Archivo'),
    document.fonts.load('400 48px Anton'),
    ...images.map((image) => {
      image.loading = 'eager'
      return image.decode()
    }),
  ])
}

function revealIntro(intro: HTMLElement) {
  const label = intro.querySelector('.clock')
  if (!label) return animate(intro, { opacity: [1, 1] }, { duration: 0.35 })
  return animate(
    label,
    { opacity: [0, 1], transform: ['translateY(6px)', 'translateY(0px)'] },
    { duration: 0.4, ease },
  )
}

function exitIntro(intro: HTMLElement) {
  return animate(intro, { opacity: [1, 0] }, { duration: 0.36, ease })
}

function sequence() {
  const active = new Set<AnimationPlaybackControls>()
  const play = (control: AnimationPlaybackControls & { finished: Promise<unknown> }) => {
    active.add(control)
    control.finished.then(() => active.delete(control))
  }

  function rise(elements: Element[], delay = 0, interval = 0.035, distance = 14) {
    if (!elements.length) return
    play(
      animate(
        elements,
        {
          opacity: [0, 1],
          transform: ['translateY(' + distance + 'px)', 'translateY(0px)'],
        },
        { duration: 0.38, ease, delay: stagger(interval, { startDelay: delay }) },
      ),
    )
  }

  const all = (selector: string) => Array.from(document.querySelectorAll(selector))

  function heroSequence(baseDelay: number) {
    const wordmark = all('.ed-hero-wordmark')
    if (wordmark.length) {
      play(
        animate(
          wordmark,
          {
            opacity: [0, 1],
            clipPath: ['inset(0% 0% 100% 0%)', 'inset(0% 0% 0% 0%)'],
            transform: ['translateY(14px)', 'translateY(0px)'],
          },
          { duration: 0.44, ease, delay: baseDelay },
        ),
      )
    }

    rise(all('.ed-intro > *, .ed-hero-bar'), baseDelay + 0.06, 0.045, 12)

    const splitStage = all('.ed-split')
    if (splitStage.length) {
      const splitAnim = animate(
        splitStage,
        {
          opacity: [0, 1],
          transform: ['translateY(14px)', 'translateY(0px)'],
        },
        { duration: 0.42, ease, delay: baseDelay + 0.12 },
      )
      play(splitAnim)
      splitAnim.finished.then(() => {
        splitStage.forEach((el) => {
          if (el instanceof HTMLElement) {
            el.style.opacity = ''
            el.style.transform = ''
          }
        })
      })
    }
  }

  const finish = () => {
    active.forEach((animation) => animation.complete())
    active.clear()
  }

  return { rise, heroSequence, finish }
}

function choreograph(opening: boolean) {
  const { rise, heroSequence, finish } = sequence()
  const all = (selector: string) => Array.from(document.querySelectorAll(selector))

  if (opening) {
    rise(
      all('header .brand-link, header nav > *, header .header-actions > *').filter(
        (el) => el.getClientRects().length,
      ),
      0,
      0.025,
      -6,
    )
  }

  heroSequence(opening ? 0.04 : 0.01)

  const entrances = new Map<Element, () => void>()
  function scene(selector: string, start: (node: Element, index: number) => void) {
    all(selector).forEach((el, i) => entrances.set(el, () => start(el, i)))
  }

  scene('.section-heading, .book-head, .about-head', (el) => rise([el], 0, 0, 12))
  scene('.card', (el, i) => {
    const columns = innerWidth <= 1024 ? 2 : el.parentElement?.classList.contains('trio') ? 3 : 4
    rise([el], 0.03 * (i % columns), 0, 14)
  })
  scene('.edit-card, .book-tile, .pillar-grid article, .service-grid article', (el, i) =>
    rise([el], 0.035 * (i % 4), 0, 14),
  )
  scene('.ed-poster-copy, .story-copy, .book-spread-copy, .about-lead article', (el) =>
    rise(Array.from(el.children), 0.03, 0.035, 12),
  )

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        entrances.get(entry.target)?.()
        observer.unobserve(entry.target)
        entrances.delete(entry.target)
      }
    },
    { rootMargin: '0px 0px 4% 0px' },
  )

  for (const [el, start] of entrances) {
    const rect = el.getBoundingClientRect()
    if (rect.top < innerHeight && rect.bottom > 0) start()
    else observer.observe(el)
  }

  return () => {
    observer.disconnect()
    entrances.clear()
    finish()
  }
}

export function useStorefrontMotion(path: string) {
  useLayoutEffect(() => {
    const intro = document.getElementById('intro')
    let dispose: (() => void) | undefined
    let introStep: AnimationPlaybackControls | undefined
    let exitStep: AnimationPlaybackControls | undefined
    let cancelled = false
    let timeout: number | undefined

    const skip = () => {
      cancelled = true
      clearTimeout(timeout)
      exitStep?.cancel()
      intro?.remove()
      dispose?.()
    }

    if (reduced.matches || !('IntersectionObserver' in window)) {
      skip()
      return
    }

    if (!intro) {
      dispose = choreograph(false)
    } else {
      const open = async () => {
        introStep = revealIntro(intro)
        await Promise.race([
          Promise.all([openingAssets(), introStep.finished]),
          new Promise((resolve) => {
            timeout = window.setTimeout(resolve, 900)
          }),
        ])
        clearTimeout(timeout)
        if (cancelled || !intro.isConnected) return
        exitStep = exitIntro(intro)
        await exitStep.finished
        if (cancelled) return
        intro.remove()
        dispose = choreograph(true)
      }
      open().catch(skip)
    }

    reduced.addEventListener('change', skip)
    return () => {
      cancelled = true
      clearTimeout(timeout)
      introStep?.cancel()
      exitStep?.cancel()
      dispose?.()
      reduced.removeEventListener('change', skip)
    }
  }, [path])
}

export function useDrawerMotion(
  ref: RefObject<HTMLDialogElement | null>,
  placement: 'right' | 'top' = 'right',
) {
  useLayoutEffect(() => {
    const dialog = ref.current
    if (!dialog || reduced.matches) return
    const { rise, finish } = sequence()
    const slide = animate(
      dialog,
      {
        transform:
          placement === 'top'
            ? ['translateY(-100%)', 'translateY(0%)']
            : ['translateX(100%)', 'translateX(0%)'],
      },
      { duration: 0.28, ease },
    )
    const content = dialog.querySelectorAll(
      '.drawer-title, .menu a, .drawer > input, .result, .information > *, .bag-empty > *, .bag-lines .line, .subtotal > *',
    )
    rise(Array.from(content).slice(0, 10), 0.05, 0.02, placement === 'top' ? -8 : 8)
    const complete = () => {
      slide.complete()
      finish()
    }
    reduced.addEventListener('change', complete)
    return () => {
      reduced.removeEventListener('change', complete)
      complete()
    }
  }, [ref, placement])
}
