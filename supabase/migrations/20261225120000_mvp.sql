-- Giftree MVP schema. Apply on Supabase. Eight tables.
-- Private columns: gifts.sender_display_name, gift_messages.body.
-- Browser roles cannot select those columns. Reveal goes through reveal_tree_gifts.

create extension if not exists pgcrypto;

create type public.occasion as enum (
  'birthday',
  'graduation',
  'matriculation',
  'friendship',
  'christmas',
  'valentines',
  'farewell',
  'end_of_semester',
  'congratulations',
  'custom'
);

create type public.theme as enum ('evergreen', 'sunrise', 'midnight');

create type public.reveal_mode as enum ('immediate', 'scheduled');

create type public.payment_status as enum (
  'unpaid',
  'pending',
  'successful',
  'failed',
  'refunded'
);

create type public.reveal_status as enum (
  'locked',
  'awaiting_schedule',
  'ready_to_reveal',
  'revealed'
);

create type public.gift_category as enum (
  'birthday',
  'friendship',
  'appreciation',
  'graduation',
  'achievement',
  'celebration',
  'mystery'
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name varchar(80) not null,
  terms_accepted_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.gift_spaces (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  title varchar(120) not null,
  recipient_name varchar(80) not null,
  occasion public.occasion not null,
  theme public.theme not null,
  reveal_mode public.reveal_mode not null,
  reveal_at timestamptz,
  slug varchar(80) not null unique,
  payment_status public.payment_status not null default 'unpaid',
  reveal_status public.reveal_status not null default 'locked',
  fee_acknowledged_at timestamptz not null,
  accepting_gifts boolean not null default true,
  is_blocked boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint gift_spaces_slug_chk check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  constraint gift_spaces_schedule_chk check (
    (reveal_mode = 'immediate' and reveal_at is null)
    or (reveal_mode = 'scheduled' and reveal_at is not null)
  )
);

create index gift_spaces_owner_id_idx on public.gift_spaces (owner_id);

create table public.gift_catalogue (
  id uuid primary key default gen_random_uuid(),
  name varchar(80) not null,
  category public.gift_category not null,
  description varchar(280) not null,
  artwork_path text not null,
  animation_path text,
  is_available boolean not null default true,
  display_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.gifts (
  id uuid primary key default gen_random_uuid(),
  gift_space_id uuid not null references public.gift_spaces (id) on delete cascade,
  catalogue_id uuid not null references public.gift_catalogue (id),
  sender_display_name varchar(80),
  is_anonymous boolean not null default false,
  client_request_id uuid not null,
  created_at timestamptz not null default now(),
  constraint gifts_sender_chk check (
    (is_anonymous and sender_display_name is null)
    or (not is_anonymous and sender_display_name is not null)
  )
);

create unique index gifts_idempotency_uidx
  on public.gifts (gift_space_id, client_request_id);

create index gifts_gift_space_id_idx on public.gifts (gift_space_id);

comment on column public.gifts.sender_display_name is
  'PRIVATE sender identity. Null when anonymous.';

create table public.gift_messages (
  id uuid primary key default gen_random_uuid(),
  gift_id uuid not null unique references public.gifts (id) on delete cascade,
  body varchar(1000) not null,
  created_at timestamptz not null default now()
);

comment on column public.gift_messages.body is
  'PRIVATE message text.';

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  gift_space_id uuid not null references public.gift_spaces (id) on delete cascade,
  owner_id uuid not null references public.profiles (id) on delete cascade,
  amount_kobo integer not null,
  currency varchar(3) not null default 'NGN',
  status public.payment_status not null,
  provider varchar(32) not null default 'paystack',
  provider_reference varchar(128) not null unique,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint payments_amount_chk check (amount_kobo = 50000 and currency = 'NGN')
);

create index payments_gift_space_id_idx on public.payments (gift_space_id);

create unique index payments_one_success_uidx
  on public.payments (gift_space_id)
  where status = 'successful';

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  gift_space_id uuid not null references public.gift_spaces (id) on delete cascade,
  gift_id uuid references public.gifts (id) on delete set null,
  reason varchar(80) not null,
  details varchar(1000),
  created_at timestamptz not null default now()
);

create index reports_gift_space_id_idx on public.reports (gift_space_id);

comment on column public.reports.details is
  'Must not copy a private message body.';

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles (id) on delete set null,
  action varchar(80) not null,
  entity_type varchar(40) not null,
  entity_id uuid not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index audit_logs_entity_idx
  on public.audit_logs (entity_type, entity_id);

