import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, KeyRound, Loader2, Lock, ShieldCheck, X } from 'lucide-react';

export interface AuthSessionSuccess {
  token: string;
  username: string;
  envConfigured: boolean;
}

interface AuthorAuthModalProps {
  open: boolean;
  onClose: () => void;
  onAuthenticated: (session: AuthSessionSuccess) => void;
}

export const AuthorAuthModal: React.FC<AuthorAuthModalProps> = ({
  open,
  onClose,
  onAuthenticated,
}) => {
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [setupRequired, setSetupRequired] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoadingStatus(true);
    setError(null);
    setPassword('');
    setConfirmPassword('');

    fetch('/api/auth/status', { cache: 'no-store' })
      .then((r) => {
        if (!r.ok) throw new Error('No se pudo consultar el estado de acceso.');
        return r.json();
      })
      .then((data: { setupRequired?: boolean }) => {
        if (cancelled) return;
        setSetupRequired(Boolean(data.setupRequired));
        setLoadingStatus(false);
      })
      .catch(() => {
        if (cancelled) return;
        setError('No se pudo conectar con el servidor de autenticación.');
        setLoadingStatus(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedUser = username.trim();
    if (trimmedUser.length < 3) {
      setError('Ingresa un nombre de usuario de al menos 3 caracteres.');
      return;
    }

    if (setupRequired) {
      if (password.length < 8) {
        setError('La contraseña debe tener al menos 8 caracteres.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Las contraseñas no coinciden.');
        return;
      }
    } else if (!password) {
      setError('Ingresa tu contraseña de autor.');
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = setupRequired ? '/api/auth/setup' : '/api/auth/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: trimmedUser, password }),
      });
      const payload = (await res.json()) as {
        token?: string;
        username?: string;
        envConfigured?: boolean;
        error?: string;
      };

      if (!res.ok || !payload.token || !payload.username) {
        setError(payload.error || 'No se pudo verificar el acceso.');
        return;
      }

      onAuthenticated({
        token: payload.token,
        username: payload.username,
        envConfigured: Boolean(payload.envConfigured),
      });
      onClose();
    } catch {
      setError('Error de red al verificar credenciales. Intenta nuevamente.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1C1917]/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="author-auth-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-[#DED8CE] shadow-lg w-full max-w-md p-6 relative">
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar ventana de acceso"
          className="absolute top-4 right-4 p-1.5 text-[#78716C] hover:text-[#1C1917] rounded-xs cursor-pointer"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>

        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 bg-[#EFECE4] border border-[#DED8CE] flex items-center justify-center text-[#1E3A8A] shrink-0">
            {setupRequired ? (
              <KeyRound className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Lock className="w-4 h-4" aria-hidden="true" />
            )}
          </div>
          <div>
            <h2 id="author-auth-title" className="text-base font-semibold text-[#1C1917]">
              {setupRequired ? 'Configurar credenciales de autor' : 'Acceso de Autor'}
            </h2>
            <p className="text-xs text-[#57534E]">
              {setupRequired
                ? 'Primer ingreso: define tu usuario y contraseña privada.'
                : 'Ingresa tus credenciales para habilitar las utilidades privadas.'}
            </p>
          </div>
        </div>

        {loadingStatus ? (
          <div className="py-10 flex items-center justify-center gap-2 text-xs text-[#57534E]">
            <Loader2 className="w-4 h-4 animate-spin text-[#1E3A8A]" aria-hidden="true" />
            Verificando estado de acceso...
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {setupRequired && (
              <div className="bg-[#FAF9F6] border border-[#E5DFD5] p-3 text-xs text-[#44403C] leading-relaxed">
                <span className="font-semibold text-[#1C1917]">Protección inicial:</span> aún no hay
                variables <code className="font-code">AUTHOR_PASSCODE</code> configuradas en el
                entorno. Crea ahora tu clave temporal de sesión o configúrala en{' '}
                <strong>Settings → Secrets</strong> antes de compartir la URL.
              </div>
            )}

            <div>
              <label
                htmlFor="author-username"
                className="block text-xs font-medium text-[#44403C] mb-1"
              >
                Usuario de autor
              </label>
              <input
                id="author-username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Ej. emoncada"
                required
                className="w-full px-3 py-2 text-sm border border-[#D6CFC3] bg-[#FCFBF8] text-[#1C1917] rounded-xs focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>

            <div>
              <label
                htmlFor="author-password"
                className="block text-xs font-medium text-[#44403C] mb-1"
              >
                Contraseña
              </label>
              <div className="relative">
                <input
                  id="author-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={setupRequired ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={setupRequired ? 'Mínimo 8 caracteres' : 'Ingresa tu contraseña'}
                  required
                  className="w-full px-3 py-2 pr-10 text-sm border border-[#D6CFC3] bg-[#FCFBF8] text-[#1C1917] rounded-xs focus:outline-none focus:border-[#1E3A8A]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#78716C] hover:text-[#1C1917] cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {setupRequired && (
              <div>
                <label
                  htmlFor="author-password-confirm"
                  className="block text-xs font-medium text-[#44403C] mb-1"
                >
                  Confirmar contraseña
                </label>
                <input
                  id="author-password-confirm"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repite la contraseña"
                  required
                  className="w-full px-3 py-2 text-sm border border-[#D6CFC3] bg-[#FCFBF8] text-[#1C1917] rounded-xs focus:outline-none focus:border-[#1E3A8A]"
                />
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="bg-[#FEF2F2] border border-[#FECACA] px-3 py-2 text-xs text-[#9A3412]"
              >
                {error}
              </div>
            )}

            <div className="pt-1 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 text-xs font-medium text-[#57534E] hover:text-[#1C1917] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] disabled:opacity-60 text-white rounded-md transition-colors cursor-pointer"
              >
                {submitting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                {setupRequired ? 'Guardar y acceder' : 'Iniciar sesión'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
