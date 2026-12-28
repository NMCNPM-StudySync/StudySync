import { useEffect, useRef, useState } from 'react';

interface GoogleCredentialResponse {
  credential?: string;
}

interface GoogleIdentityAccountsId {
  initialize: (options: {
    client_id: string;
    callback: (response: GoogleCredentialResponse) => void;
    cancel_on_tap_outside?: boolean;
  }) => void;
  renderButton: (
    parent: HTMLElement,
    options: {
      theme?: 'outline' | 'filled_blue' | 'filled_black';
      size?: 'large' | 'medium' | 'small';
      shape?: 'rectangular' | 'pill' | 'circle' | 'square';
      text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
      width?: number;
      locale?: string;
    },
  ) => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: GoogleIdentityAccountsId;
      };
    };
  }
}

const GSI_SCRIPT_ID = 'google-identity-services-script';
const GSI_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';

function loadGoogleIdentityScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('No window'));
  }
  if (window.google?.accounts?.id) {
    return Promise.resolve();
  }
  return new Promise((resolve, reject) => {
    const existing = document.getElementById(GSI_SCRIPT_ID) as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('Failed to load Google script')), {
        once: true,
      });
      return;
    }
    const script = document.createElement('script');
    script.id = GSI_SCRIPT_ID;
    script.src = GSI_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      script.remove();
      reject(new Error('Failed to load Google script'));
    };
    document.head.appendChild(script);
  });
}

export interface GoogleSignInButtonProps {
  label?: string;
  ariaLabel?: string;
  mode?: 'signin' | 'signup';
  disabled?: boolean;
  onCredential: (idToken: string) => void | Promise<void>;
  onUnavailable?: (message: string) => void;
}

export function GoogleSignInButton({
  label = 'Đăng nhập bằng tài khoản Google',
  ariaLabel = 'Tiếp tục với tài khoản Google',
  mode = 'signin',
  disabled = false,
  onCredential,
  onUnavailable,
}: GoogleSignInButtonProps) {
  const clientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim() ?? '';
  const containerRef = useRef<HTMLDivElement | null>(null);
  const credentialHandlerRef = useRef(onCredential);
  const [gsiReady, setGsiReady] = useState(false);

  useEffect(() => {
    credentialHandlerRef.current = onCredential;
  }, [onCredential]);

  useEffect(() => {
    if (!clientId) {
      return;
    }

    let cancelled = false;
    loadGoogleIdentityScript()
      .then(() => {
        if (cancelled) return;
        const gsi = window.google?.accounts?.id;
        const container = containerRef.current;
        if (!gsi || !container) return;

        gsi.initialize({
          client_id: clientId,
          cancel_on_tap_outside: true,
          callback: (response) => {
            if (response.credential) {
              void credentialHandlerRef.current(response.credential);
            }
          },
        });

        container.innerHTML = '';
        const targetWidth = Math.min(Math.max(container.clientWidth || 380, 220), 400);
        gsi.renderButton(container, {
          theme: 'outline',
          size: 'large',
          shape: 'rectangular',
          text: mode === 'signup' ? 'signup_with' : 'continue_with',
          width: targetWidth,
          locale: 'vi',
        });
        setGsiReady(true);
      })
      .catch(() => {
        if (!cancelled) {
          setGsiReady(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [clientId, mode]);

  if (clientId) {
    return (
      <div className="w-full" aria-disabled={disabled}>
        <div
          ref={containerRef}
          className={`flex w-full justify-center ${
            disabled ? 'pointer-events-none opacity-60' : ''
          }`}
        />
        {!(clientId && gsiReady) && (
          <button
            type="button"
            disabled={disabled}
            aria-label={ariaLabel}
            onClick={() =>
              onUnavailable?.(
                'Không thể tải Google Identity Services. Vui lòng thử lại hoặc đăng nhập bằng email và mật khẩu.',
              )
            }
            className="press-tactile flex h-11 w-full items-center justify-center gap-3 rounded-xl border border-brand-borderDefault bg-brand-surfaceCard px-4 text-sm font-semibold text-brand-navy shadow-[0_1px_2px_rgba(16,38,76,0.05)] hover:border-brand-slate/40 hover:bg-brand-surface/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary/25 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
          >
            <GoogleLogo />
            <span>{label}</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <button
      type="button"
      disabled={disabled}
      aria-label={ariaLabel}
      onClick={() =>
        onUnavailable?.(
          'Đăng nhập bằng Google hiện chưa được cấu hình trên môi trường này. Vui lòng sử dụng email và mật khẩu.',
        )
      }
      className="press-tactile flex h-11 w-full items-center justify-center gap-3 rounded-xl border border-brand-borderDefault bg-brand-surfaceCard px-4 text-sm font-semibold text-brand-navy shadow-[0_1px_2px_rgba(16,38,76,0.05)] hover:border-brand-slate/40 hover:bg-brand-surface/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary/25 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
    >
      <GoogleLogo />
      <span>{label}</span>
    </button>
  );
}

function GoogleLogo() {
  return (
    <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.54-5.17 3.54-8.87z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.88-3c-1.07.72-2.45 1.15-4.05 1.15-3.12 0-5.76-2.11-6.7-4.95H1.3v3.09A12 12 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.3 14.3a7.22 7.22 0 0 1 0-4.6V6.61H1.3a12 12 0 0 0 0 10.78l4-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.3 6.61l4 3.09c.94-2.84 3.58-4.95 6.7-4.95z"
      />
    </svg>
  );
}
