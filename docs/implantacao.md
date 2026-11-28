# PRISMA Aprendizado — implantação e apresentação

## O que já está implementado no repositório

- Interface React/Vite com Tailwind compilado no projeto, sem depender de CDN.
- Catálogo exibe os cursos e seus preços; cursos gratuitos continuam acessíveis.
- Cursos pagos exibem checkout do Mercado Pago e só liberam módulos/aulas após confirmação do pagamento.
- Materiais de aula podem ser enviados ao Cloudflare R2 pelo professor responsável. O download passa pela API e exige uma sessão autenticada.
- Na criação/edição da aula, o professor pode escolher uma URL ou enviar um vídeo ao R2; a reprodução usa links assinados temporários e suporta busca no vídeo.
- Migração SQL cria preços, matrículas, anexos e políticas de acesso. A proteção de leitura também é aplicada no Supabase, não apenas escondida na interface.
- O Worker confirma pagamentos aprovados consultando a API do Mercado Pago e validando a assinatura do webhook antes de registrar a matrícula.

## Arquitetura

```text
Aplicação React/Vite ── sessão Supabase ──> Worker Cloudflare
        │                                      ├── bucket privado Cloudflare R2
        └── dados e matrícula <── Supabase <───┘
                                  ▲
Mercado Pago ── webhook assinado ─┘
```

O navegador nunca recebe a chave de serviço do Supabase nem o token do Mercado Pago. O bucket R2 não precisa ser público.

## 1. Rodar e validar localmente

Requisitos: Node.js LTS e npm.

```powershell
npm install
npm run dev
npm run build
```

O projeto mantém a configuração Supabase de desenvolvimento existente como fallback. Para conectar o seu ambiente, copie `.env.example` para `.env.local` e informe `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` (chave publicável). Não use a chave `service_role` no frontend.

## 2. Aplicar a migração Supabase

1. Faça backup do banco antes de alterar tabelas.
2. No Supabase, abra **SQL Editor** e aplique o conteúdo de `supabase/migrations/202611240001_prisma_uploads_and_payments.sql`.
3. Confirme que `courses.price_cents`, `enrollments` e `lesson_attachments` existem.
4. Teste com contas separadas de professor, aluno e administrador: cursos gratuitos, curso pago não matriculado, matrícula confirmada e upload/download.

A migração parte do esquema que o aplicativo já utiliza: `courses`, `modules`, `lessons`, `profiles`, `auth.users`, `courses.teacher_id`, `modules.course_id`, `lessons.module_id` e `profiles.role`. Revise essas relações no seu projeto Supabase antes de aplicar. O SQL restringe módulos e aulas a cursos gratuitos, matrículas confirmadas, professores responsáveis e administradores; mantenha RLS habilitado.

## 3. Configurar e publicar a API Cloudflare

1. Crie uma conta Cloudflare e instale/execute Wrangler.
2. Crie o bucket privado referenciado em `workers/prisma-api/wrangler.toml`:

   ```powershell
   npx wrangler r2 bucket create prisma-lesson-files
   ```

3. Na pasta `workers/prisma-api`, configure no ambiente do Worker:

   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (**secret**; nunca publicar ou colocar no frontend)
   - `MERCADOPAGO_ACCESS_TOKEN` (**secret**)
   - `MERCADOPAGO_WEBHOOK_SECRET` (**secret**, obtido na configuração de notificações do Mercado Pago)
   - `MEDIA_SIGNING_SECRET` (**secret aleatório**, usado para assinar links temporários de reprodução de vídeo)
   - `PRISMA_API_URL` (URL pública final do Worker)
   - `PRISMA_APP_URL` (URL pública final do site)
   - `CORS_ORIGINS` (origens exatas permitidas, separadas por vírgula; inclua localhost somente durante desenvolvimento)

   Use `npx wrangler secret put NOME_DA_VARIAVEL` para valores sigilosos. Configure as variáveis restantes com Wrangler e não as inclua no Git.
4. Publique a API:

   ```powershell
   npx wrangler deploy
   ```

5. Configure `VITE_PRISMA_API_URL` em `.env.local` para desenvolvimento ou nas variáveis de build da hospedagem do frontend. O exemplo está em `.env.example`.
6. No painel do Mercado Pago, configure a URL de notificação como `https://<worker>/api/webhooks/mercadopago` e copie o segredo de assinatura para o Worker.
7. Teste primeiro com credenciais/conta de teste do Mercado Pago. Só depois habilite credenciais de produção.

Limite de envio atual: 25 MB por arquivo; formatos aceitos: documentos comuns, imagens, áudio, vídeo e ZIP. Vídeos de aula aceitam MP4, WebM, OGG, MOV ou M4V. O servidor valida extensão, tamanho, sessão e propriedade do curso. Links de reprodução assinados expiram após uma hora.

## 4. Publicar o site para apresentação

1. Envie o repositório para GitHub sem arquivos `.env` ou chaves privadas.
2. Crie um projeto no Cloudflare Pages (ou hospedagem estática equivalente) ligado ao repositório.
3. Configure build `npm run build` e diretório de saída `dist`.
4. Defina `VITE_PRISMA_API_URL` nas variáveis de build e publique.
5. Atualize `CORS_ORIGINS` no Worker com a origem definitiva do site e publique novamente.
6. Faça o roteiro de teste em janela anônima e em dispositivos diferentes, incluindo cadastro/login, fluxo de compra de teste, retorno do webhook, matrícula, aula e materiais.

## Estado da entrega e limites externos

O código e as instruções de implantação estão preparados, mas esta sessão não tem acesso às contas Cloudflare, Supabase, Mercado Pago ou hospedagem do grupo. Portanto, não foi possível aplicar a migração num banco remoto, criar recursos reais, validar uma transação externa nem publicar um endereço acessível pela internet. Esses passos exigem acesso do responsável às contas e credenciais. A publicação online deve ser feita e conferida antes da apresentação.
