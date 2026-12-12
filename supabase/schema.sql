-- 1. Foydalanuvchi profillari (auth.users bilan bog'lanadi)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role text not null default 'student' check (role in ('student', 'admin')),
  university text,
  course int,
  created_at timestamptz default now()
);

-- Yangi foydalanuvchi ro'yxatdan o'tganda avtomatik profil yaratish funksiyasi
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    'student'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 2. Stipendiyalar, olimpiadalar va grantlar
create table if not exists public.opportunities (
  id bigint generated always as identity primary key,
  title text not null,
  category text not null check (category in ('stipendiya', 'olimpiada', 'grant')),
  short_desc text not null,
  description text not null,
  requirements text,
  deadline date not null,
  benefit_info text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz default now()
);

-- 3. Arizalar
create table if not exists public.applications (
  id bigint generated always as identity primary key,
  opportunity_id bigint not null references public.opportunities(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  motivation text not null,
  contact_info text not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz default now(),
  unique (opportunity_id, user_id)
);

-- 4. Saqlangan imkoniyatlar
create table if not exists public.bookmarks (
  id bigint generated always as identity primary key,
  opportunity_id bigint not null references public.opportunities(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz default now(),
  unique (opportunity_id, user_id)
);

-- Yordamchi funksiya: joriy foydalanuvchi admin ekanligini tekshirish
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- RLS yoqish
alter table public.profiles enable row level security;
alter table public.opportunities enable row level security;
alter table public.applications enable row level security;
alter table public.bookmarks enable row level security;

-- PROFILES qoidalari
create policy "profiles_select_own_or_admin"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

create policy "profiles_update_own_or_admin"
  on public.profiles for update
  using (auth.uid() = id or public.is_admin())
  with check (auth.uid() = id or public.is_admin());

-- OPPORTUNITIES qoidalari (hamma o'qiy oladi, faqat admin boshqaradi)
create policy "opportunities_select_public"
  on public.opportunities for select
  using (true);

create policy "opportunities_insert_admin"
  on public.opportunities for insert
  with check (public.is_admin());

create policy "opportunities_update_admin"
  on public.opportunities for update
  using (public.is_admin())
  with check (public.is_admin());

create policy "opportunities_delete_admin"
  on public.opportunities for delete
  using (public.is_admin());

-- APPLICATIONS qoidalari
create policy "applications_select_own_or_admin"
  on public.applications for select
  using (auth.uid() = user_id or public.is_admin());

create policy "applications_insert_own"
  on public.applications for insert
  with check (auth.uid() = user_id);

create policy "applications_update_admin"
  on public.applications for update
  using (public.is_admin())
  with check (public.is_admin());

create policy "applications_delete_own_or_admin"
  on public.applications for delete
  using (auth.uid() = user_id or public.is_admin());

-- BOOKMARKS qoidalari
create policy "bookmarks_select_own"
  on public.bookmarks for select
  using (auth.uid() = user_id);

create policy "bookmarks_insert_own"
  on public.bookmarks for insert
  with check (auth.uid() = user_id);

create policy "bookmarks_delete_own"
  on public.bookmarks for delete
  using (auth.uid() = user_id);

-- Boshlang'ich test ma'lumotlar (faqat jadval bo'sh bo'lsa qo'shiladi)
insert into public.opportunities (title, category, short_desc, description, requirements, deadline, benefit_info)
select * from (values
  (
    'Prezident va nomdor davlat stipendiyalari tanlovi',
    'stipendiya',
    'Bakalavriat va magistratura bosqichi a’lochi talabalari uchun yillik stipendiya tanlovi.',
    'Respublika oliy ta’lim muassasalarida tahsil olayotgan, o‘qishda yuqori ko‘rsatkichlarga erishgan, ilmiy-tadqiqot va ijtimoiy faol talabalar uchun davlat stipendiyalari tanlovi.',
    'O‘rtacha o‘zlashtirish ko‘rsatkichi (GPA) yuqori bo‘lishi, ilmiy maqola yoki tezislar, tavsiyanoma.',
    date '2026-12-28',
    'Oylik maxsus stipendiya'
  ),
  (
    'Respublika Dasturlash va Algoritmlar Olimpiadasi',
    'olimpiada',
    'OTM talabalari o‘rtasida sport dasturlash bo‘yicha jamoaviy va yakka tartibdagi musobaqa.',
    'Algoritmik fikrlash, ma’lumotlar tuzilmalari va masalalarni optimallashtirish bo‘yicha respublika bosqichi olimpiadasi.',
    'Python, C++ yoki Java tillarida masalalar yecha olish tajribasi, talabalik guvohnomasi.',
    date '2026-12-22',
    'Pul mukofoti va diplom'
  ),
  (
    'Yosh tadqiqotchilar uchun Innovatsion Startap Granti',
    'grant',
    'Talabalarning texnologik va ijtimoiy loyihalarini moliyalashtirish dasturi.',
    'Amaliy qiymatga ega prototip yoki MVP bosqichidagi talabalar startap va ilmiy loyihalarini qo‘llab-quvvatlash granti.',
    'Loyiha konsepsiyasi, jamoa tarkibi, 1 yillik yo‘l xaritasi va budjet hisob-kitobi.',
    date '2027-01-20',
    '50 mln so‘mgacha grant'
  ),
  (
    'IT-Park Talabalar Stipendiyasi',
    'stipendiya',
    'Axborot texnologiyalari yo‘nalishida tahsil olayotgan faol talabalar uchun qo‘llab-quvvatlash.',
    'Web, mobil, sun’iy intellekt yoki kiberxavfsizlik yo‘nalishida o‘qiyotgan va amaliy loyihalarda qatnashayotgan talabalar uchun stipendiya dasturi.',
    'IT yo‘nalishida tahsil olish, GitHub yoki portfolio havolasi, motivatsion xat.',
    date '2027-01-05',
    'Oylik to‘lov + mentorlik'
  )
) as v(title, category, short_desc, description, requirements, deadline, benefit_info)
where not exists (select 1 from public.opportunities);