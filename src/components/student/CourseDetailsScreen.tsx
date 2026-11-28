import { useEffect, useState } from 'react';

import { supabase } from '../../lib/supabase';
import { createCourseCheckout } from '../../lib/platform';

interface CourseDetailsScreenProps {
  courseId: string;
  courseTitle: string;
  userId: string;
  onBack: () => void;
  onStartLesson: (moduleId: string) => void;
}

interface Module {
  id: string;
  course_id: string;
  title: string;
  description: string | null;
  order: number;
}

export function CourseDetailsScreen({
  courseId,
  courseTitle,
  userId,
  onBack,
  onStartLesson,
}: CourseDetailsScreenProps) {
  const [modules, setModules] = useState<Module[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [priceCents, setPriceCents] = useState(0);
  const [hasAccess, setHasAccess] = useState(false);
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');
  const [paymentNotice, setPaymentNotice] = useState('');

  useEffect(() => {
    const loadModules = async () => {
      if (!courseId) {
        setErrorMessage('Curso não identificado.');
        setLoading(false);
        return;
      }

      setLoading(true);
      setErrorMessage('');
      setCheckoutError('');
      setPaymentNotice('');

      const paymentStatus = new URLSearchParams(
        window.location.search
      ).get('payment');
      if (paymentStatus === 'success') {
        setPaymentNotice(
          'Pagamento recebido. O acesso será liberado assim que a confirmação do provedor chegar.'
        );
      } else if (paymentStatus === 'pending') {
        setPaymentNotice(
          'Seu pagamento está em análise. O acesso será liberado após a confirmação.'
        );
      } else if (paymentStatus === 'failure') {
        setPaymentNotice('O pagamento não foi concluído. Você pode tentar novamente.');
      }

      const { data: course, error: courseError } = await supabase
        .from('courses')
        .select('price_cents')
        .eq('id', courseId)
        .maybeSingle();

      if (courseError || !course) {
        setErrorMessage(
          courseError
            ? `Não foi possível carregar o curso: ${courseError.message}`
            : 'Curso não encontrado.'
        );
        setLoading(false);
        return;
      }

      const currentPrice = course.price_cents ?? 0;
      setPriceCents(currentPrice);

      if (currentPrice > 0) {
        const { data: enrollment, error: enrollmentError } =
          await supabase
            .from('enrollments')
            .select('id')
            .eq('student_id', userId)
            .eq('course_id', courseId)
            .maybeSingle();

        if (enrollmentError) {
          setErrorMessage(
            `Não foi possível verificar sua matrícula: ${enrollmentError.message}`
          );
          setLoading(false);
          return;
        }

        if (!enrollment) {
          setHasAccess(false);
          setModules([]);
          setLoading(false);
          return;
        }
      }

      setHasAccess(true);
      const { data, error } = await supabase
        .from('modules')
        .select(
          'id, course_id, title, description, order'
        )
        .eq('course_id', courseId)
        .order('order', {
          ascending: true,
        });

      if (error) {
        console.error(
          'Erro ao carregar módulos:',
          error
        );

        setErrorMessage(
          `Não foi possível carregar os módulos: ${error.message}`
        );

        setModules([]);
        setLoading(false);
        return;
      }

      setModules(data || []);
      setLoading(false);
    };

    loadModules();
  }, [courseId, userId]);

  const handleCheckout = async () => {
    setCheckoutError('');
    setIsCheckingOut(true);

    try {
      const checkoutUrl = await createCourseCheckout(courseId);
      window.location.assign(checkoutUrl);
    } catch (error) {
      setCheckoutError(
        error instanceof Error
          ? error.message
          : 'Não foi possível iniciar o pagamento.'
      );
      setIsCheckingOut(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0b0e13] text-white">
      <main className="max-w-5xl mx-auto px-6 py-8">

        <button
          onClick={onBack}
          className="text-blue-400 hover:text-blue-300 mb-6"
        >
          ← Voltar
        </button>

        <div className="bg-[#212127] rounded-2xl p-8">

          <h1 className="text-3xl font-bold mb-4">
            {courseTitle}
          </h1>

          {paymentNotice && (
            <div className="mb-6 rounded-xl border border-blue-500/30 bg-blue-500/10 p-4 text-blue-200">
              {paymentNotice}
            </div>
          )}

          {!loading && !errorMessage && !hasAccess && priceCents > 0 && (
            <section className="mb-8 rounded-2xl border border-blue-500/20 bg-gradient-to-br from-blue-600/15 to-transparent p-6">
              <p className="text-sm text-gray-400">Acesso completo ao curso</p>
              <p className="mt-2 text-3xl font-bold">
                {(priceCents / 100).toLocaleString('pt-BR', {
                  style: 'currency',
                  currency: 'BRL',
                })}
              </p>
              <p className="mt-2 text-sm text-gray-400">
                Pagamento seguro processado pelo Mercado Pago.
              </p>
              {checkoutError && (
                <p className="mt-4 rounded-lg border border-red-800 bg-red-900/20 p-3 text-sm text-red-300">
                  {checkoutError}
                </p>
              )}
              <button
                onClick={handleCheckout}
                disabled={isCheckingOut}
                className="mt-5 rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isCheckingOut ? 'Preparando pagamento...' : 'Comprar curso'}
              </button>
            </section>
          )}

          {hasAccess && priceCents > 0 && (
            <p className="mb-6 inline-flex rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-sm font-medium text-emerald-300">
              ✓ Matrícula confirmada
            </p>
          )}

          <p className="text-gray-400 mb-8">
            Aprenda os principais conceitos e desenvolva
            suas habilidades através das aulas do curso.
          </p>

          <h2 className="text-2xl font-bold mb-5">
            Conteúdo do curso
          </h2>

          {loading && (
            <div className="py-8 text-center">
              <p className="text-gray-400">
                Carregando módulos...
              </p>
            </div>
          )}

          {!loading && errorMessage && (
            <div className="bg-red-900/20 border border-red-800 rounded-xl p-6">
              <p className="text-red-400">
                {errorMessage}
              </p>
            </div>
          )}

          {!loading &&
            !errorMessage &&
            hasAccess &&
            modules.length === 0 && (
              <div className="bg-[#0b0e13] border border-gray-800 rounded-xl p-6 text-center">
                <h3 className="text-xl font-bold mb-2">
                  Nenhum módulo disponível
                </h3>

                <p className="text-gray-400">
                  Este curso ainda não possui módulos.
                </p>
              </div>
            )}

          {!loading &&
            !errorMessage &&
            hasAccess &&
            modules.length > 0 && (
              <div className="space-y-4">

                {modules.map((module) => (
                  <div
                    key={module.id}
                    className="bg-[#0b0e13] border border-gray-800 rounded-lg p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                  >
                    <div>
                      <p className="text-sm text-gray-500">
                        Módulo {module.order}
                      </p>

                      <h3 className="font-semibold text-lg">
                        {module.title}
                      </h3>

                      {module.description && (
                        <p className="text-gray-400 text-sm mt-2">
                          {module.description}
                        </p>
                      )}
                    </div>

                    <button
                      onClick={() =>
                        onStartLesson(module.id)
                      }
                      className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg"
                    >
                      Ver aula
                    </button>
                  </div>
                ))}

              </div>
            )}

        </div>
      </main>
    </div>
  );
}