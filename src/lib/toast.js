import { createValue } from './value.js';

const toast = createValue(null);
let timer;

export const useToast = toast.use;

export function notify(message, undo) {
  clearTimeout(timer);
  toast.set({ message, undo });
  timer = setTimeout(() => toast.set(null), undo ? 7000 : Math.max(4000, message.length * 70));
}

export function dismissToast() {
  clearTimeout(timer);
  toast.set(null);
}
