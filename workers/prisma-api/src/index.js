const MAX_FILE_SIZE = 25 * 1024 * 1024;
const allowedExtensions = new Set([
  'csv',
  'doc',
  'docx',
  'jpeg',
  'jpg',
  'mp3',
  'mp4',
  'm4v',
  'mov',
  'ogg',
  'pdf',
  'png',
  'ppt',
  'pptx',
  'txt',
  'webp',
  'webm',
  'xls',
  'xlsx',
  'zip',
]);
const videoContentTypes = new Map([
  ['mp4', 'video/mp4'],
  ['m4v', 'video/mp4'],
  ['mov', 'video/quicktime'],
  ['ogg', 'video/ogg'],
  ['webm', 'video/webm'],
]);

function json(body, status, headers) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...headers,
    },
  });
}

function corsHeaders(request, env) {
  const origin = request.headers.get('Origin');
  const allowedOrigins = (env.CORS_ORIGINS || '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);

  if (!origin || !allowedOrigins.includes(origin)) {
    return null;
  }

  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'DELETE, GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

async function supabaseRequest(env, path, token, options = {}, service = false) {
  const key = service
    ? env.SUPABASE_SERVICE_ROLE_KEY
    : env.SUPABASE_ANON_KEY;

  if (!env.SUPABASE_URL || !key) {
    throw new Error('Configuração do Supabase ausente no Worker.');
  }

  const response = await fetch(`${env.SUPABASE_URL}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: key,
      Authorization: `Bearer ${service ? key : token}`,
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {}),
    },
  });

  if (!response.ok) {
    throw new Error(`Supabase respondeu ${response.status}.`);
  }

  if (response.status === 204) {
    return null;
  }

  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

async function authenticatedUser(request, env) {
  const token = request.headers.get('Authorization')?.replace(/^Bearer\s+/i, '');
  if (!token) {
    return null;
  }

  const response = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, {
    headers: {
      apikey: env.SUPABASE_ANON_KEY,
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    return null;
  }

  return { token, user: await response.json() };
}

async function courseForModule(env, token, moduleId) {
  const modules = await supabaseRequest(
    env,
    `modules?select=id,course_id&id=eq.${encodeURIComponent(moduleId)}&limit=1`,
    token
  );
  const module = modules?.[0];
  if (!module) {
    return null;
  }

  const courses = await supabaseRequest(
    env,
    `courses?select=id,teacher_id&id=eq.${encodeURIComponent(module.course_id)}&limit=1`,
    token
  );
  return courses?.[0] ? { module, course: courses[0] } : null;
}

async function ensureCourseManager(env, token, userId, course) {
  if (course.teacher_id === userId) {
    return true;
  }

  const profiles = await supabaseRequest(
    env,
    `profiles?select=role&id=eq.${encodeURIComponent(userId)}&limit=1`,
    token
  );
  return profiles?.[0]?.role === 'admin';
}

function safeFileName(name) {
  const normalized = name.normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
  return normalized.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-120) || 'material';
}

function encodeBase64Url(value) {
  const bytes = new TextEncoder().encode(value);
  let binary = '';
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function decodeBase64Url(value) {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='));
  const bytes = Uint8Array.from(binary, (character) =>
    character.charCodeAt(0)
  );
  return new TextDecoder().decode(bytes);
}

async function signVideoPayload(payload, secret) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign(
    'HMAC',
    key,
    new TextEncoder().encode(payload)
  );
  return encodeBase64Url(
    String.fromCharCode(...new Uint8Array(signature))
  );
}

async function uploadAttachment(request, env, token, user) {
  const declaredLength = Number(request.headers.get('Content-Length') || 0);
  if (declaredLength > MAX_FILE_SIZE + 1024 * 1024) {
    return json({ error: 'O arquivo deve ter até 25 MB.' }, 413);
  }

  const form = await request.formData();
  const moduleId = form.get('module_id');
  const lessonId = form.get('lesson_id');
  const file = form.get('file');

  if (
    typeof moduleId !== 'string' ||
    typeof lessonId !== 'string' ||
    !file ||
    typeof file.arrayBuffer !== 'function'
  ) {
    return json({ error: 'Informe o módulo, a aula e um arquivo.' }, 400);
  }

  if (file.size < 1 || file.size > MAX_FILE_SIZE) {
    return json({ error: 'O arquivo deve ter até 25 MB.' }, 413);
  }

  const extension = file.name.split('.').pop()?.toLowerCase();
  if (!extension || !allowedExtensions.has(extension)) {
    return json({ error: 'Formato de arquivo não permitido.' }, 415);
  }

  const expectedVideoType = videoContentTypes.get(extension);
  if (
    file.type.startsWith('video/') &&
    !expectedVideoType
  ) {
    return json({ error: 'Formato de vídeo não permitido.' }, 415);
  }
  if (
    expectedVideoType &&
    file.type.startsWith('video/') &&
    file.type !== expectedVideoType &&
    !(extension === 'm4v' && file.type === 'video/x-m4v')
  ) {
    return json({ error: 'O formato do vídeo não corresponde ao arquivo.' }, 415);
  }

  const context = await courseForModule(env, token, moduleId);
  if (!context || context.module.id !== moduleId) {
    return json({ error: 'Módulo não encontrado.' }, 404);
  }

  const lessons = await supabaseRequest(
    env,
    `lessons?select=id,module_id&id=eq.${encodeURIComponent(lessonId)}&limit=1`,
    token
  );
  if (!lessons?.[0] || lessons[0].module_id !== moduleId) {
    return json({ error: 'A aula não pertence a este módulo.' }, 400);
  }

  if (!(await ensureCourseManager(env, token, user.id, context.course))) {
    return json({ error: 'Somente o professor do curso pode enviar materiais.' }, 403);
  }

  const key = `lessons/${context.course.id}/${moduleId}/${crypto.randomUUID()}-${safeFileName(file.name)}`;
  const contentType =
    expectedVideoType || file.type || 'application/octet-stream';

  await env.LESSON_FILES.put(key, await file.arrayBuffer(), {
    httpMetadata: { contentType },
  });

  let inserted;
  try {
    inserted = await supabaseRequest(
      env,
      'lesson_attachments',
      token,
      {
        method: 'POST',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify({
          lesson_id: lessonId,
          object_key: key,
          file_name: file.name.slice(0, 255),
          content_type: contentType,
          size_bytes: file.size,
          created_by: user.id,
        }),
      }
    );
  } catch (error) {
    await env.LESSON_FILES.delete(key);
    throw error;
  }

  return json({ attachment: inserted?.[0] }, 201);
}

async function createVideoPlaybackUrl(env, token, attachmentId) {
  if (!env.MEDIA_SIGNING_SECRET || !env.PRISMA_API_URL) {
    return json({ error: 'A reprodução de vídeos não está configurada no servidor.' }, 503);
  }

  const rows = await supabaseRequest(
    env,
    `lesson_attachments?select=id,object_key,content_type&id=eq.${encodeURIComponent(attachmentId)}&limit=1`,
    token
  );
  const attachment = rows?.[0];
  if (
    !attachment ||
    ![...videoContentTypes.values()].includes(attachment.content_type)
  ) {
    return json({ error: 'Vídeo não encontrado ou sem acesso.' }, 404);
  }

  const expiresAt = Math.floor(Date.now() / 1000) + 60 * 60;
  const payload = encodeBase64Url(
    JSON.stringify({
      key: attachment.object_key,
      contentType: attachment.content_type,
      expiresAt,
    })
  );
  const signature = await signVideoPayload(
    payload,
    env.MEDIA_SIGNING_SECRET
  );
  const tokenValue = `${payload}.${signature}`;
  const videoUrl = new URL('/api/video-stream', env.PRISMA_API_URL);
  videoUrl.searchParams.set('token', tokenValue);

  return json({ video_url: videoUrl.toString() }, 200);
}

async function streamVideo(request, env) {
  if (!env.MEDIA_SIGNING_SECRET) {
    return new Response('Video playback is not configured.', { status: 503 });
  }

  const token = new URL(request.url).searchParams.get('token') || '';
  const [payload, signature] = token.split('.');
  if (!payload || !signature) {
    return new Response('Invalid playback token.', { status: 401 });
  }

  const expectedSignature = await signVideoPayload(
    payload,
    env.MEDIA_SIGNING_SECRET
  );
  if (!constantTimeEqual(expectedSignature, signature)) {
    return new Response('Invalid playback token.', { status: 401 });
  }

  let claims;
  try {
    claims = JSON.parse(decodeBase64Url(payload));
  } catch {
    return new Response('Invalid playback token.', { status: 401 });
  }

  if (
    typeof claims.key !== 'string' ||
    !claims.key.startsWith('lessons/') ||
    ![...videoContentTypes.values()].includes(claims.contentType) ||
    !Number.isInteger(claims.expiresAt) ||
    claims.expiresAt <= Math.floor(Date.now() / 1000)
  ) {
    return new Response('Playback token expired or invalid.', { status: 401 });
  }

  const rangeHeader = request.headers.get('Range');
  let object;
  let status = 200;
  let contentRange;
  let contentLength;

  if (rangeHeader) {
    const head = await env.LESSON_FILES.head(claims.key);
    if (!head) {
      return new Response('Video not found.', { status: 404 });
    }

    const range = rangeHeader.match(/^bytes=(\d*)-(\d*)$/);
    if (!range || (!range[1] && !range[2])) {
      return new Response(null, {
        status: 416,
        headers: { 'Content-Range': `bytes */${head.size}` },
      });
    }

    let start;
    let end;
    if (!range[1]) {
      const suffixLength = Number(range[2]);
      start = Math.max(0, head.size - suffixLength);
      end = head.size - 1;
    } else {
      start = Number(range[1]);
      end = range[2] ? Math.min(Number(range[2]), head.size - 1) : head.size - 1;
    }

    if (
      !Number.isSafeInteger(start) ||
      !Number.isSafeInteger(end) ||
      start < 0 ||
      start >= head.size ||
      end < start
    ) {
      return new Response(null, {
        status: 416,
        headers: { 'Content-Range': `bytes */${head.size}` },
      });
    }

    contentLength = end - start + 1;
    contentRange = `bytes ${start}-${end}/${head.size}`;
    object = await env.LESSON_FILES.get(claims.key, {
      range: { offset: start, length: contentLength },
    });
    status = 206;
  } else {
    object = await env.LESSON_FILES.get(claims.key);
  }

  if (!object) {
    return new Response('Video not found.', { status: 404 });
  }

  const headers = new Headers({
    'Content-Type': claims.contentType,
    'Accept-Ranges': 'bytes',
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'private, max-age=60',
  });
  if (contentRange) {
    headers.set('Content-Range', contentRange);
  }
  headers.set(
    'Content-Length',
    String(contentLength ?? object.size)
  );
  return new Response(object.body, { status, headers });
}

async function downloadAttachment(request, env, token, attachmentId) {
  const rows = await supabaseRequest(
    env,
    `lesson_attachments?select=id,object_key,file_name,content_type&id=eq.${encodeURIComponent(attachmentId)}&limit=1`,
    token
  );
  const attachment = rows?.[0];
  if (!attachment) {
    return json({ error: 'Arquivo não encontrado ou sem acesso.' }, 404);
  }

  const object = await env.LESSON_FILES.get(attachment.object_key);
  if (!object) {
    return json({ error: 'O arquivo não está disponível no armazenamento.' }, 404);
  }

  const filename = safeFileName(attachment.file_name);
  const headers = new Headers({
    'Content-Type': attachment.content_type || 'application/octet-stream',
    'Content-Disposition': `attachment; filename="${filename}"; filename*=UTF-8''${encodeURIComponent(attachment.file_name)}`,
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'private, no-store',
  });
  object.writeHttpMetadata(headers);
  headers.set('Content-Disposition', `attachment; filename="${filename}"; filename*=UTF-8''${encodeURIComponent(attachment.file_name)}`);
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Cache-Control', 'private, no-store');
  return new Response(object.body, { headers });
}

async function deleteAttachment(env, token, userId, attachmentId) {
  const rows = await supabaseRequest(
    env,
    `lesson_attachments?select=id,lesson_id,object_key&id=eq.${encodeURIComponent(attachmentId)}&limit=1`,
    token
  );
  const attachment = rows?.[0];
  if (!attachment) {
    return json({ error: 'Arquivo não encontrado ou sem acesso.' }, 404);
  }

  const lessons = await supabaseRequest(
    env,
    `lessons?select=id,module_id&id=eq.${encodeURIComponent(attachment.lesson_id)}&limit=1`,
    token
  );
  const context = lessons?.[0]
    ? await courseForModule(env, token, lessons[0].module_id)
    : null;
  if (
    !context ||
    !(await ensureCourseManager(env, token, userId, context.course))
  ) {
    return json({ error: 'Somente o professor do curso pode remover materiais.' }, 403);
  }

  await env.LESSON_FILES.delete(attachment.object_key);
  await supabaseRequest(
    env,
    `lesson_attachments?id=eq.${encodeURIComponent(attachmentId)}`,
    token,
    { method: 'DELETE' }
  );
  return json({ deleted: true }, 200);
}

async function startCheckout(request, env, token, user) {
  if (!env.MERCADOPAGO_ACCESS_TOKEN || !env.PRISMA_API_URL || !env.PRISMA_APP_URL) {
    return json({ error: 'Checkout ainda não configurado no servidor.' }, 503);
  }

  const { course_id: courseId } = await request.json();
  if (typeof courseId !== 'string' || !courseId) {
    return json({ error: 'Curso inválido.' }, 400);
  }

  const courses = await supabaseRequest(
    env,
    `courses?select=id,title,price_cents&id=eq.${encodeURIComponent(courseId)}&limit=1`,
    token
  );
  const course = courses?.[0];
  if (!course) {
    return json({ error: 'Curso não encontrado.' }, 404);
  }

  const priceCents = Number(course.price_cents || 0);
  if (!Number.isSafeInteger(priceCents) || priceCents <= 0) {
    return json({ error: 'Este curso não possui um preço válido.' }, 400);
  }

  const existing = await supabaseRequest(
    env,
    `enrollments?select=id&student_id=eq.${encodeURIComponent(user.id)}&course_id=eq.${encodeURIComponent(courseId)}&limit=1`,
    token
  );
  if (existing?.length) {
    return json({ error: 'Você já possui acesso a este curso.' }, 409);
  }

  const preference = {
    items: [{
      title: course.title,
      quantity: 1,
      unit_price: priceCents / 100,
      currency_id: 'BRL',
    }],
    external_reference: `${user.id}:${course.id}`,
    notification_url: `${env.PRISMA_API_URL.replace(/\/$/, '')}/api/webhooks/mercadopago`,
    back_urls: {
      success: `${env.PRISMA_APP_URL}?payment=success`,
      pending: `${env.PRISMA_APP_URL}?payment=pending`,
      failure: `${env.PRISMA_APP_URL}?payment=failure`,
    },
    auto_return: 'approved',
    payer: { email: user.email },
  };

  const response = await fetch('https://api.mercadopago.com/checkout/preferences', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.MERCADOPAGO_ACCESS_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(preference),
  });
  const result = await response.json();
  if (!response.ok || !result.init_point) {
    console.error(`Mercado Pago preference request failed (${response.status}).`);
    return json({ error: 'Não foi possível iniciar o pagamento. Tente novamente.' }, 502);
  }

  return json({ checkout_url: result.init_point }, 200);
}

function constantTimeEqual(left, right) {
  if (left.length !== right.length) return false;
  let difference = 0;
  for (let index = 0; index < left.length; index += 1) {
    difference |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return difference === 0;
}

async function validMercadoPagoSignature(request, paymentId, secret) {
  const signature = request.headers.get('x-signature') || '';
  const requestId = request.headers.get('x-request-id') || '';
  const parts = Object.fromEntries(
    signature.split(',').map((part) => {
      const [key, value] = part.trim().split('=');
      return [key, value];
    })
  );
  if (!parts.ts || !parts.v1 || !requestId || !paymentId) return false;

  const manifest = `id:${paymentId};request-id:${requestId};ts:${parts.ts};`;
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const digest = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(manifest));
  const expected = [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
  return constantTimeEqual(expected, parts.v1.toLowerCase());
}

async function processPaymentWebhook(request, env) {
  if (!env.MERCADOPAGO_ACCESS_TOKEN || !env.MERCADOPAGO_WEBHOOK_SECRET) {
    return json({ error: 'Webhook não configurado.' }, 503);
  }

  const payload = await request.json();
  const url = new URL(request.url);
  const paymentId = String(payload?.data?.id || url.searchParams.get('data.id') || '');
  if (!(await validMercadoPagoSignature(request, paymentId, env.MERCADOPAGO_WEBHOOK_SECRET))) {
    return json({ error: 'Assinatura do webhook inválida.' }, 401);
  }

  const paymentResponse = await fetch(
    `https://api.mercadopago.com/v1/payments/${encodeURIComponent(paymentId)}`,
    { headers: { Authorization: `Bearer ${env.MERCADOPAGO_ACCESS_TOKEN}` } }
  );
  if (!paymentResponse.ok) {
    return json({ error: 'Não foi possível validar o pagamento.' }, 502);
  }
  const payment = await paymentResponse.json();
  if (payment.status !== 'approved') {
    return json({ received: true }, 200);
  }

  const [studentId, courseId] = String(payment.external_reference || '').split(':');
  if (!studentId || !courseId || payment.currency_id !== 'BRL') {
    return json({ error: 'Referência de pagamento inválida.' }, 400);
  }

  const courses = await supabaseRequest(
    env,
    `courses?select=id,price_cents&id=eq.${encodeURIComponent(courseId)}&limit=1`,
    '',
    {},
    true
  );
  const course = courses?.[0];
  if (
    !course ||
    Math.round(Number(payment.transaction_amount) * 100) !== Number(course.price_cents)
  ) {
    return json({ error: 'O valor pago não corresponde ao curso.' }, 400);
  }

  const existing = await supabaseRequest(
    env,
    `enrollments?select=id&student_id=eq.${encodeURIComponent(studentId)}&course_id=eq.${encodeURIComponent(courseId)}&limit=1`,
    '',
    {},
    true
  );
  if (existing?.length) {
    return json({ received: true }, 200);
  }

  await supabaseRequest(
    env,
    'enrollments',
    '',
    {
      method: 'POST',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify({
        student_id: studentId,
        course_id: courseId,
        provider: 'mercadopago',
        external_payment_id: String(payment.id),
      }),
    },
    true
  );

  return json({ received: true }, 200);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const isPaymentWebhook =
      request.method === 'POST' &&
      url.pathname === '/api/webhooks/mercadopago';
    const isVideoStream =
      request.method === 'GET' &&
      url.pathname === '/api/video-stream';
    const videoPlaybackMatch = url.pathname.match(
      /^\/api\/lesson-videos\/([0-9a-f-]+)\/playback$/i
    );
    const cors = corsHeaders(request, env);
    if (
      !cors &&
      request.method !== 'OPTIONS' &&
      !isPaymentWebhook &&
      (!isVideoStream || request.headers.has('Origin'))
    ) {
      return json({ error: 'Origem não autorizada.' }, 403);
    }

    if (request.method === 'OPTIONS') {
      return cors
        ? new Response(null, { status: 204, headers: cors })
        : json({ error: 'Origem não autorizada.' }, 403);
    }

    try {
      if (isPaymentWebhook) {
        return await processPaymentWebhook(request, env);
      }

      if (isVideoStream) {
        const response = await streamVideo(request, env);
        if (cors) {
          Object.entries(cors).forEach(([key, value]) =>
            response.headers.set(key, value)
          );
        }
        return response;
      }

      const session = await authenticatedUser(request, env);
      if (!session) {
        return json({ error: 'Sessão inválida ou expirada.' }, 401, cors);
      }

      if (request.method === 'GET' && videoPlaybackMatch) {
        const response = await createVideoPlaybackUrl(
          env,
          session.token,
          videoPlaybackMatch[1]
        );
        const headers = new Headers(response.headers);
        if (cors) {
          Object.entries(cors).forEach(([key, value]) =>
            headers.set(key, value)
          );
        }
        return new Response(response.body, {
          status: response.status,
          headers,
        });
      }

      if (request.method === 'POST' && url.pathname === '/api/uploads') {
        return await uploadAttachment(request, env, session.token, session.user)
          .then((response) => {
            const headers = new Headers(response.headers);
            Object.entries(cors).forEach(([key, value]) => headers.set(key, value));
            return new Response(response.body, { status: response.status, headers });
          });
      }

      const attachmentMatch = url.pathname.match(/^\/api\/attachments\/([0-9a-f-]+)$/i);
      if (request.method === 'DELETE' && attachmentMatch) {
        const response = await deleteAttachment(
          env,
          session.token,
          session.user.id,
          attachmentMatch[1]
        );
        const headers = new Headers(response.headers);
        Object.entries(cors).forEach(([key, value]) => headers.set(key, value));
        return new Response(response.body, { status: response.status, headers });
      }

      if (request.method === 'GET' && attachmentMatch) {
        const response = await downloadAttachment(
          request,
          env,
          session.token,
          attachmentMatch[1]
        );
        const headers = new Headers(response.headers);
        Object.entries(cors).forEach(([key, value]) => headers.set(key, value));
        return new Response(response.body, { status: response.status, headers });
      }

      if (request.method === 'POST' && url.pathname === '/api/checkout') {
        const response = await startCheckout(request, env, session.token, session.user);
        const headers = new Headers(response.headers);
        Object.entries(cors).forEach(([key, value]) => headers.set(key, value));
        return new Response(response.body, { status: response.status, headers });
      }

      return json({ error: 'Rota não encontrada.' }, 404, cors);
    } catch (error) {
      console.error('PRISMA API error:', error);
      return json({ error: 'Não foi possível concluir a operação.' }, 500, cors);
    }
  },
};