comment on column public.audit_logs.metadata is
  'Must not contain message text or sender identity.';

create or replace function public.protect_gift_space_write()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if new.payment_status is distinct from 'unpaid'
      or new.reveal_status is distinct from 'locked'
      or new.is_blocked then
      raise exception 'new trees start unpaid and locked';
    end if;
    return new;
  end if;

  if new.owner_id is distinct from old.owner_id then
    raise exception 'owner cannot be reassigned';
  end if;

  if new.slug is distinct from old.slug then
    raise exception 'slug is fixed';
  end if;

  if current_setting('giftree.allow_status_write', true) is distinct from 'on' then
    if new.payment_status is distinct from old.payment_status
      or new.reveal_status is distinct from old.reveal_status
      or new.is_blocked is distinct from old.is_blocked then
      raise exception 'status changes are server-owned';
    end if;
  end if;

  if old.reveal_status = 'revealed'
    and (
      new.reveal_mode is distinct from old.reveal_mode
      or new.reveal_at is distinct from old.reveal_at
    ) then
    raise exception 'reveal schedule is fixed once gifts are revealed';
  end if;

  new.updated_at = now();
  return new;
end;
$$;

create trigger gift_spaces_protect
  before insert or update on public.gift_spaces
  for each row execute function public.protect_gift_space_write();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name, terms_accepted_at)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''), 'Owner'),
    now()
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.public_tree(p_slug text)
returns table (
  id uuid,
  title varchar,
  recipient_name varchar,
  occasion public.occasion,
  theme public.theme,
  slug varchar,
  gift_count integer,
  accepting_gifts boolean
)
language sql
security definer
set search_path = ''
as $$
  select
    space.id,
    space.title,
    space.recipient_name,
    space.occasion,
    space.theme,
    space.slug,
    (
      select count(*)::integer
      from public.gifts as gift
      where gift.gift_space_id = space.id
    ) as gift_count,
    space.accepting_gifts
  from public.gift_spaces as space
  where space.slug = p_slug
    and space.is_blocked = false;
$$;

create or replace function public.owner_tree(p_id uuid)
returns table (
  id uuid,
  title varchar,
  recipient_name varchar,
  occasion public.occasion,
  theme public.theme,
  slug varchar,
  reveal_mode public.reveal_mode,
  reveal_at timestamptz,
  payment_status public.payment_status,
  reveal_status public.reveal_status,
  gift_count integer,
  accepting_gifts boolean,
  is_blocked boolean
)
language sql
security definer
set search_path = ''
as $$
  select
    space.id,
    space.title,
    space.recipient_name,
    space.occasion,
    space.theme,
    space.slug,
    space.reveal_mode,
    space.reveal_at,
    space.payment_status,
    space.reveal_status,
    (
      select count(*)::integer
      from public.gifts as gift
      where gift.gift_space_id = space.id
    ) as gift_count,
    space.accepting_gifts,
    space.is_blocked
  from public.gift_spaces as space
  where space.id = p_id
    and space.owner_id = auth.uid();
$$;

create or replace function public.owner_trees()
returns table (
  id uuid,
  title varchar,
  recipient_name varchar,
  occasion public.occasion,
  theme public.theme,
  slug varchar,
  reveal_mode public.reveal_mode,
  reveal_at timestamptz,
  payment_status public.payment_status,
  reveal_status public.reveal_status,
  gift_count integer,
  accepting_gifts boolean,
  is_blocked boolean
)
language sql
security definer
set search_path = ''
as $$
  select
    space.id,
    space.title,
    space.recipient_name,
    space.occasion,
    space.theme,
    space.slug,
    space.reveal_mode,
    space.reveal_at,
    space.payment_status,
    space.reveal_status,
    (
      select count(*)::integer
      from public.gifts as gift
      where gift.gift_space_id = space.id
    ) as gift_count,
    space.accepting_gifts,
    space.is_blocked
  from public.gift_spaces as space
  where space.owner_id = auth.uid()
  order by space.created_at desc;
$$;

create or replace function public.submit_gift(
  p_gift_space_id uuid,
  p_catalogue_id uuid,
  p_sender_display_name text,
  p_is_anonymous boolean,
  p_body text,
  p_client_request_id uuid
)
returns table (gift_id uuid, created boolean)
language plpgsql
security definer
set search_path = ''
as $$
declare
  existing_id uuid;
  new_id uuid;
  clean_body text;
  clean_name text;
