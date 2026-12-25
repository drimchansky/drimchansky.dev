import { Button, NavigationOverlay } from '@drimworks/ui'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'

import { MENU_READY_EVENT, PHONE_QUERY } from '@/shared/constants'

const MENU_ID = 'mobile-menu'

interface MobileMenuProps {
  children: ReactNode
  closeLabel: string
  label: string
  menuTestId?: string
  triggerLabel: string
  triggerTestId?: string
}

export function MobileMenu({ children, closeLabel, label, menuTestId, triggerLabel, triggerTestId }: MobileMenuProps) {
  const [isOpen, setIsOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const open = () => {
    // Safari does not focus a button on click, and the dialog returns focus to whatever had it on opening.
    triggerRef.current?.focus()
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
    const phone = window.matchMedia(PHONE_QUERY)

    phone.addEventListener('change', close)
    window.addEventListener('popstate', close)
    document.addEventListener('astro:before-swap', closeBeforeSwap)

    return () => {
      page.style.overflowX = overflowX
      page.style.overflowY = overflowY

      phone.removeEventListener('change', close)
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
        data-testid={triggerTestId}
        onClick={open}
        ref={triggerRef}
        variant="ghost"
      >
        {triggerLabel}
      </Button>

      <NavigationOverlay
        closeLabel={closeLabel}
        data-testid={menuTestId}
        id={MENU_ID}
        label={label}
        onClose={close}
        open={isOpen}
      >
        {children}
      </NavigationOverlay>
    </>
  )
}
