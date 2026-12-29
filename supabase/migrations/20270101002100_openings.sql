-- Openings, in its own schema: the Supabase project is shared by the portfolio's apps.
create schema if not exists openings;
grant usage on schema openings to anon, authenticated, service_role;

create table openings.jobs (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique default left(replace(gen_random_uuid()::text, '-', ''), 12),
  -- Nobody's: one of the board's own. Somebody's: only they see it, because this is a sample board.
  owner_id uuid default auth.uid() references auth.users (id) on delete cascade,
  company text not null check (char_length(company) between 1 and 60),
  title text not null check (char_length(title) between 1 and 80),
  title_ar text,
  field text not null check (field in ('build', 'design', 'care', 'kitchen', 'numbers', 'outside')),
  city text not null check (char_length(city) between 1 and 60),
  city_ar text,
  place text not null check (place in ('office', 'mixed', 'remote')),
  -- A year, in thousands. A job without them can't be listed.
  pay_from smallint not null check (pay_from between 10 and 400),
  pay_to smallint not null,
  hours smallint not null check (hours between 4 and 48),
  about text not null check (char_length(about) between 1 and 1200),
  about_ar text,
  -- [{en, ar}]
  duties jsonb not null default '[]',
  posted_on date not null default current_date,
  -- A range that means something: the top is at most half as much again as the bottom.
  constraint honest_range check (pay_to >= pay_from and pay_to <= pay_from * 1.5)
);
create table openings.applications (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references openings.jobs (id) on delete cascade,
  -- Nobody's: a made-up one, in the demo.
  user_id uuid default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  email text not null check (char_length(email) <= 254 and email ~ '^[^@\s]+@[^@\s]+$'),
  link text not null default '' check (link = '' or (char_length(link) <= 300 and link ~ '^https?://')),
  note text not null check (char_length(note) between 1 and 1000),
  status text not null default 'new' check (status in ('new', 'talking', 'offer', 'no')),
  sent_at timestamptz not null default clock_timestamp(),
  unique (job_id, user_id)
);
create table openings.saved (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  job_id uuid not null references openings.jobs (id) on delete cascade,
  primary key (user_id, job_id)
);
create index jobs_owner_idx on openings.jobs (owner_id);
create index applications_user_idx on openings.applications (user_id);
create index saved_job_idx on openings.saved (job_id);

alter table openings.jobs enable row level security;
alter table openings.applications enable row level security;
alter table openings.saved enable row level security;
grant select on openings.jobs to anon, authenticated;
grant insert (company, title, field, city, place, pay_from, pay_to, hours, about), delete on openings.jobs to authenticated;
grant select, delete, insert (job_id, name, email, link, note), update (status) on openings.applications to authenticated;
grant select, delete, insert (job_id) on openings.saved to authenticated;
grant all on all tables in schema openings to service_role;
create policy "Anyone can read the board" on openings.jobs for select to anon using (owner_id is null);
create policy "People also read their own listings" on openings.jobs for select to authenticated using (owner_id is null or owner_id = (select auth.uid()));
create policy "People list jobs" on openings.jobs for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "People take their listings down" on openings.jobs for delete to authenticated using (owner_id = (select auth.uid()));

-- Whose job it is, without asking the policies of the other table again.
create function openings.owns_job(job uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from openings.jobs j where j.id = job and j.owner_id = (select auth.uid()));
$$;
create policy "Whoever sent it, and whoever it was sent to" on openings.applications for select to authenticated
  using (user_id = (select auth.uid()) or openings.owns_job(job_id));
create policy "People apply" on openings.applications for insert to authenticated
  with check (user_id = (select auth.uid()) and status = 'new' and exists (select 1 from openings.jobs j where j.id = job_id));
create policy "Employers answer" on openings.applications for update to authenticated using (openings.owns_job(job_id)) with check (openings.owns_job(job_id));
create policy "People take theirs back" on openings.applications for delete to authenticated using (user_id = (select auth.uid()));
create policy "People have their own list" on openings.saved for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Nobody fills the board on their own.
create function openings.keep_small() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.owner_id is not null and (select count(*) from openings.jobs j where j.owner_id = new.owner_id) >= 20 then
    raise exception 'too_many' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger jobs_keep_small before insert on openings.jobs for each row execute function openings.keep_small();

