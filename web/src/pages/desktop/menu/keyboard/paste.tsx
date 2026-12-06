import { ChangeEvent, useRef, useState } from 'react';
import { Button, Input, Modal, Select } from 'antd';
import type { InputRef } from 'antd';
import { useSetAtom } from 'jotai';
import { ClipboardIcon, ClipboardPasteIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { paste } from '@/api/hid';
import { isKeyboardEnableAtom } from '@/jotai/keyboard.ts';
import { useIsTouchLayout } from '@/hooks/useResponsiveLayout.ts';
import { DialogAction, DialogHint } from '@/components/dialog-parts.tsx';
import { MenuRow } from '@/components/menu-rows.tsx';

type InputStatus = '' | 'error';

// The on-screen keyboard's languages, in its order.
const LANGUAGES = [
  { value: 'en', label: 'keyboard.dropdownEnglish' },
  { value: 'fr', label: 'keyboard.dropdownFrench' },
  { value: 'de', label: 'keyboard.dropdownGerman' },
  { value: 'es', label: 'keyboard.dropdownSpanish' },
  { value: 'it', label: 'keyboard.dropdownItalian' },
  { value: 'ru', label: 'keyboard.dropdownRussian' },
  { value: 'ko', label: 'keyboard.dropdownKorean' },
  { value: 'ja', label: 'keyboard.dropdownJapanese' }
];

// Layouts with accented letters of their own; the others take ASCII (Japanese also the yen sign).
const LATIN_LANGUAGES = ['fr', 'de', 'es', 'it'];

export const Paste = () => {
  const { t } = useTranslation();
  const setIsKeyboardEnable = useSetAtom(isKeyboardEnableAtom);
  const isTouchLayout = useIsTouchLayout();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const isClipboardSupported = 'clipboard' in navigator;
  const [isReadingClipboard, setIsReadingClipboard] = useState(false);
  const [langue, setLangue] = useState('en');
  const [status, setStatus] = useState<InputStatus>('');
  const [errMsg, setErrMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const inputRef = useRef<InputRef>(null);

  const languages = LANGUAGES.map((item) => ({ value: item.value, label: t(item.label) }));

  function onChange(e: ChangeEvent<HTMLTextAreaElement>) {
    const value = e.target.value;
    setStatus(isValidForLanguage(value, langue) ? '' : 'error');
    setInputValue(value);
  }

  async function readFromClipboard() {
    if (isReadingClipboard) return;
    setIsReadingClipboard(true);

    try {
      const text = await navigator.clipboard.readText();
      if (!text) {
        return;
      }
      setInputValue((value) => value + text);
    } catch (error) {
      if (error instanceof Error && error.name === 'NotAllowedError') {
        setErrMsg(t('keyboard.clipboardPermissionDenied'));
        return;
      }
      setErrMsg(t('keyboard.clipboardReadError'));
    } finally {
      setIsReadingClipboard(false);
    }
  }

  // Extended RU → EN translation including punctuation
  function translateRuToEnWithPunctuation(value: string): string {
    const letterMap: Record<string, string> = {
      ё: '`',
      й: 'q',
      ц: 'w',
      у: 'e',
      к: 'r',
      е: 't',
      н: 'y',
      г: 'u',
      ш: 'i',
      щ: 'o',
      з: 'p',
      х: '[',
      ъ: ']',
      ф: 'a',
      ы: 's',
      в: 'd',
      а: 'f',
      п: 'g',
      р: 'h',
      о: 'j',
      л: 'k',
      д: 'l',
      ж: ';',
      э: "'",
      я: 'z',
      ч: 'x',
      с: 'c',
      м: 'v',
      и: 'b',
      т: 'n',
      ь: 'm',
      б: ',',
      ю: '.'
    };

    const punctuationMap: Record<string, string> = {
      '"': '@',
      '№': '#',
      ';': '$',
      ':': '^',
      '?': '&',
      Ё: '~',
      '/': '|',
      '.': '/',
      ',': '?'
    };

    return Array.from(value)
      .map((ch) => {
        const lower = ch.toLowerCase();
        if (letterMap[lower]) {
          const translated = letterMap[lower];
          return ch === lower ? translated : translated.toUpperCase();
        }
        if (punctuationMap[ch]) {
          return punctuationMap[ch];
        }
        return ch;
      })
      .join('');
  }

  function submit() {
    if (isLoading || !inputValue) return;
    setIsLoading(true);

    const textToSend = langue === 'ru' ? translateRuToEnWithPunctuation(inputValue) : inputValue;

    paste(textToSend, langue)
      .then((rsp) => {
        if (rsp.code !== 0) {
          setErrMsg(rsp.msg);
          return;
        }

        setInputValue('');
        setStatus('');
        setErrMsg('');
        setIsModalOpen(false);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }

  function afterOpenChange(open: boolean) {
    if (open) {
      inputRef.current?.focus();
    }

    setIsKeyboardEnable(!open);
  }

  function isValidForLanguage(value: string, selectedLangue: string) {
    const isRussian = selectedLangue === 'ru';
    const isLatin = LATIN_LANGUAGES.includes(selectedLangue);
    const isJapanese = selectedLangue === 'ja';

    for (const ch of value) {
      const code = ch.codePointAt(0) ?? 0;

      if (isRussian) {
        // For Russian language, allow Cyrillic letters and special characters
        // that can be typed on Russian keyboard (but not English letters)
        if (
          (code >= 0x0410 && code <= 0x042f) || // (А-Я)
          (code >= 0x0430 && code <= 0x044f) || // (а-я)
          code === 0x0401 || // (Ё)
          code === 0x0451 || // (ё)
          (code >= 0x20 &&
            code <= 0x7e &&
            !(code >= 0x41 && code <= 0x5a) &&
            !(code >= 0x61 && code <= 0x7a)) // Special chars, digits, space, but not English letters
        ) {
          continue;
        }
        return false;
      }

      if (code <= 0x7f) continue;
      // Latin-1 and extended letters (é ñ ß ç ° £ § ¨ etc.) and the euro sign
      if (isLatin && ((code >= 0x00a0 && code <= 0x017e) || code === 0x20ac)) continue;
      if (isJapanese && code === 0x00a5) continue;
      return false;
    }
    return true;
  }

  return (
    <>
      <MenuRow icon={<ClipboardIcon size={16} />} onClick={() => setIsModalOpen(true)}>
        {t('keyboard.paste')}
      </MenuRow>

      <Modal
        title={t('keyboard.paste')}
        open={isModalOpen}
        // not centred on a phone, so that the phone's keyboard does not cover the text box
        centered={!isTouchLayout}
        footer={null}
        onCancel={() => setIsModalOpen(false)}
        afterOpenChange={afterOpenChange}
      >
        <DialogHint>{t('keyboard.tips')}</DialogHint>

        <div className="flex w-full items-center justify-end gap-3 pb-4">
          {isClipboardSupported && (
            <Button
              color="default"
              variant="filled"
              icon={<ClipboardPasteIcon size={16} />}
              loading={isReadingClipboard}
              onClick={readFromClipboard}
              className="flex items-center"
            >
              {t('keyboard.readClipboard') || 'Read from Clipboard'}
            </Button>
          )}

          <Select
            value={langue}
            variant="filled"
            className="w-40"
            popupMatchSelectWidth={false}
            onChange={(value) => {
              setLangue(value);
              setStatus(isValidForLanguage(inputValue, value) ? '' : 'error');
            }}
            options={languages}
          ></Select>
        </div>

        <Input.TextArea
          ref={inputRef}
          value={inputValue}
          status={status}
          showCount
          maxLength={1024}
          autoSize={{ minRows: 6, maxRows: 12 }}
          placeholder={t('keyboard.placeholder')}
          onFocus={() => setErrMsg('')}
          onChange={onChange}
        />

        {errMsg && <div className="pt-1 text-sm text-red-400">{errMsg}</div>}

        <DialogAction loading={isLoading} htmlType="submit" onClick={submit}>
          {t('keyboard.paste')}
        </DialogAction>
      </Modal>
    </>
  );
};
