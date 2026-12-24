import { create } from 'zustand';
import { toast } from 'sonner';

export type ToastTone = 'info' | 'success' | 'error';

interface UiState {
  pushToast: (message: string, tone?: ToastTone) => void;
}

/** Toast 统一走 Sonner；保留旧 pushToast(message, tone) 调用签名。 */
export const useUiStore = create<UiState>(() => ({
  pushToast: (message, tone = 'info') => {
    if (tone === 'error') {
      toast.error(message);
    } else if (tone === 'success') {
      toast.success(message);
    } else {
      toast(message);
    }
  },
}));
