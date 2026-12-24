import { Bell, Send } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { api } from '../../lib/api';
import { usePreferences, useSavePreferences } from '../../lib/queries';
import { useUiStore } from '../../store/ui';
import type { Preferences } from '../../lib/types';

const FIELDS: Array<{ key: keyof Preferences; label: string; hint: string }> = [
  { key: 'notifyLowBattery', label: '低电提醒', hint: '电量跨过 20% / 15% / 10% / 5% 时通知' },
  { key: 'notifyFull', label: '充满提醒', hint: '充电完成时通知一次' },
  { key: 'notifyDisconnect', label: '断连提醒', hint: '离线 60 秒后通知，恢复连接时也会提示' },
];

export default function NotificationSettingsDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const preferences = usePreferences();
  const save = useSavePreferences();
  const pushToast = useUiStore((state) => state.pushToast);
  const current = preferences.data;

  const toggle = (key: keyof Preferences) => {
    if (!current) {
      return;
    }
    save.mutate(
      { ...current, [key]: !current[key] },
      {
        onSuccess: () => pushToast('通知设置已保存', 'success'),
        onError: (error) => pushToast(String(error), 'error'),
      },
    );
  };

  const test = () => {
    void api
      .testNotification()
      .then(() => pushToast('测试通知已发送', 'success'))
      .catch((error) => pushToast(String(error), 'error'));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>通知设置</DialogTitle>
          <DialogDescription>只保存在本机，不会写入键盘。</DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          {preferences.isLoading || !current ? (
            <p className="text-sm text-muted-foreground">读取通知设置…</p>
          ) : (
            FIELDS.map((field) => (
              <div
                key={field.key}
                className="flex items-center justify-between gap-4 rounded-xl bg-surface-block px-3.5 py-3"
              >
                <div className="min-w-0">
                  <label
                    htmlFor={`notify-${field.key}`}
                    className="block cursor-pointer text-sm font-medium text-foreground"
                  >
                    {field.label}
                  </label>
                  <p
                    id={`notify-${field.key}-hint`}
                    className="mt-0.5 text-xs text-muted-foreground"
                  >
                    {field.hint}
                  </p>
                </div>
                <Switch
                  id={`notify-${field.key}`}
                  checked={current[field.key]}
                  disabled={save.isPending}
                  aria-describedby={`notify-${field.key}-hint`}
                  onCheckedChange={() => toggle(field.key)}
                />
              </div>
            ))
          )}

          <Separator className="my-1" />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Bell className="size-3.5 shrink-0" />
              通知由本机发送，键盘离线时仍然有效。
            </p>
            <Button size="sm" variant="secondary" onClick={test}>
              <Send className="size-3.5" />
              测试通知
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
