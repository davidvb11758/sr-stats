import { useLayoutEffect, useRef } from 'react'
import { RATINGS, type Rating } from './stats'

/** Space between the name and the popup, and between the popup and the right screen edge. */
const GAP = 6

export function RatingPopup({ name, anchor, pick, cancel }: {
  name: string
  /** The name button the popup sits beside. */
  anchor: HTMLElement
  pick: (rating: Rating) => void
  cancel: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)

  // Just right of the name and level with it, moving only as far as needed to stay on screen.
  useLayoutEffect(() => {
    const box = dialog.current!
    if (!box.open) box.showModal()
    const place = () => {
      const at = anchor.getBoundingClientRect()
      const { clientWidth, clientHeight } = document.documentElement
      const within = (want: number, max: number) => Math.max(0, Math.min(want, max))
      box.style.left = `${within(at.right + GAP, clientWidth - box.offsetWidth - GAP)}px`
      box.style.top = `${within(at.top + (at.height - box.offsetHeight) / 2, clientHeight - box.offsetHeight)}px`
    }
    place()
    addEventListener('resize', place)
    return () => removeEventListener('resize', place)
  }, [anchor])

  return (
    <dialog
      ref={dialog}
      className="rating"
      aria-label={`Rating for ${name}`}
      // Escape key, or the Android back gesture
      onCancel={(e) => {
        e.preventDefault()
        cancel()
      }}
      // A tap outside the box lands on the dialog element itself.
      onClick={(e) => e.target === e.currentTarget && cancel()}
    >
      <div className="ratings">
        {RATINGS.map((r) => <button key={r} onClick={() => pick(r)}>{r}</button>)}
        <button className="close" aria-label="Cancel" onClick={cancel}>✕</button>
      </div>
    </dialog>
  )
}
