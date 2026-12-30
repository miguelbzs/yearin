-- yearin: objetivos, apuntes y reparaciones. Cada persona solo ve lo suyo.
create table public.objetivos (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  anio int not null check (anio between 2020 and 2200),
  tipo text not null check (tipo in ('habito', 'meta')),
  titulo text not null check (char_length(titulo) between 1 and 80),
  categoria text not null check (char_length(categoria) <= 30),
  ritmo text check (ritmo in ('dia', 'semana', 'mes')),
  versiones jsonb not null default '[]',
  meta_total numeric check (meta_total > 0),
  unidad text check (char_length(unidad) <= 20),
  inicio date not null,
  orden double precision not null default 0,
  borrado boolean not null default false,
  actualizado timestamptz not null,
  guardado timestamptz not null default clock_timestamp(),
  unique (id, user_id),
  check ((tipo = 'habito' and ritmo is not null) or (tipo = 'meta' and meta_total is not null))
);
create table public.apuntes (
  objetivo_id uuid not null,
  user_id uuid not null default auth.uid(),
  fecha date not null,
  valor numeric not null check (valor >= 0),
  borrado boolean not null default false,
  actualizado timestamptz not null,
  guardado timestamptz not null default clock_timestamp(),
  primary key (objetivo_id, fecha),
  foreign key (objetivo_id, user_id) references public.objetivos (id, user_id) on delete cascade
);
create table public.reparaciones (
  objetivo_id uuid not null,
  user_id uuid not null default auth.uid(),
  periodo date not null,
  hecha date not null,
  coste int not null check (coste between 1 and 2),
  borrado boolean not null default false,
  actualizado timestamptz not null,
  guardado timestamptz not null default clock_timestamp(),
  primary key (objetivo_id, periodo),
  foreign key (objetivo_id, user_id) references public.objetivos (id, user_id) on delete cascade
);
create index objetivos_cambios on public.objetivos (user_id, guardado);
create index apuntes_cambios on public.apuntes (user_id, guardado);
create index apuntes_objetivo on public.apuntes (objetivo_id, user_id);
create index reparaciones_cambios on public.reparaciones (user_id, guardado);
create index reparaciones_objetivo on public.reparaciones (objetivo_id, user_id);

-- Gana siempre el cambio más reciente: un móvil que vuelve de estar sin conexión no pisa lo nuevo.
create function public.sellar() returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and new.actualizado < old.actualizado then return old; end if;
  new.guardado := clock_timestamp();
  return new;
end $$;
create trigger sellar before insert or update on public.objetivos for each row execute function public.sellar();
create trigger sellar before insert or update on public.apuntes for each row execute function public.sellar();
create trigger sellar before insert or update on public.reparaciones for each row execute function public.sellar();

alter table public.objetivos enable row level security;
alter table public.apuntes enable row level security;
alter table public.reparaciones enable row level security;
create policy propios on public.objetivos for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy propios on public.apuntes for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy propios on public.reparaciones for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

revoke all on public.objetivos, public.apuntes, public.reparaciones from anon, authenticated;
grant select, insert, update, delete on public.objetivos, public.apuntes, public.reparaciones to authenticated;

-- Borrar la propia cuenta se lleva todos sus datos.
create function public.borrar_cuenta() returns void language sql security definer set search_path = '' as $$
  delete from auth.users where id = (select auth.uid());
$$;
revoke all on function public.borrar_cuenta() from public, anon;
grant execute on function public.borrar_cuenta() to authenticated;
revoke all on function public.sellar() from public, anon, authenticated;
