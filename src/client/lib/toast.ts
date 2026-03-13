// src/client/lib/toast.ts
// Drop this file into every project as-is.

type ToastType = 'success' | 'error' | 'info' | 'warning';

const COLORS: Record<ToastType, string> = {
  success: 'bg-green-600',
  error:   'bg-red-600',
  info:    'bg-blue-600',
  warning: 'bg-amber-500',
};

const ICONS: Record<ToastType, string> = {
  success: 'check-circle',
  error:   'x-circle',
  info:    'info',
  warning: 'alert-triangle',
};

function show(message: string, type: ToastType = 'info', duration = 4000) {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'fixed bottom-4 right-4 z-50 flex flex-col gap-2';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `flex items-center gap-3 px-4 py-3 rounded-lg shadow-lg text-white text-sm font-medium
    ${COLORS[type]} translate-x-0 transition-all duration-300 max-w-sm`;

  toast.innerHTML = `
    <i data-feather="${ICONS[type]}" class="w-4 h-4 shrink-0"></i>
    <span>${message}</span>
    <button class="ml-auto opacity-70 hover:opacity-100" onclick="this.parentElement.remove()">
      <i data-feather="x" class="w-3 h-3"></i>
    </button>
  `;

  container.appendChild(toast);
  // @ts-ignore
  if (window.feather) window.feather.replace();

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(100%)';
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

export const toast = {
  success: (msg: string) => show(msg, 'success'),
  error:   (msg: string) => show(msg, 'error'),
  info:    (msg: string) => show(msg, 'info'),
  warning: (msg: string) => show(msg, 'warning'),
};
