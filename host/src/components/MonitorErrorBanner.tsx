import { AlertTriangle } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useMonitorError } from '../lib/queries';

const TITLES: Record<string, string> = {
  unsupported: '固件不支持只读状态通道',
  access_denied: '无法访问键盘 HID 接口',
  not_found: '未找到键盘',
  hid: 'HID 访问异常',
};

const HINTS: Record<string, string> = {
  unsupported: '请更新固件到与上位机匹配的版本后再连接。',
  access_denied: '请安装或检查 udev 规则，重新加载规则并重新插拔设备。',
  not_found: '请使用 USB 有线或 2.4G 接收器；蓝牙模式不提供 raw HID。',
  hid: '请重新插拔键盘或接收器，确认设备未被其他程序占用。',
};

export default function MonitorErrorBanner() {
  const error = useMonitorError().data;
  if (!error) {
    return null;
  }

  return (
    <Alert variant="warning" className="mb-4">
      <AlertTriangle />
      <div className="min-w-0">
        <AlertTitle>{TITLES[error.kind] ?? '键盘连接异常'}</AlertTitle>
        <AlertDescription>{HINTS[error.kind] ?? error.message}</AlertDescription>
        <p className="mt-1 break-words text-xs opacity-70">{error.message}</p>
      </div>
    </Alert>
  );
}
