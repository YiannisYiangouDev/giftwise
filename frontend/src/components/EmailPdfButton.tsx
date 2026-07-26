'use client'

import { useState } from 'react'
import { Mail } from 'lucide-react'
import EmailPdfModal from './EmailPdfModal'

interface EmailPdfButtonProps {
  wishlistId: string
}

export default function EmailPdfButton({ wishlistId }: EmailPdfButtonProps) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="btn-secondary !py-2 !px-4 !text-xs flex items-center gap-1.5 no-print"
        title="Email PDF of this Wishlist"
      >
        <Mail size={14} className="text-brand-500" />
        <span>Email PDF</span>
      </button>

      <EmailPdfModal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        wishlistId={wishlistId}
      />
    </>
  )
}
