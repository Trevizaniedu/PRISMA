import { supabase } from './supabase';

export interface LessonAttachment {
  id: string;
  lesson_id: string;
  file_name: string;
  content_type: string;
  size_bytes: number;
  created_at: string;
}

function getApiUrl() {
  const apiUrl = import.meta.env.VITE_PRISMA_API_URL;
  if (!apiUrl) {
    throw new Error(
      'O serviço de arquivos e pagamentos ainda não está configurado. Defina VITE_PRISMA_API_URL.'
    );
  }
  return apiUrl.replace(/\/$/, '');
}

async function getAccessToken() {
  const { data, error } = await supabase.auth.getSession();
  if (error || !data.session) {
    throw new Error('Faça login novamente para continuar.');
  }
  return data.session.access_token;
}

export async function uploadLessonAttachment(
  moduleId: string,
  lessonId: string,
  file: File
) {
  const token = await getAccessToken();
  const form = new FormData();
  form.append('module_id', moduleId);
  form.append('lesson_id', lessonId);
  form.append('file', file);

  const response = await fetch(`${getApiUrl()}/api/uploads`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });
  const payload = await response.json();

  if (!response.ok) {
    throw new Error(payload.error || 'Não foi possível enviar o arquivo.');
  }

  return payload.attachment as LessonAttachment;
}

export async function downloadLessonAttachment(
  attachment: Pick<LessonAttachment, 'id' | 'file_name'>
) {
  const token = await getAccessToken();
  const response = await fetch(
    `${getApiUrl()}/api/attachments/${encodeURIComponent(attachment.id)}`,
    { headers: { Authorization: `Bearer ${token}` } }
  );

  if (!response.ok) {
    const payload = await response.json();
    throw new Error(payload.error || 'Não foi possível baixar o arquivo.');
  }

  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = attachment.file_name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}

export async function createLessonVideoPlaybackUrl(
  attachmentId: string
) {
  const token = await getAccessToken();
  const response = await fetch(
    `${getApiUrl()}/api/lesson-videos/${encodeURIComponent(attachmentId)}/playback`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  const payload = await response.json();

  if (!response.ok) {
    throw new Error(payload.error || 'Não foi possível carregar o vídeo.');
  }
  if (typeof payload.video_url !== 'string') {
    throw new Error('O servidor não retornou o endereço do vídeo.');
  }

  return payload.video_url as string;
}

export async function deleteLessonAttachment(attachmentId: string) {
  const token = await getAccessToken();
  const response = await fetch(
    `${getApiUrl()}/api/attachments/${encodeURIComponent(attachmentId)}`,
    {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  const payload = await response.json();

  if (!response.ok) {
    throw new Error(payload.error || 'Não foi possível remover o arquivo.');
  }
}

export async function createCourseCheckout(courseId: string) {
  const token = await getAccessToken();
  const response = await fetch(`${getApiUrl()}/api/checkout`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ course_id: courseId }),
  });
  const payload = await response.json();

  if (!response.ok) {
    throw new Error(payload.error || 'Não foi possível iniciar o pagamento.');
  }

  if (typeof payload.checkout_url !== 'string') {
    throw new Error('O provedor de pagamentos não retornou o link de checkout.');
  }

  return payload.checkout_url as string;
}
