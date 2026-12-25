import { Button, NavigationOverlay } from '@drimworks/ui'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'

import { MENU_READY_EVENT, PHONE_QUERY } from '@/shared/constants'

const MENU_ID = 'mobile-menu'

interface MobileMenuProps {
  children: ReactNode
  closeLabel: string
  label: string
  triggerLabel: string
}

export function MobileMenu({ children, closeLabel, label, triggerLabel }: MobileMenuProps) {
  const [isOpen, setIsOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const open = () => {
    // Safari does not focus a button on click, and the dialog returns focus to whatever had it on opening.
    // The page may have been scrolled since an early tap, and must stay where it is.
    triggerRef.current?.focus({ preventScroll: true })
    setIsOpen(true)
  }
  const close = () => setIsOpen(false)

  useEffect(() => {
    const ready = new Event(MENU_READY_EVENT, { bubbles: true, cancelable: true })
    triggerRef.current?.dispatchEvent(ready)
    // The early tap handler cancels the event to hand over a tap made before this code loaded.
    if (ready.defaultPrevented) open()
  }, [])

  useEffect(() => {
    if (!isOpen) return

    const page = document.documentElement
    const { overflowX, overflowY } = page.style
    page.style.overflow = 'hidden'

    // Astro replaces the page as soon as this event returns, so the dialog has to close before then.
    const closeBeforeSwap = () => flushSync(close)
    // The Menu button is hidden from this width on, so focus goes to the row that replaces it.
    const closeForDesktop = () => {
      flushSync(close)
      const row = document.querySelector('[data-desktop-row]')
      const link = row?.querySelector<HTMLElement>('[aria-current]') ?? row?.querySelector('a')
      link?.focus({ preventScroll: true })
    }
    const phone = window.matchMedia(PHONE_QUERY)

    phone.addEventListener('change', closeForDesktop)
    window.addEventListener('popstate', close)
    document.addEventListener('astro:before-swap', closeBeforeSwap)

    return () => {
      page.style.overflowX = overflowX
      page.style.overflowY = overflowY

      phone.removeEventListener('change', closeForDesktop)
      window.removeEventListener('popstate', close)
      document.removeEventListener('astro:before-swap', closeBeforeSwap)
    }
  }, [isOpen])

  return (
    <>
      <Button
        aria-controls={MENU_ID}
        aria-expanded={isOpen}
        data-menu-trigger
        onClick={open}
        ref={triggerRef}
        variant="ghost"
      >
        {triggerLabel}
      </Button>

      <NavigationOverlay closeLabel={closeLabel} id={MENU_ID} label={label} onClose={close} open={isOpen}>
        {children}
      </NavigationOverlay>
    </>
  )
}
