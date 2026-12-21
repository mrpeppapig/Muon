export interface RuntimeInfo {
  version: string;
  platform: string;
  runtime: 'electron' | 'capacitor' | 'web';
}

declare global {
  interface Window {
    muonDesktop?: {
      openExternal: (url: string) => Promise<boolean>;
      copyText: (text: string) => Promise<boolean>;
      getInfo: () => Promise<{
        version: string;
        platform: string;
        runtime: 'electron';
      }>;
    };
    Capacitor?: {
      isNativePlatform?: () => boolean;
      getPlatform?: () => string;
    };
  }
}

export async function getRuntimeInfo(): Promise<RuntimeInfo> {
  if (typeof window !== 'undefined' && window.muonDesktop) {
    try {
      return await window.muonDesktop.getInfo();
    } catch {
      return { version: '1.0.0', platform: 'desktop', runtime: 'electron' };
    }
  }
  if (
    typeof window !== 'undefined' &&
    window.Capacitor?.isNativePlatform?.()
  ) {
    return {
      version: '1.0.0',
      platform: window.Capacitor.getPlatform?.() ?? 'android',
      runtime: 'capacitor',
    };
  }
  return {
    version: '1.0.0',
    platform: 'web',
    runtime: 'web',
  };
}

export async function openExternalUrl(url: string): Promise<void> {
  if (!url) return;
  if (typeof window !== 'undefined' && window.muonDesktop) {
    await window.muonDesktop.openExternal(url);
    return;
  }
  window.open(url, '_blank', 'noopener,noreferrer');
}

export async function copyToClipboard(text: string): Promise<boolean> {
  if (!text) return false;
  if (typeof window !== 'undefined' && window.muonDesktop) {
    return window.muonDesktop.copyText(text);
  }
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
