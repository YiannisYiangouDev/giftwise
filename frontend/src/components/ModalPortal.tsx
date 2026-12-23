'use client'
import { createPortal } from 'react-dom'

/**
 * Puts a pop-up directly under <body>. Inside the page, any card with a blur or an
 * animation would trap it, so it would open small and in the wrong place.
 * Only render it after a user action: it needs `document`.
 */
export default function ModalPortal({ children }: { children: React.ReactNode }) {
  return createPortal(children, document.body)
}
