alter table public.courses
  add column if not exists price_cents integer not null default 0
  check (price_cents >= 0);

create table if not exists public.enrollments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references auth.users(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  provider text not null default 'mercadopago',
  external_payment_id text unique,
  created_at timestamptz not null default now(),
  unique (student_id, course_id)
);

create table if not exists public.lesson_attachments (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  object_key text not null unique,
  file_name text not null,
  content_type text not null,
  size_bytes integer not null check (size_bytes > 0 and size_bytes <= 26214400),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists enrollments_student_course_idx
  on public.enrollments (student_id, course_id);

create index if not exists lesson_attachments_lesson_idx
  on public.lesson_attachments (lesson_id, created_at);

create or replace function public.prisma_can_access_course(target_course_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.courses c
    left join public.enrollments e
      on e.course_id = c.id and e.student_id = auth.uid()
    left join public.profiles p
      on p.id = auth.uid()
    where c.id = target_course_id
      and (
        c.teacher_id = auth.uid()
        or coalesce(p.role, '') = 'admin'
        or coalesce(c.price_cents, 0) = 0
        or e.id is not null
      )
  );
$$;

create or replace function public.prisma_can_manage_course(target_course_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.courses c
    left join public.profiles p
      on p.id = auth.uid()
    where c.id = target_course_id
      and (c.teacher_id = auth.uid() or coalesce(p.role, '') = 'admin')
  );
$$;

create or replace function public.prisma_can_manage_module(target_module_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.modules m
    where m.id = target_module_id
      and public.prisma_can_manage_course(m.course_id)
  );
$$;

alter table public.enrollments enable row level security;
alter table public.lesson_attachments enable row level security;

drop policy if exists prisma_enrollments_read_own on public.enrollments;
create policy prisma_enrollments_read_own
  on public.enrollments for select to authenticated
  using (student_id = auth.uid());

drop policy if exists prisma_attachments_read_accessible on public.lesson_attachments;
create policy prisma_attachments_read_accessible
  on public.lesson_attachments for select to authenticated
  using (
    exists (
      select 1
      from public.lessons l
      join public.modules m on m.id = l.module_id
      where l.id = lesson_id
        and public.prisma_can_access_course(m.course_id)
    )
  );

drop policy if exists prisma_attachments_add_owned on public.lesson_attachments;
create policy prisma_attachments_add_owned
  on public.lesson_attachments for insert to authenticated
  with check (
    created_by = auth.uid()
    and exists (
      select 1
      from public.lessons l
      join public.modules m on m.id = l.module_id
      where l.id = lesson_id
        and public.prisma_can_manage_course(m.course_id)
    )
  );

drop policy if exists prisma_attachments_delete_owned on public.lesson_attachments;
create policy prisma_attachments_delete_owned
  on public.lesson_attachments for delete to authenticated
  using (
    exists (
      select 1
      from public.lessons l
      join public.modules m on m.id = l.module_id
      where l.id = lesson_id
        and public.prisma_can_manage_course(m.course_id)
    )
  );

alter table public.modules enable row level security;
alter table public.lessons enable row level security;

drop policy if exists prisma_modules_read_accessible on public.modules;
create policy prisma_modules_read_accessible
  on public.modules for select to authenticated
  using (public.prisma_can_access_course(course_id));

drop policy if exists prisma_modules_access_guard on public.modules;
create policy prisma_modules_access_guard
  on public.modules as restrictive for select to authenticated
  using (public.prisma_can_access_course(course_id));

drop policy if exists prisma_modules_add_owned on public.modules;
create policy prisma_modules_add_owned
  on public.modules for insert to authenticated
  with check (public.prisma_can_manage_course(course_id));

drop policy if exists prisma_modules_update_owned on public.modules;
create policy prisma_modules_update_owned
  on public.modules for update to authenticated
  using (public.prisma_can_manage_course(course_id))
  with check (public.prisma_can_manage_course(course_id));

drop policy if exists prisma_modules_delete_owned on public.modules;
create policy prisma_modules_delete_owned
  on public.modules for delete to authenticated
  using (public.prisma_can_manage_course(course_id));

drop policy if exists prisma_lessons_read_accessible on public.lessons;
create policy prisma_lessons_read_accessible
  on public.lessons for select to authenticated
  using (
    exists (
      select 1 from public.modules m
      where m.id = module_id
        and public.prisma_can_access_course(m.course_id)
    )
  );

drop policy if exists prisma_lessons_access_guard on public.lessons;
create policy prisma_lessons_access_guard
  on public.lessons as restrictive for select to authenticated
  using (
    exists (
      select 1 from public.modules m
      where m.id = module_id
        and public.prisma_can_access_course(m.course_id)
    )
  );

drop policy if exists prisma_lessons_add_owned on public.lessons;
create policy prisma_lessons_add_owned
  on public.lessons for insert to authenticated
  with check (public.prisma_can_manage_module(module_id));

drop policy if exists prisma_lessons_update_owned on public.lessons;
create policy prisma_lessons_update_owned
  on public.lessons for update to authenticated
  using (public.prisma_can_manage_module(module_id))
  with check (public.prisma_can_manage_module(module_id));

drop policy if exists prisma_lessons_delete_owned on public.lessons;
create policy prisma_lessons_delete_owned
  on public.lessons for delete to authenticated
  using (public.prisma_can_manage_module(module_id));

revoke select on public.modules, public.lessons from anon;
grant select, insert, update, delete on public.modules, public.lessons to authenticated;
grant select on public.enrollments, public.lesson_attachments to authenticated;
grant insert, delete on public.lesson_attachments to authenticated;
