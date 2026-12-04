import { useEffect, useRef } from 'react'

//reusable pop-up that dims the page - closes on Escape, the ✕ button, or clicking dimmed background
export default function Modal({ title, onClose, children }) {
  const closeButtonRef = useRef(null)

  //listen for Escape while the modal is open, and move focus into it.
  useEffect(() => {
    function handleKey(event) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    closeButtonRef.current?.focus() // keyboard users start inside the modal

    // cleanup tool....stop listening when the modal closes.
    return () => window.removeEventListener('keydown', handleKey)
  }, [onClose])

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(event) => event.stopPropagation()}
      >
        <button
          ref={closeButtonRef}
          type="button"
          className="modal-close"
          aria-label="Close"
          onClick={onClose}
        >
          x
        </button>
        {children}
      </div>
    </div>
  )
}