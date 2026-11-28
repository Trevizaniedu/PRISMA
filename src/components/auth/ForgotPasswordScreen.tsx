import { useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';

interface ForgotPasswordScreenProps {
  onNavigateToLogin: () => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
}

export function ForgotPasswordScreen({
  onNavigateToLogin,
  theme,
  onToggleTheme,
}: ForgotPasswordScreenProps) {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const isDark = theme === 'dark';

  const handlePasswordReset = async (e: FormEvent) => {
    e.preventDefault();
    if (!email) {
      alert('Por favor, preencha o seu e-mail.');
      return;
    }

    setLoading(true);

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin, // Redireciona de volta para a aplicação após o clique no link
    });

    setLoading(false);

    if (error) {
      alert(`Erro ao enviar e-mail de recuperação: ${error.message}`);
      return;
    }

    setSubmitted(true);
  };

  return (
    <div
      className={`min-h-screen flex flex-col items-center justify-center px-4 py-10 transition-colors duration-300 ${
        isDark ? 'bg-[#0b0e13] text-white' : 'bg-[#f4f7fb] text-slate-900'
      }`}
    >
      <div className="mb-5 flex w-full max-w-md justify-end">
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={isDark ? 'Ativar modo claro' : 'Ativar modo escuro'}
          className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${
            isDark
              ? 'border-gray-700 bg-[#181b22] text-gray-200 hover:border-blue-500'
              : 'border-slate-200 bg-white text-slate-700 shadow-sm hover:border-blue-400'
          }`}
        >
          {isDark ? '☀ Modo claro' : '☾ Modo escuro'}
        </button>
      </div>

      <div
        className={`w-full max-w-md rounded-2xl border p-8 shadow-2xl ${
          isDark
            ? 'border-gray-800 bg-[#171b23] shadow-black/30'
            : 'border-slate-200 bg-white shadow-slate-300/50'
        }`}
      >
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold tracking-wide">
            PRISMA <span className="text-blue-500">APRENDIZADO</span>
          </h1>
          <p
            className={`mt-2 text-sm ${
              isDark ? 'text-gray-400' : 'text-slate-500'
            }`}
          >
            Recuperação de acesso
          </p>
        </div>

        {submitted ? (
          <div className="space-y-6 text-center">
            <div className="rounded-xl border border-blue-500/30 bg-blue-500/10 p-4 text-sm text-blue-500">
              E-mail de recuperação enviado com sucesso! Verifique a sua caixa de entrada e siga as instruções para redefinir a sua palavra-passe.
            </div>
            <button
              onClick={onNavigateToLogin}
              className="w-full rounded-xl bg-blue-600 py-2.5 font-semibold text-white shadow-lg transition hover:bg-blue-700"
            >
              Voltar ao Login
            </button>
          </div>
        ) : (
          <form onSubmit={handlePasswordReset} className="space-y-4">
            <div>
              <label
                className={`mb-1 block text-xs font-medium ${
                  isDark ? 'text-gray-400' : 'text-slate-600'
                }`}
              >
                E-mail cadastrado
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu.email@exemplo.com"
                className={`w-full rounded-xl border px-4 py-2.5 text-sm focus:border-blue-500 focus:outline-none ${
                  isDark
                    ? 'border-gray-700 bg-[#0d1016] text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-900'
                }`}
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-blue-600 py-2.5 font-semibold text-white shadow-lg transition hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? 'A enviar...' : 'Enviar instruções'}
            </button>

            <div className="text-center pt-2">
              <button
                type="button"
                onClick={onNavigateToLogin}
                className={`text-xs transition ${
                  isDark
                    ? 'text-gray-400 hover:text-white'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                Lembrou-se da palavra-passe? <span className="text-blue-400 font-medium">Entrar</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}