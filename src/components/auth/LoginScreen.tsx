import { useState, type FormEvent } from 'react';

type Theme = 'dark' | 'light';

interface LoginScreenProps {
  onLogin: (email: string, password: string) => Promise<void>;
  onTeacherLogin: (email: string, password: string) => Promise<void>;
  onNavigateToRegister: () => void;
  onNavigateToForgotPassword: () => void;
  theme: Theme;
  onToggleTheme: () => void;
}

const featuredCourses = [
  {
    code: 'JS',
    title: 'JavaScript do zero',
    category: 'Desenvolvimento web',
    style: 'from-amber-400/20 to-orange-500/5 text-amber-400',
  },
  {
    code: 'Py',
    title: 'Python para iniciantes',
    category: 'Lógica e programação',
    style: 'from-sky-400/20 to-blue-500/5 text-sky-400',
  },
  {
    code: 'SQL',
    title: 'Banco de dados na prática',
    category: 'SQL e tecnologia',
    style: 'from-violet-400/20 to-purple-500/5 text-violet-400',
  },
];

export function LoginScreen({
  onLogin,
  onTeacherLogin,
  onNavigateToRegister,
  onNavigateToForgotPassword,
  theme,
  onToggleTheme,
}: LoginScreenProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [isTeacherModalOpen, setIsTeacherModalOpen] = useState(false);
  const [teacherEmail, setTeacherEmail] = useState('');
  const [teacherPassword, setTeacherPassword] = useState('');
  const [isSubmittingTeacher, setIsSubmittingTeacher] = useState(false);

  const isDark = theme === 'dark';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!email || !password) {
      alert('Preencha email e senha.');
      return;
    }

    await onLogin(email, password);
  };

  const handleTeacherSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!teacherEmail || !teacherPassword) {
      alert('Preencha o e-mail e a senha do professor.');
      return;
    }

    setIsSubmittingTeacher(true);
    try {
      await onTeacherLogin(teacherEmail, teacherPassword);
    } finally {
      setIsSubmittingTeacher(false);
    }
  };

  return (
    <div
      className={`min-h-screen transition-colors duration-300 ${
        isDark ? 'bg-[#0b0e13] text-white' : 'bg-[#f4f7fb] text-slate-900'
      }`}
    >
      <header className="mx-auto flex w-full max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-lg font-black text-white shadow-lg shadow-blue-600/25">
            P
          </div>
          <div>
            <p className="font-extrabold tracking-[0.16em]">PRISMA</p>
            <p
              className={`text-[10px] font-semibold uppercase tracking-[0.18em] ${
                isDark ? 'text-gray-500' : 'text-slate-500'
              }`}
            >
              Aprendizado
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={isDark ? 'Ativar modo claro' : 'Ativar modo escuro'}
          aria-pressed={!isDark}
          className={`flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition ${
            isDark
              ? 'border-gray-700 bg-[#181b22] text-gray-200 hover:border-blue-500'
              : 'border-slate-200 bg-white text-slate-700 shadow-sm hover:border-blue-400'
          }`}
        >
          <span aria-hidden="true">{isDark ? '☀' : '☾'}</span>
          {isDark ? 'Modo claro' : 'Modo escuro'}
        </button>
      </header>

      <main className="mx-auto grid min-h-[calc(100vh-80px)] w-full max-w-7xl items-center gap-12 px-5 pb-12 pt-4 sm:px-8 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16">
        <section className="py-4 lg:py-12">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-blue-500/25 bg-blue-500/10 px-3 py-1.5 text-xs font-semibold text-blue-400">
            <span className="h-1.5 w-1.5 rounded-full bg-blue-400" />
            SUA JORNADA COMEÇA AQUI
          </div>

          <h1 className="max-w-2xl text-4xl font-black leading-tight tracking-tight sm:text-5xl lg:text-6xl">
            Aprenda hoje.
            <span className="block bg-gradient-to-r from-blue-400 to-cyan-300 bg-clip-text text-transparent">
              Transforme o amanhã.
            </span>
          </h1>

          <p
            className={`mt-5 max-w-xl text-base leading-7 sm:text-lg ${
              isDark ? 'text-gray-400' : 'text-slate-600'
            }`}
          >
            Desenvolva habilidades práticas em tecnologia com uma experiência
            de aprendizagem feita para você avançar no seu ritmo.
          </p>

          <div className="mt-9 flex items-center gap-3">
            <div className="flex -space-x-2">
              {['A', 'M', 'J'].map((initial, index) => (
                <span
                  key={initial}
                  className={`flex h-9 w-9 items-center justify-center rounded-full border-2 text-xs font-bold text-white ${
                    index === 0
                      ? `${isDark ? 'border-[#0b0e13]' : 'border-[#f4f7fb]'} bg-blue-600`
                      : index === 1
                        ? `${isDark ? 'border-[#0b0e13]' : 'border-[#f4f7fb]'} bg-violet-600`
                        : `${isDark ? 'border-[#0b0e13]' : 'border-[#f4f7fb]'} bg-emerald-600`
                  }`}
                >
                  {initial}
                </span>
              ))}
            </div>
            <p
              className={`text-sm ${
                isDark ? 'text-gray-400' : 'text-slate-600'
              }`}
            >
              Conhecimento que abre caminhos
            </p>
          </div>

          <div className="mt-10">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-[0.14em]">
                Trilhas em destaque
              </h2>
              <span
                className={`text-xs ${
                  isDark ? 'text-gray-500' : 'text-slate-500'
                }`}
              >
                Prévia da plataforma
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              {featuredCourses.map((course) => (
                <article
                  key={course.code}
                  className={`rounded-2xl border p-4 transition duration-200 hover:-translate-y-1 ${
                    isDark
                      ? 'border-gray-800 bg-[#141820] hover:border-gray-700'
                      : 'border-slate-200 bg-white shadow-sm hover:border-blue-200 hover:shadow-md'
                  }`}
                >
                  <div
                    className={`mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br font-black ${course.style}`}
                  >
                    {course.code}
                  </div>
                  <h3 className="text-sm font-bold leading-5">
                    {course.title}
                  </h3>
                  <p
                    className={`mt-2 text-xs ${
                      isDark ? 'text-gray-500' : 'text-slate-500'
                    }`}
                  >
                    {course.category}
                  </p>
                </article>
              ))}
            </div>
            <p
              className={`mt-3 text-xs ${
                isDark ? 'text-gray-600' : 'text-slate-400'
              }`}
            >
              Cursos ilustrativos. O catálogo real é publicado pelos professores.
            </p>
          </div>
        </section>

        <section className="mx-auto w-full max-w-md">
          <div
            className={`rounded-3xl border p-7 shadow-2xl sm:p-9 ${
              isDark
                ? 'border-gray-800 bg-[#171b23] shadow-black/30'
                : 'border-slate-200 bg-white shadow-slate-300/50'
            }`}
          >
            <div className="mb-8">
              <p className="text-sm font-semibold text-blue-500">
                Bem-vindo de volta
              </p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight">
                Acesse sua conta
              </h2>
              <p
                className={`mt-2 text-sm ${
                  isDark ? 'text-gray-400' : 'text-slate-500'
                }`}
              >
                Continue de onde sua jornada parou.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label
                  htmlFor="login-email"
                  className={`mb-2 block text-sm font-medium ${
                    isDark ? 'text-gray-300' : 'text-slate-700'
                  }`}
                >
                  E-mail
                </label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="voce@exemplo.com"
                  required
                  className={`w-full rounded-xl border px-4 py-3.5 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 ${
                    isDark
                      ? 'border-gray-700 bg-[#0d1016] text-white placeholder:text-gray-600'
                      : 'border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400'
                  }`}
                />
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <label
                    htmlFor="login-password"
                    className={`text-sm font-medium ${
                      isDark ? 'text-gray-300' : 'text-slate-700'
                    }`}
                  >
                    Senha
                  </label>
                  <button
                    type="button"
                    onClick={onNavigateToForgotPassword}
                    className="text-xs font-semibold text-blue-500 transition hover:text-blue-400"
                  >
                    Esqueceu a senha?
                  </button>
                </div>
                <input
                  id="login-password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Digite sua senha"
                  required
                  className={`w-full rounded-xl border px-4 py-3.5 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 ${
                    isDark
                      ? 'border-gray-700 bg-[#0d1016] text-white placeholder:text-gray-600'
                      : 'border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400'
                  }`}
                />
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-blue-600 py-3.5 font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-500 focus-visible:outline-blue-400"
              >
                Entrar na plataforma
              </button>
            </form>

            <div
              className={`my-6 border-t ${
                isDark ? 'border-gray-800' : 'border-slate-100'
              }`}
            />
            <p
              className={`text-center text-sm ${
                isDark ? 'text-gray-400' : 'text-slate-600'
              }`}
            >
              Ainda não tem uma conta?
            </p>
            <button
              type="button"
              onClick={onNavigateToRegister}
              className={`mt-3 w-full rounded-xl border py-3 font-semibold transition ${
                isDark
                  ? 'border-gray-700 text-gray-200 hover:border-blue-500 hover:bg-blue-500/5'
                  : 'border-slate-200 text-slate-700 hover:border-blue-400 hover:bg-blue-50'
              }`}
            >
              Criar conta gratuita
            </button>

            <button
              type="button"
              onClick={() => {
                setTeacherEmail('');
                setTeacherPassword('');
                setIsTeacherModalOpen(true);
              }}
              className={`mt-3 w-full rounded-xl border py-3 font-semibold transition ${
                isDark
                  ? 'border-amber-500/30 bg-amber-500/10 text-amber-400 hover:border-amber-500 hover:bg-amber-500/20'
                  : 'border-amber-300 bg-amber-50 text-amber-700 hover:border-amber-400 hover:bg-amber-100'
              }`}
            >
              Entrar como Professor
            </button>
          </div>

          <p
            className={`mt-5 text-center text-xs ${
              isDark ? 'text-gray-600' : 'text-slate-400'
            }`}
          >
            PRISMA Aprendizado · Educação para o futuro
          </p>
        </section>
      </main>

      {isTeacherModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4">
          <div
            className={`w-full max-w-md rounded-2xl border p-6 shadow-2xl ${
              isDark
                ? 'border-gray-800 bg-[#171b23] text-white'
                : 'border-slate-200 bg-white text-slate-900'
            }`}
          >
            <div className="mb-5">
              <p className="text-xs font-bold uppercase tracking-wider text-amber-400">
                Acesso Docente
              </p>
              <h3 className="mt-1 text-2xl font-bold">
                Entrar como Professor
              </h3>
              <p
                className={`mt-1 text-sm ${
                  isDark ? 'text-gray-400' : 'text-slate-500'
                }`}
              >
                Informe o e-mail e a senha da sua conta de professor.
              </p>
            </div>

            <form onSubmit={handleTeacherSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="teacher-email"
                  className={`mb-1.5 block text-sm font-medium ${
                    isDark ? 'text-gray-300' : 'text-slate-700'
                  }`}
                >
                  E-mail do professor
                </label>
                <input
                  id="teacher-email"
                  type="email"
                  autoComplete="email"
                  value={teacherEmail}
                  onChange={(e) => setTeacherEmail(e.target.value)}
                  placeholder="professor@prisma.com"
                  required
                  className={`w-full rounded-xl border px-4 py-3 outline-none transition focus:border-amber-500 focus:ring-4 focus:ring-amber-500/10 ${
                    isDark
                      ? 'border-gray-700 bg-[#0d1016] text-white placeholder:text-gray-600'
                      : 'border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400'
                  }`}
                />
              </div>

              <div>
                <label
                  htmlFor="teacher-password"
                  className={`mb-1.5 block text-sm font-medium ${
                    isDark ? 'text-gray-300' : 'text-slate-700'
                  }`}
                >
                  Senha
                </label>
                <input
                  id="teacher-password"
                  type="password"
                  autoComplete="current-password"
                  value={teacherPassword}
                  onChange={(e) => setTeacherPassword(e.target.value)}
                  placeholder="Digite sua senha"
                  required
                  className={`w-full rounded-xl border px-4 py-3 outline-none transition focus:border-amber-500 focus:ring-4 focus:ring-amber-500/10 ${
                    isDark
                      ? 'border-gray-700 bg-[#0d1016] text-white placeholder:text-gray-600'
                      : 'border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400'
                  }`}
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  disabled={isSubmittingTeacher}
                  onClick={() => setIsTeacherModalOpen(false)}
                  className={`rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                    isDark
                      ? 'border-gray-700 text-gray-300 hover:bg-gray-800'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingTeacher}
                  className="rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-amber-400 disabled:opacity-60"
                >
                  {isSubmittingTeacher ? 'Entrando...' : 'Entrar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}