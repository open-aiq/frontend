import { useRef, useState } from 'react'
import { ChevronRight } from 'lucide-react'

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'

// The icon shrinks to its box on phones.
const ICON_BOX =
  'grid size-14 shrink-0 place-items-center text-primary sm:size-20 max-sm:[&>svg]:h-auto max-sm:[&>svg]:w-full'

// OpenPartCard is a landing-page card that flips open into a dialog. The card
// lists each point; the dialog explains each one in a paragraph. The card turns
// edge-on, then the dialog turns in from the card's place. Closing plays the same
// steps backwards, so the card stays turned until the dialog is gone (see
// `flip-card` and `flip-dialog` in index.css).
export function OpenPartCard({ icon, title, lead, points }) {
  const card = useRef(null)
  const [open, setOpen] = useState(false)
  const [flipped, setFlipped] = useState(null)
  const [from, setFrom] = useState({})

  function onOpenChange(next) {
    if (next && card.current) {
      const box = card.current.getBoundingClientRect()
      const page = document.documentElement
      const x = box.left + box.width / 2 - page.clientWidth / 2
      setFrom({
        '--flip-x': `${x}px`,
        '--flip-y': `${box.top + box.height / 2 - page.clientHeight / 2}px`,
        // Turn away from the middle: left cards left, right cards right. A card in
        // a single column (within a pixel of the middle) turns left.
        '--flip-turn': x > 1 ? 1 : -1,
      })
    }
    if (next) setFlipped('away')
    setOpen(next)
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      onOpenChangeComplete={(isOpen) => {
        if (!isOpen) setFlipped('back')
      }}
    >
      <article
        ref={card}
        data-flipped={flipped ?? undefined}
        onTransitionEnd={(event) => {
          if (
            event.propertyName === 'transform' &&
            event.target === event.currentTarget &&
            flipped === 'back'
          )
            setFlipped(null)
        }}
        style={from}
        className="relative p-5 sm:p-6 surface-raised flip-card has-focus-visible:ring-2 has-focus-visible:ring-ring"
      >
        <div className="flex items-center gap-4">
          <span className={ICON_BOX}>{icon}</span>
          <h3 className="text-xl font-semibold">
            <DialogTrigger className="cursor-pointer text-left outline-none after:absolute after:inset-0">
              {title}
            </DialogTrigger>
          </h3>
          {/* Touch screens have no hover to show that the card opens. */}
          <ChevronRight
            className="ml-auto hidden size-5 shrink-0 text-muted-foreground [@media(hover:none)]:block"
            aria-hidden="true"
          />
        </div>
        {lead && <p className="mt-3 leading-6 sm:mt-1 sm:ml-24 text-muted-foreground">{lead}</p>}
        <ul className="mt-3 list-disc sm:mt-2 sm:ml-24 space-y-1.5 pl-4 leading-6 text-muted-foreground marker:text-primary">
          {points.map(({ text }) => (
            <li key={text}>{text}</li>
          ))}
        </ul>
      </article>
      <DialogContent
        className="flip-dialog p-0 sm:max-w-2xl"
        overlayClassName="flip-overlay"
        closeClassName="pointer-coarse:size-10"
        style={from}
      >
        {/* Only the text scrolls, so it never runs under the close button. */}
        <div className="flex max-h-[85dvh] flex-col">
          <div className="flex shrink-0 items-center gap-4 px-6 pt-5 pr-14 pb-3 sm:px-8 sm:pt-8 sm:pb-4">
            <span className={ICON_BOX}>{icon}</span>
            <DialogTitle className="text-2xl font-semibold">{title}</DialogTitle>
          </div>
          <div className="min-h-0 overflow-y-auto overscroll-contain px-6 pb-6 sm:px-8 sm:pb-8">
            {lead && <DialogDescription className="mb-6 text-base">{lead}</DialogDescription>}
            <div className="space-y-6 sm:pt-2">
              {points.map(({ text, detail }) => (
                <section key={text}>
                  <h3 className="text-base font-semibold">{text}</h3>
                  <p className="mt-1.5 text-base leading-7 text-muted-foreground">{detail}</p>
                </section>
              ))}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