begin
  if p_client_request_id is null then
    raise exception 'client request id is required';
  end if;

  clean_body = trim(coalesce(p_body, ''));
  if char_length(clean_body) < 1 or char_length(clean_body) > 1000 then
    raise exception 'message length is invalid';
  end if;

  if p_is_anonymous then
    clean_name = null;
  else
    clean_name = trim(coalesce(p_sender_display_name, ''));
    if char_length(clean_name) < 1 or char_length(clean_name) > 80 then
      raise exception 'display name is invalid';
    end if;
  end if;

  if not exists (
    select 1
    from public.gift_spaces as space
    where space.id = p_gift_space_id
      and space.accepting_gifts
      and not space.is_blocked
  ) then
    raise exception 'tree is not accepting gifts' using errcode = 'P0002';
  end if;

  if not exists (
    select 1
    from public.gift_catalogue as item
    where item.id = p_catalogue_id
      and item.is_available
  ) then
    raise exception 'gift is unavailable';
  end if;

  select gift.id
  into existing_id
  from public.gifts as gift
  where gift.gift_space_id = p_gift_space_id
    and gift.client_request_id = p_client_request_id;

  if existing_id is not null then
    gift_id = existing_id;
    created = false;
    return next;
    return;
  end if;

  insert into public.gifts (
    gift_space_id,
    catalogue_id,
    sender_display_name,
    is_anonymous,
    client_request_id
  )
  values (
    p_gift_space_id,
    p_catalogue_id,
    clean_name,
    p_is_anonymous,
    p_client_request_id
  )
  returning id into new_id;

  insert into public.gift_messages (gift_id, body)
  values (new_id, clean_body);

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
  values (
    auth.uid(),
    'gift_submitted',
    'gifts',
    new_id,
    jsonb_build_object('gift_space_id', p_gift_space_id, 'anonymous', p_is_anonymous)
  );

  gift_id = new_id;
  created = true;
  return next;
end;
$$;

