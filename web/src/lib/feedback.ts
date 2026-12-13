import { createElement } from 'react';
import { message, Modal, type ModalFuncProps } from 'antd';
import i18n from 'i18next';

const ERROR_SECONDS = 7;

export type ToastKind = 'success' | 'info' | 'warning' | 'error';
type ToastOptions = { key?: string; description?: string };
export type ToastResult = ToastOptions & { kind: ToastKind; text: string };

let resultSink: ((result: ToastResult) => void) | undefined;

// While the Settings window is open it takes the results in its result bar; see `toast`.
export function takeToastResults(sink: (result: ToastResult) => void) {
  resultSink = sink;
  return () => {
    if (resultSink === sink) resultSink = undefined;
  };
}

function pill(kind: ToastKind, text: string, { key, description }: ToastOptions) {
  message.open({
    key,
    type: kind,
    duration: kind === 'error' || kind === 'warning' ? ERROR_SECONDS : undefined,
    content: description
      ? createElement(
          'span',
          { className: 'inline-flex flex-col text-left' },
          text,
          createElement('span', { className: 'text-sm text-neutral-400' }, description)
        )
      : text
  });
}

function show(kind: ToastKind, text: string, options: ToastOptions) {
  if (resultSink) resultSink({ kind, text, ...options });
  else pill(kind, text, options);
}

// Transient result of a user action: a pill at the top, or the result bar of the Settings window
// while that is open. Both carry the optional second line.
export const toast = {
  success: (content: string, options: ToastOptions = {}) => show('success', content, options),
  info: (content: string, options: ToastOptions = {}) => show('info', content, options),
  warning: (content: string, options: ToastOptions = {}) => show('warning', content, options),
  error: (content: string, options: ToastOptions = {}) => show('error', content, options)
};

const LOAD_FAILED_KEY = 'load-failed';

// One shared toast, however many loads fail at once.
export function toastLoadFailed() {
  toast.error(i18n.t('common.loadFailed'), { key: LOAD_FAILED_KEY });
}

type ConfirmOptions = ModalFuncProps & { danger?: boolean };

// Set `danger` for destructive or irreversible actions.
export function confirm({ danger, ...props }: ConfirmOptions) {
  return Modal.confirm({
    centered: true,
    okText: i18n.t('common.confirm'),
    cancelText: i18n.t('common.cancel'),
    okButtonProps: { danger },
    ...props
  });
}

type Rsp = { code: number; msg?: string };

// BadRequest and Conflict messages are written for users; other codes carry raw errors.
const READABLE_CODES = [-1, -409];

function failureDetail(rsp?: Rsp) {
  return rsp && READABLE_CODES.includes(rsp.code) ? rsp.msg : undefined;
}

// Keyed by text: identical failures at once show a single toast.
export function toastFailure(rsp?: Rsp) {
  const detail = failureDetail(rsp);
  toast.error(i18n.t('common.actionFailed'), {
    description: detail,
    key: `failed:${detail ?? ''}`
  });
}

// Run an API call; on failure show one error toast and return undefined. Pass
// `quiet` for refreshes nobody asked for, which only log.
export async function attempt<T extends Rsp>(
  call: () => Promise<T>,
  { quiet = false }: { quiet?: boolean } = {}
): Promise<T | undefined> {
  try {
    const rsp = await call();
    if (rsp.code === 0) return rsp;

    console.log(rsp.msg);
    if (!quiet) toastFailure(rsp);
  } catch (err) {
    console.log(err);
    if (!quiet) toastFailure((err as { response?: { data?: Rsp } }).response?.data);
  }

  return undefined;
}
