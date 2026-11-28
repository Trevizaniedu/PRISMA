import { useState, type FormEvent } from 'react';

type UserRole = 'student' | 'teacher';
type Theme = 'dark' | 'light';

interface RegisterScreenProps {
  onRegister: (
    name: string,
    email: string,
    password: string,
    role: UserRole
  ) => Promise<void>;

  onNavigateToLogin: () => void;
  theme: Theme;
  onToggleTheme: () => void;
}

export function RegisterScreen({
  onRegister,
  onNavigateToLogin,
  theme,
  onToggleTheme,
}: RegisterScreenProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('student');
  const isDark = theme === 'dark';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!name || !email || !password) {
      alert('Preencha todos os campos.');
      return;
    }

    await onRegister(name, email, password, role);
  };

  return (
    <div
      className={`min-h-screen flex items-center justify-center px-4 py-10 transition-colors duration-300 ${
        isDark ? 'bg-[#0b0e13] text-white' : 'bg-[#f4f7fb] text-slate-900'
      }`}
    >
      <div className="w-full max-w-md">
        <div className="mb-5 flex justify-end">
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

        <div className="mb-8 text-center">
          <h1
            className={`mb-2 text-4xl font-bold ${
              isDark ? 'text-white' : 'text-slate-900'
            }`}
          >
            PRISMA
          </h1>

          <p className={isDark ? 'text-gray-400' : 'text-slate-500'}>
            Crie sua conta
          </p>
        </div>

        <div
          className={`rounded-2xl border p-8 shadow-xl ${
            isDark
              ? 'border-gray-800 bg-[#171b23]'
              : 'border-slate-200 bg-white shadow-slate-300/50'
          }`}
        >
          <h2
            className={`mb-6 text-2xl font-bold ${
              isDark ? 'text-white' : 'text-slate-900'
            }`}
          >
            Cadastro
          </h2>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className={`mb-2 block text-sm ${isDark ? 'text-gray-300' : 'text-slate-700'}`}>
                Nome
              </label>

              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Seu nome"
                required
                autoComplete="name"
                className={`w-full rounded-xl border px-4 py-3 outline-none focus:border-blue-500 ${
                  isDark
                    ? 'border-gray-700 bg-[#0d1016] text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-900'
                }`}
              />
            </div>

            <div>
              <label className={`mb-2 block text-sm ${isDark ? 'text-gray-300' : 'text-slate-700'}`}>
                Email
              </label>

              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu@email.com"
                required
                autoComplete="email"
                className={`w-full rounded-xl border px-4 py-3 outline-none focus:border-blue-500 ${
                  isDark
                    ? 'border-gray-700 bg-[#0d1016] text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-900'
                }`}
              />
            </div>

            <div>
              <label className={`mb-2 block text-sm ${isDark ? 'text-gray-300' : 'text-slate-700'}`}>
                Senha
              </label>

              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Crie uma senha"
                required
                autoComplete="new-password"
                className={`w-full rounded-xl border px-4 py-3 outline-none focus:border-blue-500 ${
                  isDark
                    ? 'border-gray-700 bg-[#0d1016] text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-900'
                }`}
              />
            </div>

            <div>
              <label className={`mb-2 block text-sm ${isDark ? 'text-gray-300' : 'text-slate-700'}`}>
                Tipo de usuário
              </label>

              <select
                value={role}
                onChange={(e) =>
                  setRole(e.target.value as UserRole)
                }
                className={`w-full rounded-xl border px-4 py-3 outline-none ${
                  isDark
                    ? 'border-gray-700 bg-[#0d1016] text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-900'
                }`}
              >
                <option value="student">Aluno</option>
                <option value="teacher">Professor</option>
              </select>
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-blue-600 py-3 font-semibold text-white transition hover:bg-blue-700"
            >
              Criar conta
            </button>
          </form>

          <button
            onClick={onNavigateToLogin}
            className="mt-6 w-full font-medium text-blue-500 hover:text-blue-400"
          >
            Já tenho uma conta
          </button>
        </div>
      </div>
    </div>
  );
}