create or replace function public.reveal_tree_gifts(p_gift_space_id uuid)
returns table (
  gift_id uuid,
  sender_name text,
  is_anonymous boolean,
  catalogue_name text,
  body text,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  space_owner uuid;
  space_payment public.payment_status;
  space_mode public.reveal_mode;
  space_at timestamptz;
  space_blocked boolean;
begin
  select
    space.owner_id,
    space.payment_status,
    space.reveal_mode,
    space.reveal_at,
    space.is_blocked
  into space_owner, space_payment, space_mode, space_at, space_blocked
  from public.gift_spaces as space
  where space.id = p_gift_space_id;

  if space_owner is null or space_owner is distinct from auth.uid() then
    raise exception 'not found' using errcode = 'P0002';
  end if;

  if space_blocked or space_payment is distinct from 'successful' then
    raise exception 'not eligible' using errcode = '42501';
  end if;

  if space_mode = 'scheduled' and (space_at is null or space_at > now()) then
    raise exception 'not eligible' using errcode = '42501';
  end if;

  perform set_config('giftree.allow_status_write', 'on', true);

  update public.gift_spaces
  set reveal_status = 'revealed'
  where id = p_gift_space_id
    and reveal_status is distinct from 'revealed';

  return query
  select
    gift.id,
    case
      when gift.is_anonymous then 'Anonymous'
      else gift.sender_display_name
    end as sender_name,
    gift.is_anonymous,
    item.name,
    message.body,
    gift.created_at
  from public.gifts as gift
  join public.gift_messages as message on message.gift_id = gift.id
  join public.gift_catalogue as item on item.id = gift.catalogue_id
  where gift.gift_space_id = p_gift_space_id
  order by gift.created_at asc;
end;
$$;

create or replace function public.create_unlock_attempt(p_gift_space_id uuid)
returns table (
  reference text,
  status public.payment_status,
  already_unlocked boolean
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  existing_reference text;
  new_reference text;
begin
  if not exists (
    select 1
    from public.gift_spaces as space
    where space.id = p_gift_space_id
      and space.owner_id = auth.uid()
      and not space.is_blocked
  ) then
    raise exception 'not found' using errcode = 'P0002';
  end if;

  select payment.provider_reference
  into existing_reference
  from public.payments as payment
  where payment.gift_space_id = p_gift_space_id
    and payment.status = 'successful'
  limit 1;

  if existing_reference is not null then
    reference = existing_reference;
    status = 'successful';
    already_unlocked = true;
    return next;
    return;
  end if;

  new_reference = 'gt_' || replace(gen_random_uuid()::text, '-', '');

  perform set_config('giftree.allow_status_write', 'on', true);

  insert into public.payments (
    gift_space_id,
    owner_id,
    amount_kobo,
    currency,
    status,
    provider,
    provider_reference
  )
  values (
    p_gift_space_id,
    auth.uid(),
    50000,
    'NGN',
    'pending',
    'paystack',
    new_reference
  );

  update public.gift_spaces
  set payment_status = 'pending'
  where id = p_gift_space_id
    and payment_status is distinct from 'successful';

  reference = new_reference;
  status = 'pending';
  already_unlocked = false;
  return next;
end;
$$;

create or replace function public.mark_payment_failed(p_reference text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  space_id uuid;
begin
  select payment.gift_space_id
  into space_id
  from public.payments as payment
  where payment.provider_reference = p_reference
    and payment.owner_id = auth.uid()
    and payment.status = 'pending';

  if space_id is null then
    return;
  end if;

  perform set_config('giftree.allow_status_write', 'on', true);

  update public.payments
  set status = 'failed', updated_at = now()
  where provider_reference = p_reference
    and status = 'pending';

  update public.gift_spaces
  set payment_status = 'failed'
  where id = space_id
    and payment_status is distinct from 'successful';
end;
$$;

create or replace function public.apply_verified_payment(
  p_reference text,
  p_event text,
  p_amount_kobo integer
)
returns table (
  payment_status public.payment_status,
  reveal_status public.reveal_status,
  applied boolean
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  space_id uuid;
  current_status public.payment_status;
  space_mode public.reveal_mode;
  space_at timestamptz;
  space_reveal public.reveal_status;
  next_reveal public.reveal_status;
  has_success boolean;
begin
  select payment.gift_space_id, payment.status
  into space_id, current_status
  from public.payments as payment
  where payment.provider_reference = p_reference
  for update;

  if space_id is null then
    raise exception 'payment reference not found' using errcode = 'P0002';
  end if;

  select
    space.reveal_mode,
    space.reveal_at,
    space.reveal_status,
    exists (
      select 1
      from public.payments as payment
      where payment.gift_space_id = space.id
        and payment.status = 'successful'
    )
  into space_mode, space_at, space_reveal, has_success
  from public.gift_spaces as space
  where space.id = space_id
  for update;

  perform set_config('giftree.allow_status_write', 'on', true);

  if current_status = 'successful' or has_success then
    payment_status = 'successful';
    reveal_status = space_reveal;
    applied = false;
    return next;
    return;
  end if;

  if p_event = 'success' and p_amount_kobo = 50000 then
    if space_reveal = 'revealed' then
      next_reveal = 'revealed';
    elsif space_mode = 'immediate' or (space_at is not null and space_at <= now()) then
      next_reveal = 'ready_to_reveal';
    else
      next_reveal = 'awaiting_schedule';
    end if;

    update public.payments
    set status = 'successful', verified_at = now(), updated_at = now()
    where provider_reference = p_reference;

    update public.gift_spaces
    set payment_status = 'successful', reveal_status = next_reveal
    where id = space_id;

    insert into public.audit_logs (action, entity_type, entity_id, metadata)
    values (
      'payment_successful',
      'payments',
      space_id,
      jsonb_build_object('reference', p_reference, 'amount_kobo', 50000)
    );

    payment_status = 'successful';
    reveal_status = next_reveal;
    applied = true;
    return next;
    return;
  end if;

  if p_event = 'failed' or p_event = 'success' then
    update public.payments
    set status = 'failed', updated_at = now()
    where provider_reference = p_reference
      and status = 'pending';

    update public.gift_spaces
    set payment_status = 'failed'
    where id = space_id
      and payment_status is distinct from 'successful';

    insert into public.audit_logs (action, entity_type, entity_id, metadata)
    values (
      'payment_failed',
      'payments',
      space_id,
      jsonb_build_object('reference', p_reference)
    );

    payment_status = 'failed';
    reveal_status = space_reveal;
    applied = false;
    return next;
    return;
  end if;

  payment_status = current_status;
  reveal_status = space_reveal;
  applied = false;
  return next;
exception
  when unique_violation then
    payment_status = 'successful';
    reveal_status = space_reveal;
    applied = false;
    return next;
end;
$$;

create or replace function public.submit_report(
  p_gift_space_id uuid,
  p_gift_id uuid,
  p_reason text,
  p_details text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  clean_reason text;
  clean_details text;
  new_id uuid;
begin
  clean_reason = trim(coalesce(p_reason, ''));
  if char_length(clean_reason) < 1 or char_length(clean_reason) > 80 then
    raise exception 'report reason is invalid';
  end if;

  clean_details = nullif(trim(coalesce(p_details, '')), '');
  if clean_details is not null and char_length(clean_details) > 1000 then
    raise exception 'report details are too long';
  end if;

  if not exists (
    select 1
    from public.gift_spaces as space
    where space.id = p_gift_space_id
  ) then
    raise exception 'not found' using errcode = 'P0002';
  end if;

  if p_gift_id is not null and not exists (
    select 1
    from public.gifts as gift
    where gift.id = p_gift_id
      and gift.gift_space_id = p_gift_space_id
  ) then
    raise exception 'gift was not found on that tree';
  end if;

  insert into public.reports (gift_space_id, gift_id, reason, details)
  values (p_gift_space_id, p_gift_id, clean_reason, clean_details)
  returning id into new_id;

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
  values (
    auth.uid(),
    'report_submitted',
    'reports',
    new_id,
    jsonb_build_object('gift_space_id', p_gift_space_id)
  );

  return new_id;
end;
$$;

alter table public.profiles enable row level security;
alter table public.gift_spaces enable row level security;
alter table public.gift_catalogue enable row level security;
alter table public.gifts enable row level security;
alter table public.gift_messages enable row level security;
alter table public.payments enable row level security;
alter table public.reports enable row level security;
alter table public.audit_logs enable row level security;

revoke all on table public.profiles from public, anon, authenticated;
grant select, update on table public.profiles to authenticated;

revoke all on table public.gift_spaces from public, anon, authenticated;
grant select, insert, update on table public.gift_spaces to authenticated;

revoke all on table public.gift_catalogue from public, anon, authenticated;
grant select on table public.gift_catalogue to anon, authenticated;

revoke all on table public.gifts from public, anon, authenticated;
revoke all on table public.gift_messages from public, anon, authenticated;
revoke all on table public.reports from public, anon, authenticated;
revoke all on table public.audit_logs from public, anon, authenticated;

revoke all on table public.payments from public, anon, authenticated;
grant select on table public.payments to authenticated;

create policy profiles_self_read on public.profiles
  for select to authenticated
  using (id = (select auth.uid()));

create policy profiles_self_update on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy gift_spaces_owner_read on public.gift_spaces
  for select to authenticated
  using (owner_id = (select auth.uid()));

create policy gift_spaces_owner_insert on public.gift_spaces
  for insert to authenticated
  with check (owner_id = (select auth.uid()));

create policy gift_spaces_owner_update on public.gift_spaces
  for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy gift_catalogue_read on public.gift_catalogue
  for select to anon, authenticated
  using (is_available = true);

create policy payments_owner_read on public.payments
  for select to authenticated
  using (owner_id = (select auth.uid()));

revoke all on function public.public_tree(text) from public;
grant execute on function public.public_tree(text) to anon, authenticated;

revoke all on function public.owner_tree(uuid) from public;
grant execute on function public.owner_tree(uuid) to authenticated;

revoke all on function public.owner_trees() from public;
grant execute on function public.owner_trees() to authenticated;

revoke all on function public.submit_gift(uuid, uuid, text, boolean, text, uuid) from public;
grant execute on function public.submit_gift(uuid, uuid, text, boolean, text, uuid) to anon, authenticated;

revoke all on function public.reveal_tree_gifts(uuid) from public;
grant execute on function public.reveal_tree_gifts(uuid) to authenticated;

revoke all on function public.create_unlock_attempt(uuid) from public;
grant execute on function public.create_unlock_attempt(uuid) to authenticated;

revoke all on function public.mark_payment_failed(text) from public;
grant execute on function public.mark_payment_failed(text) to authenticated;

revoke all on function public.apply_verified_payment(text, text, integer) from public;
grant execute on function public.apply_verified_payment(text, text, integer) to service_role;

revoke all on function public.submit_report(uuid, uuid, text, text) from public;
grant execute on function public.submit_report(uuid, uuid, text, text) to anon, authenticated;

insert into public.gift_catalogue (name, category, description, artwork_path, display_order)
values
  ('Cake', 'birthday', 'A birthday cake.', 'catalogue/cake.svg', 1),
  ('Star', 'appreciation', 'A star for someone who showed up.', 'catalogue/star.svg', 2),
  ('Flowers', 'celebration', 'A bunch of flowers.', 'catalogue/flowers.svg', 3);