-- An employer's desk to look around in: one listing, and the people who wrote.
create function openings.fill_demo(language text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  job uuid;
  is_ar boolean := language = 'ar';
begin
  if me is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if exists (select 1 from openings.jobs j where j.owner_id = me) then return; end if;
  insert into openings.jobs (owner_id, company, title, field, city, place, pay_from, pay_to, hours, about, posted_on)
  values (me, case when is_ar then 'دراجات الركن' else 'Corner Cycles' end, case when is_ar then 'فني عجل' else 'Bicycle mechanic' end, 'outside',
    case when is_ar then 'أوترخت' else 'Utrecht' end, 'office', 31, 38, 38,
    case when is_ar then 'ورشة فيها أربع حوامل وراديو. بنصلح أي حاجة ليها بدّال، ومش بنبيع لحد حاجة مش محتاجها.' else 'A workshop with four stands and a radio. We fix anything with pedals, and never sell anyone a part they don’t need.' end, current_date - 6)
  returning id into job;
  insert into openings.applications (job_id, user_id, name, email, link, note, status, sent_at)
  select job, null, case when is_ar then a.name_ar else a.name_en end, a.email, a.link, case when is_ar then a.note_ar else a.note_en end, a.status, now() - a.age
  from (values
    ('Ruben Smit', 'روبن سميت', 'ruben@example.com', 'https://example.com/ruben', 'I’ve built wheels for eight years and I still like it. I can start in March.', 'بجمع عجل من تمن سنين ولسه بحبها. أقدر أبدأ في مارس.', 'talking', interval '5 days'),
    ('Samir Aziz', 'سمير عزيز', 'samir@example.com', '', 'I fixed scooters for the city, 400 of them. Bikes are quieter, and I would like quieter.', 'كنت بصلح سكوترات للبلدية، ربعمية واحد. العجل أهدى، وأنا عايز حاجة أهدى.', 'new', interval '3 days'),
    ('Tom Bakker', 'توم باكر', 'tom@example.com', 'https://example.com/tom', 'Just finished my training. My teacher says I’m slow and careful, in that order.', 'لسه مخلص التدريب. المدرس بيقول إني بطيء ودقيق، بالترتيب ده.', 'new', interval '2 days'),
    ('Eli Novak', 'إيلي نوفاك', 'eli@example.com', '', 'I ride to work whatever the weather and I own too many tools.', 'بروح الشغل بالعجلة في أي جو، وعندي عدة أكتر من اللازم.', 'new', interval '20 hours'),
    ('Marco Vidal', 'ماركو فيدال', 'marco@example.com', 'https://example.com/marco', 'Ten years in a racing team. I would like to be home for dinner now.', 'عشر سنين مع فريق سباقات. دلوقتي عايز أبقى في البيت على العشا.', 'offer', interval '6 days')
  ) as a (name_en, name_ar, email, link, note_en, note_ar, status, age);
end $$;
revoke execute on all functions in schema openings from public, anon;
grant execute on function openings.owns_job(uuid), openings.fill_demo(text) to authenticated;

insert into openings.jobs (slug, company, title, title_ar, field, city, city_ar, place, pay_from, pay_to, hours, about, about_ar, duties, posted_on) values
  ('platform-engineer', 'Halden Rail', 'Platform engineer', 'مهندس منصات', 'build', 'Oslo', 'أوسلو', 'mixed', 78, 96, 37, 'You keep the software that runs the signals boring. Boring is the goal: nobody on a train should ever think about you.', 'بتخلي السوفت وير اللي بيشغل الإشارات ممل. والملل هو الهدف: محدش راكب قطر المفروض يفكر فيك.', '[{"en": "Look after forty small services and one old one", "ar": "تراعي أربعين خدمة صغيرة وواحدة قديمة"}, {"en": "Be on call one week in eight, paid", "ar": "تبقى تحت الطلب أسبوع كل تمن أسابيع، ومدفوع"}, {"en": "Write things down so the next person sleeps", "ar": "تكتب كل حاجة عشان اللي بعدك ينام"}]', current_date - 0),
  ('frontend-developer', 'Mara Maps', 'Front-end developer', 'مطور واجهات', 'build', 'Cairo', 'القاهرة', 'remote', 42, 58, 40, 'Maps for people who walk. You’ll make them fast on a cheap phone in full sun.', 'خرايط للناس اللي بتمشي. هتخليها سريعة على موبايل رخيص في عز الشمس.', '[{"en": "Build the parts people touch", "ar": "تبني الحاجات اللي الناس بتلمسها"}, {"en": "Make it work from right to left, properly", "ar": "تخليها تشتغل من اليمين للشمال بجد"}, {"en": "Test outdoors", "ar": "تجرّب في الشارع"}]', current_date - 5),
  ('data-engineer', 'Northwind Grid', 'Data engineer', 'مهندس بيانات', 'build', 'Hamburg', 'هامبورغ', 'mixed', 72, 88, 38, 'Six thousand turbines say how they feel every ten seconds. You make sure somebody is listening.', 'ست آلاف مروحة بتقول حاسة بإيه كل عشر ثواني. وإنت بتتأكد إن فيه حد سامع.', '[{"en": "Bring order to a lot of small numbers", "ar": "تنظم أرقام صغيرة كتير"}, {"en": "Find the turbine that is lying", "ar": "تلاقي المروحة اللي بتكدب"}, {"en": "Explain it to someone in a helmet", "ar": "تشرح لحد لابس خوذة"}]', current_date - 10),
  ('game-programmer', 'Otter & Sons', 'Gameplay programmer', 'مبرمج ألعاب', 'build', 'Lisbon', 'لشبونة', 'office', 48, 64, 38, 'A small studio making one careful game about a lighthouse. Year three of four.', 'استوديو صغير بيعمل لعبة واحدة بضمير عن منارة. السنة التالتة من أربعة.', '[{"en": "Make the boat feel heavy", "ar": "تخلي المركب تحس إنها تقيلة"}, {"en": "Say no to features, kindly", "ar": "ترفض أفكار، بذوق"}, {"en": "Play it every Friday", "ar": "تلعبها كل جمعة"}]', current_date - 15),
  ('product-designer', 'Plain Bank', 'Product designer', 'مصمم منتجات', 'design', 'London', 'لندن', 'mixed', 68, 84, 37, 'We are taking things out of a bank app. You decide what stays.', 'بنشيل حاجات من تطبيق بنك. وإنت اللي بتقرر إيه يفضل.', '[{"en": "Draw, test, delete, repeat", "ar": "ترسم وتجرّب وتمسح وتعيد"}, {"en": "Sit in on support calls every week", "ar": "تحضر مكالمات الدعم كل أسبوع"}, {"en": "Write the words too", "ar": "تكتب الكلام كمان"}]', current_date - 1),
  ('sign-painter', 'Ferro Signs', 'Sign painter', 'خطاط يافطات', 'design', 'Porto', 'بورتو', 'office', 26, 33, 40, 'Shop fronts by hand, with a brush, on a ladder. We’ll teach you gold leaf if your lines are straight.', 'واجهات محلات بالإيد والفرشة وعلى سلم. وهنعلمك ورق الدهب لو خطك مظبوط.', '[{"en": "Letter four or five fronts a month", "ar": "تكتب أربع خمس واجهات في الشهر"}, {"en": "Mix colours that last ten summers", "ar": "تخلط ألوان تعيش عشر أصياف"}, {"en": "Hold the ladder for others", "ar": "تمسك السلم لزمايلك"}]', current_date - 6),
  ('type-designer', 'Kufa Type', 'Type designer, Arabic', 'مصمم خطوط عربية', 'design', 'Amman', 'عمّان', 'remote', 40, 55, 36, 'Arabic and Latin that look like they grew up together. One family a year, no hurry.', 'عربي ولاتيني شكلهم متربيين مع بعض. عيلة خط واحدة في السنة، ومن غير استعجال.', '[{"en": "Draw the Arabic first", "ar": "ترسم العربي الأول"}, {"en": "Space it until nobody notices", "ar": "تظبط المسافات لحد ما محدش ياخد باله"}, {"en": "Answer printers’ questions", "ar": "ترد على أسئلة المطابع"}]', current_date - 11),
  ('museum-designer', 'Harbour Museum', 'Exhibition designer', 'مصمم معارض', 'design', 'Rotterdam', 'روتردام', 'office', 44, 54, 36, 'Two exhibitions a year about boats, rope and weather. Most visitors are under ten.', 'معرضين في السنة عن المراكب والحبال والجو. ومعظم الزوار أصغر من عشر سنين.', '[{"en": "Put things at the height of a seven-year-old", "ar": "تحط الحاجات على طول عيل عنده سبع سنين"}, {"en": "Work with carpenters, not renders", "ar": "تشتغل مع نجارين مش صور كمبيوتر"}, {"en": "Reuse the last show’s walls", "ar": "تستخدم حيطان المعرض اللي فات"}]', current_date - 16),
  ('night-nurse', 'St. Alban Hospital', 'Night nurse', 'ممرض ليلي', 'care', 'Dublin', 'دبلن', 'office', 46, 59, 36, 'Ward six, eleven beds, a good team and a kettle that works. Three nights on, four off.', 'عنبر ستة، حداشر سرير، وفريق كويس وبراد شغال. تلات ليالي شغل وأربعة راحة.', '[{"en": "Look after four patients a night, not nine", "ar": "تراعي أربع مرضى في الليلة، مش تسعة"}, {"en": "Hand over in writing", "ar": "تسلّم مكتوب"}, {"en": "Take the break, really", "ar": "تاخد البريك بجد"}]', current_date - 2),
  ('physiotherapist', 'Kinetic Clinic', 'Physiotherapist', 'أخصائي علاج طبيعي', 'care', 'Cairo', 'القاهرة', 'office', 24, 36, 35, 'Backs, knees, and one famous goalkeeper. Forty minutes for each person, always.', 'ضهور وركب وحارس مرمى مشهور. أربعين دقيقة لكل واحد، دايمًا.', '[{"en": "See eight people a day at most", "ar": "تشوف تمن أشخاص في اليوم بالكتير"}, {"en": "Show exercises they will really do", "ar": "توري الناس تمارين هيعملوها فعلًا"}, {"en": "Write to their doctor", "ar": "تكتب لدكتورهم"}]', current_date - 7),
  ('school-caretaker', 'Birchwood School', 'Caretaker', 'مشرف مبنى مدرسة', 'care', 'Leeds', 'ليدز', 'office', 29, 34, 38, 'You know where every key is, and which radiator to kick. Three hundred children will know your name.', 'بتعرف مكان كل مفتاح، وأنهي دفاية محتاجة شلوت. وتلتمية عيل هيعرفوا اسمك.', '[{"en": "Open up at seven, warm", "ar": "تفتح الساعة سبعة والمكان دافي"}, {"en": "Fix what can be fixed", "ar": "تصلح اللي يتصلح"}, {"en": "Find the lost shoe", "ar": "تلاقي فردة الجزمة اللي ضاعت"}]', current_date - 12),
  ('head-baker', 'Crumb', 'Head baker', 'رئيس خبازين', 'kitchen', 'Copenhagen', 'كوبنهاغن', 'office', 47, 56, 37, 'Rye, wheat, and one thing with cardamom. You start at four and you’re home by one.', 'عيش جاودار وقمح وحاجة واحدة بالحبهان. بتبدأ أربعة الفجر وتروّح الساعة واحدة.', '[{"en": "Run a team of five", "ar": "تقود فريق من خمسة"}, {"en": "Keep the starter alive", "ar": "تخلي الخميرة عايشة"}, {"en": "Decide when a loaf isn’t good enough", "ar": "تقرر إمتى الرغيف مش كفاية"}]', current_date - 17),
  ('line-cook', 'Sahel Kitchen', 'Line cook', 'طباخ', 'kitchen', 'Marseille', 'مرسيليا', 'office', 27, 33, 39, 'Fish, fire, forty covers. No shouting: it is written on the wall.', 'سمك ونار وأربعين طبق. ومفيش زعيق: مكتوبة على الحيطة.', '[{"en": "Run the grill four nights a week", "ar": "تمسك الشواية أربع ليالي في الأسبوع"}, {"en": "Order for your own station", "ar": "تطلب بضاعة محطتك"}, {"en": "Eat with everybody at five", "ar": "تاكل مع الكل الساعة خمسة"}]', current_date - 3),
  ('coffee-roaster', 'Third Crack', 'Coffee roaster', 'محمّص قهوة', 'kitchen', 'Melbourne', 'ملبورن', 'office', 49, 58, 38, 'Two machines, eleven farms, and a very long table for tasting.', 'مكنتين، وحداشر مزرعة، وترابيزة طويلة جدًا للتذوق.', '[{"en": "Roast four hundred kilos a week", "ar": "تحمّص ربعمية كيلو في الأسبوع"}, {"en": "Taste every batch, spit most", "ar": "تدوق كل دفعة"}, {"en": "Visit one farm a year", "ar": "تزور مزرعة كل سنة"}]', current_date - 8),
  ('accountant', 'Tidewater Co-op', 'Accountant', 'محاسب', 'numbers', 'Galway', 'غالواي', 'mixed', 52, 63, 35, 'Ninety fishermen share one set of books. You keep it fair and you keep it short.', 'تسعين صياد ليهم دفاتر واحدة. بتخليها عادلة وبتخليها قصيرة.', '[{"en": "Close the month in four days", "ar": "تقفل الشهر في أربع أيام"}, {"en": "Explain the numbers at the harbour, out loud", "ar": "تشرح الأرقام على المينا بصوتك"}, {"en": "Automate the dull half", "ar": "تخلي النص الممل أوتوماتيك"}]', current_date - 13),
  ('actuary', 'Longview Insurance', 'Actuary', 'خبير اكتواري', 'numbers', 'Zurich', 'زيورخ', 'mixed', 118, 142, 40, 'What will the weather cost in thirty years? You answer that, with error bars.', 'الجو هيكلف كام بعد تلاتين سنة؟ إنت بتجاوب، وبهامش خطأ.', '[{"en": "Model floods, hail and heat", "ar": "تعمل نماذج للسيول والبَرَد والحر"}, {"en": "Defend your assumptions once a quarter", "ar": "تدافع عن افتراضاتك كل تلات شهور"}, {"en": "Mentor two juniors", "ar": "تعلّم اتنين مبتدئين"}]', current_date - 18),
  ('security-lead', 'Plain Bank', 'Security lead', 'قائد أمن معلومات', 'numbers', 'London', 'لندن', 'remote', 104, 126, 37, 'You are paid to be suspicious so that four million people don’t have to be.', 'بتقبض عشان تشك، عشان أربعة مليون واحد ما يشكوش.', '[{"en": "Run the quarterly fire drill", "ar": "تعمل تجربة طوارئ كل تلات شهور"}, {"en": "Say yes safely more often than no", "ar": "تقول آه بأمان أكتر ما تقول لأ"}, {"en": "Lead four calm people", "ar": "تقود أربع أشخاص هاديين"}]', current_date - 4),
  ('mountain-ranger', 'Vale National Park', 'Mountain ranger', 'حارس جبل', 'outside', 'Innsbruck', 'إنسبروك', 'office', 38, 47, 38, 'Eighty kilometres of path, one hut, and a radio. You meet more marmots than managers.', 'تمانين كيلو مدق، وكوخ واحد، وراديو. وبتقابل مرموط أكتر ما بتقابل مديرين.', '[{"en": "Walk every path once a month", "ar": "تمشي كل مدق مرة في الشهر"}, {"en": "Bring people down when it turns", "ar": "تنزّل الناس لما الجو يقلب"}, {"en": "Count the eagles in May", "ar": "تعد النسور في مايو"}]', current_date - 9),
  ('solar-installer', 'Aswan Sun', 'Solar installer', 'فني طاقة شمسية', 'outside', 'Aswan', 'أسوان', 'office', 21, 30, 40, 'Roofs, cables, and more sun than you’ve asked for. Harness and training on us.', 'أسطح وكابلات وشمس أكتر من اللي طلبتها. والحزام والتدريب علينا.', '[{"en": "Fit two roofs a week in a team of three", "ar": "تركّب سطحين في الأسبوع في فريق من تلاتة"}, {"en": "Test it before you climb down", "ar": "تجرّبه قبل ما تنزل"}, {"en": "Show the family how to read it", "ar": "توري العيلة إزاي تقراه"}]', current_date - 14),
  ('tree-surgeon', 'Rook & Oak', 'Tree surgeon', 'جرّاح أشجار', 'outside', 'Bristol', 'بريستول', 'office', 34, 45, 38, 'Ropes, saws, and old trees that deserve better than to be cut down.', 'حبال ومناشير وشجر عجوز يستاهل أحسن من إنه يتقطع.', '[{"en": "Climb most days", "ar": "تطلع شجر معظم الأيام"}, {"en": "Talk owners out of felling", "ar": "تقنع الناس ما يقطعوش"}, {"en": "Leave the garden tidier than you found it", "ar": "تسيب الجنينة أنضف ما لقيتها"}]', current_date - 0);
