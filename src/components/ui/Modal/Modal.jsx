import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import Icon from '../../Icon/Icon';
import styles from './Modal.module.css';

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const FORM_FIELD_SELECTOR =
  'input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled])';

export default function Modal({
  isOpen,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
}) {
  const modalRef = useRef(null);
  const closeButtonRef = useRef(null);
  const previouslyFocused = useRef(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  // Move focus into dialog on open, restore on close, trap Tab focus & lock body scroll
  useEffect(() => {
    if (!isOpen) return;

    const modal = modalRef.current;
    const active = document.activeElement;
    if (active && (!modal || !modal.contains(active))) {
      previouslyFocused.current = active;
    }

    if (modal) {
      const currentActive = document.activeElement;
      const hasFocusInside =
        currentActive &&
        modal.contains(currentActive) &&
        currentActive !== modal &&
        currentActive !== closeButtonRef.current;

      if (!hasFocusInside) {
        const autoFocusTarget = modal.querySelector(
          '[data-autofocus]:not([disabled])'
        );
        const firstFormField = modal.querySelector(FORM_FIELD_SELECTOR);
        (autoFocusTarget || firstFormField || modal).focus();
      }
    }

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onCloseRef.current?.();
        return;
      }
      // Keep Tab focus inside the dialog
      if (e.key === 'Tab' && modalRef.current) {
        const currentModal = modalRef.current;
        const items = Array.from(
          currentModal.querySelectorAll(FOCUSABLE_SELECTOR)
        ).filter(
          (el) => !el.closest('[hidden]') && el.getAttribute('aria-hidden') !== 'true'
        );
        if (items.length === 0) {
          e.preventDefault();
          currentModal.focus();
          return;
        }
        const first = items[0];
        const last = items[items.length - 1];
        const activeEl = document.activeElement;
        if (!currentModal.contains(activeEl) || activeEl === currentModal) {
          e.preventDefault();
          (e.shiftKey ? last : first).focus();
        } else if (e.shiftKey && activeEl === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && activeEl === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      // Restore focus to the element that opened the dialog
      const trigger = previouslyFocused.current;
      previouslyFocused.current = null;
      if (trigger && trigger.isConnected && typeof trigger.focus === 'function') {
        trigger.focus();
      }
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const sizeClass =
    size === 'sm'
      ? styles.modalSm
      : size === 'lg'
      ? styles.modalLg
      : size === 'xl'
      ? styles.modalXl
      : '';

  const modalContent = (
    <div
      className={styles.backdrop}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onCloseRef.current?.();
        }
      }}
      role="presentation"
    >
      <div
        className={`${styles.modal} ${sizeClass}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? 'modal-title' : undefined}
        aria-describedby={description ? 'modal-description' : undefined}
        ref={modalRef}
        tabIndex={-1}
      >
        <div className={styles.header}>
          <div className={styles.titleGroup}>
            {title && (
              <h2 id="modal-title" className={styles.title}>
                {title}
              </h2>
            )}
            {description && (
              <p id="modal-description" className={styles.description}>
                {description}
              </p>
            )}
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            className={styles.closeButton}
            onClick={() => onCloseRef.current?.()}
            aria-label="Close dialog"
          >
            <Icon name="x" size={18} strokeWidth={2} />
          </button>
        </div>

        <div className={styles.body}>{children}</div>

        {footer && <div className={styles.footer}>{footer}</div>}
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}

