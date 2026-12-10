import type { ReactNode } from 'react'
import { Dialog, Heading, Modal, ModalOverlay } from 'react-aria-components'

/**
 * A side panel on React Aria's modal: focus is trapped inside, Escape and a click
 * outside close it, and focus goes back to whatever opened it.
 */
export function Drawer({
  isOpen,
  onClose,
  title,
  children,
}: {
  isOpen: boolean
  onClose: () => void
  title: ReactNode
  children: ReactNode
}) {
  return (
    <ModalOverlay
      isOpen={isOpen}
      onOpenChange={(open) => !open && onClose()}
      isDismissable
      className="fixed inset-0 z-40 bg-ink/25 data-[entering]:animate-[fade-in_200ms_ease-out] data-[exiting]:animate-[fade-out_160ms_ease-in]"
    >
      <Modal className="fixed inset-y-0 right-0 flex w-full max-w-2xl data-[entering]:animate-[drawer-in_280ms_var(--ease-out-quint)] data-[exiting]:animate-[drawer-out_180ms_ease-in]">
        <Dialog className="flex w-full flex-col overflow-hidden border-l border-line bg-sheet outline-none">
          {({ close }) => (
            <>
              <header className="flex items-start justify-between gap-4 border-b border-line px-6 py-4">
                <Heading
                  slot="title"
                  className="min-w-0 font-display text-xl font-semibold tracking-tight"
                >
                  {title}
                </Heading>
                <button
                  type="button"
                  onClick={close}
                  className="-mr-2 shrink-0 rounded-control px-2 py-1 text-sm text-muted hover:bg-ground hover:text-ink"
                >
                  Close
                </button>
              </header>
              <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
            </>
          )}
        </Dialog>
      </Modal>
    </ModalOverlay>
  )
}
