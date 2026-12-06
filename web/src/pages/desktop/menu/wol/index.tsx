import { ChangeEvent, useRef, useState } from 'react';
import { Button, Input, Popconfirm } from 'antd';
import type { InputRef } from 'antd';
import { useSetAtom } from 'jotai';
import { Eye, EyeClosed, NetworkIcon, Pencil, SendIcon, Trash2Icon } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { deleteWolMac, getWolMacs, setWolMacName, wol } from '@/api/network.ts';
import { attempt, toast } from '@/lib/feedback.ts';
import { isKeyboardEnableAtom } from '@/jotai/keyboard.ts';
import { usePopconfirmColor } from '@/hooks/usePopconfirmColor.ts';
import { MenuItem } from '@/components/menu-item.tsx';
import { MenuHeader } from '@/components/menu-rows.tsx';
import { confirmOkProps } from '@/components/popconfirm-ok.ts';
import { RowAction } from '@/components/row-action.tsx';

interface MacItem {
  name: string;
  mac: string;
  isShow: boolean;
  isName: boolean;
  isEdit: boolean;
}

export const Wol = () => {
  const { t } = useTranslation();
  const popconfirmColor = usePopconfirmColor();

  const setIsKeyboardEnable = useSetAtom(isKeyboardEnableAtom);

  const [input, setInput] = useState('');
  const [isWaking, setIsWaking] = useState(false);

  const [macList, setMacList] = useState<MacItem[]>([]);

  const inputRef = useRef<InputRef>(null);

  function handleOpenChange(open: boolean) {
    if (open) {
      getMacs();
      setIsKeyboardEnable(false);
    } else {
      setInput('');
      setIsKeyboardEnable(true);
    }
  }

  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    setInput(e.target.value);
  }

  function getMacs() {
    attempt(() => getWolMacs()).then((rsp) => {
      if (!rsp) return;

      const isEdit = false;
      const macList = rsp.data.macs
        .map((item: string) => item.trim())
        .filter((item: string) => item !== '')
        .map((item: string) => {
          const separator = item.search(/\s/);
          const mac = separator === -1 ? item : item.slice(0, separator);
          const name = separator === -1 ? '' : item.slice(separator).trim();
          const isName = name !== '';
          const isShow = !isName;
          return { name, mac, isShow, isName, isEdit };
        });

      setMacList(macList);
    });
  }

  function toggleShow(mac: string) {
    setMacList((list) =>
      list.map((item) => (item.mac === mac ? { ...item, isShow: !item.isShow } : item))
    );
  }

  function editMac(mac: string, isEdit: boolean) {
    setMacList((list) =>
      list.map((item) => (item.mac === mac ? { ...item, isEdit: !isEdit } : item))
    );
  }

  async function setMacName(e: React.KeyboardEvent<HTMLInputElement>, mac: string) {
    const value = e.currentTarget.value.trim();
    if (!value) return;

    const rsp = await attempt(() => setWolMacName(mac, value));
    if (!rsp) return;

    getMacs();
  }

  function deleteMac(mac: string) {
    attempt(() => deleteWolMac(mac)).then((rsp) => {
      if (rsp) getMacs();
    });
  }

  function wake(mac?: string) {
    if (isWaking) return;

    const value = (mac ? mac : input).trim();
    if (!value) return;

    setIsWaking(true);

    attempt(() => wol(value))
      .then((rsp) => {
        if (!rsp) return;

        toast.success(t('wol.sent'));
        getMacs();
        setInput('');
      })
      .finally(() => setIsWaking(false));
  }

  const content = (
    <div className="min-w-75">
      <MenuHeader title={t('wol.title')} />

      <div className="flex items-center gap-2 pb-3">
        <Input
          ref={inputRef}
          value={input}
          placeholder={t('wol.input')}
          onChange={handleChange}
          onPressEnter={() => wake()}
        />
        <Button type="primary" loading={isWaking} onClick={() => wake()}>
          {t('wol.wake')}
        </Button>
      </div>

      {macList.map((item) => (
        <div
          key={item.mac}
          className="flex min-h-8 items-center justify-between gap-2 rounded-sm px-2 hover:bg-neutral-700/70"
        >
          <div className="h-6 max-w-50 min-w-0 truncate">
            {item.isEdit ? (
              <Input
                placeholder={item.mac}
                onFocus={() => setIsKeyboardEnable(false)}
                onBlur={() => setIsKeyboardEnable(true)}
                defaultValue={item.name}
                onPressEnter={(e) => setMacName(e, item.mac)}
              />
            ) : item.isShow ? (
              item.mac
            ) : (
              item.name
            )}
          </div>

          <div className="flex items-center gap-1">
            {item.isName && (
              <RowAction
                label={item.isShow ? t('wol.showName') : t('wol.showAddress')}
                onClick={() => toggleShow(item.mac)}
              >
                {item.isShow ? <EyeClosed size={16} /> : <Eye size={16} />}
              </RowAction>
            )}
            <RowAction label={t('wol.rename')} onClick={() => editMac(item.mac, item.isEdit)}>
              <Pencil size={16} />
            </RowAction>
            <RowAction
              label={t('wol.wake')}
              className="text-green-500"
              disabled={isWaking}
              onClick={() => wake(item.mac)}
            >
              <SendIcon size={16} />
            </RowAction>
            <Popconfirm
              color={popconfirmColor}
              placement="bottomRight"
              title={t('wol.deleteConfirm')}
              okText={t('common.delete')}
              cancelText={t('common.cancel')}
              okButtonProps={confirmOkProps}
              onConfirm={() => deleteMac(item.mac)}
            >
              <RowAction label={t('common.delete')} className="text-red-500">
                <Trash2Icon size={16} />
              </RowAction>
            </Popconfirm>
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <MenuItem
      title={t('wol.title')}
      icon={<NetworkIcon size={18} />}
      content={content}
      onOpenChange={handleOpenChange}
    />
  );
};
