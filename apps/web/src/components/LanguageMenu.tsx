'use client';

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Check, ChevronDown, Globe2 } from 'lucide-react';
import { APP_LANGUAGES, useLanguage } from '../i18n';
import styles from './LanguageMenu.module.css';

interface LanguageMenuProps {
  dark?: boolean;
  onOpen?: () => void;
}

export function LanguageMenu({ dark = false, onOpen }: LanguageMenuProps) {
  const { language, setLanguage, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const options = useRef<Array<HTMLButtonElement | null>>([]);
  const selected = APP_LANGUAGES.findIndex(item => item.code === language);

  useEffect(() => {
    if (!open) return;
    options.current[selected]?.focus({ preventScroll: true });
    function dismiss(event: Event) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('focusin', dismiss);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('focusin', dismiss);
    };
  }, [open, selected]);

  function show() {
    onOpen?.();
    setOpen(true);
  }

  function close() {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }

  function handleKey(event: KeyboardEvent<HTMLDivElement>) {
    if (!open) {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        show();
      }
      return;
    }
    if (event.key === 'Escape' || event.key === 'Tab') {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
      }
      close();
      return;
    }
    const count = APP_LANGUAGES.length;
    const index = options.current.findIndex(option => option === document.activeElement);
    const keys: Record<string, number> = {
      ArrowUp: (index + count - 1) % count,
      ArrowDown: (index + 1) % count,
      Home: 0,
      End: count - 1,
    };
    const next = keys[event.key];
    if (next === undefined) return;
    event.preventDefault();
    options.current[next]?.focus();
  }

  return (
    <div ref={root} className={styles.root} data-dark={dark} onKeyDown={handleKey}>
      <button type="button" ref={trigger} id="ui-language" className={styles.trigger}
        aria-label={t('Language') + ' · ' + APP_LANGUAGES[selected].label}
        aria-expanded={open} aria-haspopup="menu" aria-controls={open ? 'language-options' : undefined}
        onClick={open ? close : show}>
        <Globe2 size={17} aria-hidden="true" />
        <span>{APP_LANGUAGES[selected].label}</span>
        <ChevronDown className={styles.chevron} size={15} aria-hidden="true" />
      </button>
      {open && (
        <div role="menu" className={styles.menu} id="language-options" aria-label={t('Language')}>
          {APP_LANGUAGES.map(({ code, label }, i) =>
            <button type="button" key={code} role="menuitemradio" lang={code}
              aria-checked={language === code} tabIndex={-1}
              ref={element => { options.current[i] = element; }}
              onClick={() => { setLanguage(code); close(); }}>
              {label}
              {language === code && <Check size={17} strokeWidth={2.3} aria-hidden="true" />}
            </button>)}
        </div>
      )}
    </div>
  );
}
