-- النطاق: المنصة الأم فقط
-- 120 — للمنصة الأم فقط (لا يُطبَّق على دينا). تحسين «البيانات التجريبية» (كانت «الوهمية» في 118):
-- أسماء رباعية فريدة داخل الفصل وولي أمر باسم الأب، أرقام هوية وجوالات واقعية، معلمون بأسماء ثلاثية فريدة،
-- واجبات متنوعة، حضور بنمط ثابت لكل طالب (منتظم/متوسط/كثير الغياب)، وسلوك بملاحظات ونقاط متدرجة.
-- platform_demo_clear بلا تغيير (118).

create or replace function public.platform_demo_seed(p_school uuid, p_opts jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path = public as $fn$
declare
  st jsonb; ownr uuid; sec record; cid uuid; vid uuid; tid uuid; trm uuid; wid uuid; sid uuid;
  kpg int := greatest(1, least(3, coalesce((p_opts->>'classes_per_grade')::int, 1)));
  nst int := greatest(5, least(30, coalesce((p_opts->>'students')::int, 18)));
  wback int := greatest(0, least(8, coalesce((p_opts->>'weeks_back')::int, 3)));
  adays int := greatest(0, least(20, coalesce((p_opts->>'attendance_days')::int, 10)));
  ids jsonb := jsonb_build_object('staff','[]'::jsonb,'classes','[]'::jsonb,'subjects','[]'::jsonb,'terms','[]'::jsonb,'weeks','[]'::jsonb,'versions','[]'::jsonb);
  -- المراحل والصفوف
  stages text[] := array['الابتدائية','الابتدائية','الابتدائية','المتوسطة','المتوسطة','المتوسطة','الثانوية','الثانوية','الثانوية'];
  gw text[] := array['الرابع','الخامس','السادس','الأول','الثاني','الثالث','الأول','الثاني','الثالث'];
  gs text[] := array['رابع','خامس','سادس','أول','ثاني','ثالث','أول','ثاني','ثالث'];
  gsfx text[] := array['ابتدائي','ابتدائي','ابتدائي','متوسط','متوسط','متوسط','ثانوي','ثانوي','ثانوي'];
  lets text[] := array['أ','ب','ج'];
  -- المواد وأنصبتها الأسبوعية لكل مرحلة (مجموع كل مرحلة ٣٥)
  plan jsonb := '{
    "الابتدائية": [["القرآن الكريم والدراسات الإسلامية",5],["اللغة العربية",8],["الرياضيات",6],["العلوم",4],["اللغة الإنجليزية",5],["الدراسات الاجتماعية",2],["المهارات الرقمية",2],["التربية الفنية",1],["التربية البدنية",2]],
    "المتوسطة": [["القرآن الكريم والدراسات الإسلامية",5],["اللغة العربية",6],["الرياضيات",6],["العلوم",5],["اللغة الإنجليزية",5],["الدراسات الاجتماعية",3],["المهارات الرقمية",2],["التربية الفنية",1],["التربية البدنية",2]],
    "الثانوية": [["القرآن الكريم والدراسات الإسلامية",4],["اللغة العربية",5],["الرياضيات",6],["الفيزياء",3],["الكيمياء",3],["الأحياء",3],["اللغة الإنجليزية",5],["المهارات الرقمية",2],["التربية البدنية",2],["التفكير الناقد",2]]
  }';
  shared text[] := array['المهارات الرقمية','التربية الفنية','التربية البدنية'];
  topics jsonb := '{
    "القرآن الكريم والدراسات الإسلامية": ["سورة الملك: التلاوة والتفسير","أركان الإسلام","آداب طلب العلم","سورة القلم","الصدق والأمانة","صفة الوضوء","بر الوالدين","سورة الحاقة","السيرة: الهجرة","مراجعة الوحدة"],
    "اللغة العربية": ["نص الاستماع: الوطن","الفعل الماضي والمضارع","الهمزة المتوسطة","كتابة فقرة وصفية","الجملة الاسمية","قراءة جهرية: العلم نور","المفعول به","التاء المربوطة والمفتوحة","النص الشعري","تقويم الوحدة"],
    "الرياضيات": ["القيمة المنزلية","جمع الكسور","ضرب الأعداد العشرية","المعادلات الخطية","النسبة والتناسب","المساحة والمحيط","التمثيل البياني","الاحتمالات","حل المسائل","اختبار قصير"],
    "العلوم": ["الخلية ووظائفها","حالات المادة","الطاقة وتحولاتها","السلاسل الغذائية","الصخور والمعادن","القوى والحركة","الدورة المائية","الضوء والظلال","التجربة العلمية","مراجعة الوحدة"],
    "اللغة الإنجليزية": ["Unit 1: Greetings","Present Simple","Vocabulary: Family","Reading: My School","Past Simple","Writing a Paragraph","Listening Practice","Unit 2: Hobbies","Grammar Review","Speaking: Presentations"],
    "الدراسات الاجتماعية": ["خريطة المملكة","توحيد المملكة","المناخ والتضاريس","رؤية ٢٠٣٠","المواطنة","الموارد الاقتصادية","الحضارات القديمة","مراجعة"],
    "المهارات الرقمية": ["مكونات الحاسب","معالجة النصوص","الجداول الإلكترونية","البرمجة بالكتل","الأمن الرقمي","العروض التقديمية"],
    "التربية الفنية": ["الرسم بالألوان المائية","التشكيل بالصلصال","الخط العربي","التصميم الزخرفي"],
    "التربية البدنية": ["الإحماء والمرونة","كرة القدم: التمرير","الجري والتحمل","كرة السلة: التنطيط","اللياقة البدنية"],
    "الفيزياء": ["الكميات الفيزيائية","الحركة في بعد واحد","قوانين نيوتن","الشغل والطاقة","الزخم والتصادمات"],
    "الكيمياء": ["تركيب الذرة","الجدول الدوري","الروابط الكيميائية","المعادلات الكيميائية","المول"],
    "الأحياء": ["تصنيف الكائنات","الخلية","الوراثة","الأجهزة الحيوية","البيئة"],
    "التفكير الناقد": ["مفهوم التفكير الناقد","الحجة والاستدلال","المغالطات المنطقية","حل المشكلات"]
  }';
  fm text[] := array['محمد','عبدالله','أحمد','فهد','خالد','سعود','عمر','يوسف','إبراهيم','عبدالرحمن','سلمان','فيصل','تركي','ماجد','نواف','بندر','راكان','زياد','حمد','سلطان','مشعل','ريان','إياد','حسام'];
  ff text[] := array['نورة','سارة','ريم','لمى','جود','هيا','الجوهرة','العنود','رهف','ليان','دانة','شهد','غلا','مها','وعد','جنى','ميار','لين','رغد','أسيل','ديما','حلا','تالا','يارا'];
  fam text[] := array['العتيبي','القحطاني','الغامدي','الزهراني','الشهري','الحربي','المطيري','الدوسري','العمري','السبيعي','الشمري','المالكي','الأحمدي','الجهني','البقمي','الحارثي','السلمي','الثبيتي','باعشن','الشريف','العنزي','الرشيدي','البلوي','الأسمري','العسيري','الفيفي','المحمدي','الصبحي','اليامي','الشهراني','الخالدي','التميمي','السهلي','الجدعاني','باناجه','الصاعدي','الزبيدي','النفيعي','القرني','العوفي'];
  fm2 text[] := array['محمد','عبدالله','أحمد','علي','صالح','سعد','ناصر','عبدالعزيز','حسن','إبراهيم','سليمان','خالد','منصور','عبدالرحمن','فهد','سعيد','عادل','ماجد','طلال','هاني'];
  hw text[] := array['حل تمارين الكتاب ص ','إكمال ورقة العمل رقم ','مراجعة الدرس وحل أسئلة ص ','قراءة الدرس القادم ص ','حل نشاط المنصة رقم ','تلخيص الدرس في دفتر الواجبات ص '];
  posc text[] := array['مشاركة متميزة','تعاون مع الزملاء','إنجاز الواجبات','نظافة وترتيب','مبادرة إيجابية','تحسن ملحوظ','مساعدة زميل','الانضباط والهدوء'];
  posn text[] := array['شارك بإجابات متميزة في الحصة','ساعد زميله في فهم الدرس','أنجز الواجب كاملاً وبإتقان','حافظ على نظافة الفصل','بادر بتنظيم أدوات المجموعة','تحسّن واضح في التركيز هذا الأسبوع','قدّم عرضاً مميزاً أمام زملائه','التزم بالهدوء طوال الحصة'];
  negc text[] := array['تأخر صباحي','عدم إحضار الكتاب','إزعاج داخل الفصل','عدم الالتزام بالزي','عدم حل الواجب','استخدام الجوال'];
  negn text[] := array['حضر بعد بدء الطابور','لم يُحضر الكتاب للمرة الثانية','تحدث كثيراً أثناء الشرح','حضر بغير الزي المدرسي','لم يحل الواجب المطلوب','استخدم الجوال أثناء الحصة'];
  pfx text[] := array['050','053','054','055','056','059'];
  fname text; tname text; tries int;
  fem boolean; names text[]; cls_ids uuid[]; cls_g int[]; c_st text; s text; n int; i int; j int; k int; vd int; vp int; ok boolean;
  wk0 date := (current_date - extract(dow from current_date)::int);  -- أحد هذا الأسبوع
  wnum int; wst text; teacher_key text; tmap jsonb; subj_map jsonb := '{}'; sub_id uuid;
  words text[] := array['الأول','الثاني','الثالث','الرابع','الخامس','السادس','السابع','الثامن','التاسع','العاشر','الحادي عشر','الثاني عشر','الثالث عشر','الرابع عشر','الخامس عشر','السادس عشر','السابع عشر','الثامن عشر','التاسع عشر','العشرون'];
  r record; v_cnt jsonb := '{}';
begin
  if not public.is_platform_admin() then raise exception 'no permission'; end if;
  select coalesce(settings, '{}'::jsonb) into st from public.schools where id = p_school for update;
  if not found then raise exception 'المدرسة غير موجودة'; end if;
  if st #> '{platform,demo,on}' = 'true'::jsonb then raise exception 'في المدرسة بيانات تجريبية مسبقاً — امسحها أولاً'; end if;
  select id into ownr from public.staff where school_id = p_school and is_owner order by created_at limit 1;

  perform set_config('dwp.provision','1',true); perform set_config('dwp.nosync','1',true); perform set_config('dwp.notrash','1',true);
  perform public.platform_demo_triggers(false);

  -- الفصل الدراسي (يُستخدم الموجود إن وُجد)
  select id into trm from public.terms where school_id = p_school and ord = 1;
  if trm is null then
    insert into public.terms(school_id, ord, name, year_label, start_date, end_date, status, note, created_by)
    values (p_school, 1, 'الفصل الدراسي الأول', '', wk0 - 7 * (wback + 9), wk0 + 7 * 8, 'active', 'demo', ownr) returning id into trm;
    ids := jsonb_set(ids, '{terms}', (ids->'terms') || to_jsonb(trm));
  end if;

  -- المواد
  for s in select distinct e->>0 from jsonb_each(plan) x, jsonb_array_elements(x.value) e loop
    select id into sub_id from public.subjects where school_id = p_school and name = s;
    if sub_id is null then
      insert into public.subjects(school_id, name, is_activity) values (p_school, s, s in ('التربية الفنية','التربية البدنية')) returning id into sub_id;
      ids := jsonb_set(ids, '{subjects}', (ids->'subjects') || to_jsonb(sub_id));
    end if;
    subj_map := subj_map || jsonb_build_object(s, sub_id);
  end loop;

  for sec in select * from public.sections where school_id = p_school order by sort, created_at loop
    fem := sec.short_name like '%بنات%' or sec.name like '%بنات%';
    names := case when fem then ff else fm end;
    tmap := '{}';
    -- التوقيت إن لم يكن له جدول زمني
    if coalesce(jsonb_array_length(sec.bell->'schedules'), 0) = 0 then
      update public.sections set bell = coalesce(bell, '{}'::jsonb) || jsonb_build_object('def', 'demo1', 'holidays', '[]'::jsonb, 'acts', '[]'::jsonb,
        'schedules', jsonb_build_array(jsonb_build_object('id','demo1','name','الجدول الأساسي','np',7,'dur',45,'pass',0,'start','07:00','show',true,
          'title','الجدول الزمني لليوم الدراسي','perDur','{}'::jsonb,
          'breaks', jsonb_build_array(jsonb_build_object('id','dbr1','after',3,'dur',20,'label','الفسحة','classes','[]'::jsonb),
                                      jsonb_build_object('id','dbr2','after',6,'dur',15,'label','الصلاة','classes','[]'::jsonb)))))
      where id = sec.id;
    end if;

    -- الفصول
    cls_ids := '{}'; cls_g := '{}';
    for i in 1..9 loop for j in 1..kpg loop
      insert into public.classes(section_id, name, stage, grade_word, class_label, sort, active)
      values (sec.id, gs[i] || ' ' || gsfx[i] || ' ' || lets[j], stages[i], gw[i], gs[i] || ' - ' || lets[j], (i - 1) * 3 + j - 1, true) returning id into cid;
      cls_ids := cls_ids || cid; cls_g := cls_g || i;
      ids := jsonb_set(ids, '{classes}', (ids->'classes') || to_jsonb(cid));
      -- الطلاب
      for k in 1..nst loop
        -- اسم رباعي فريد داخل الفصل: الاسم + الأب + الجد + العائلة، وولي الأمر هو الأب
        tries := 0;
        loop
          tname := fm[1 + floor(random() * array_length(fm,1))::int] || ' ' || fm2[1 + floor(random() * array_length(fm2,1))::int] || ' ' || fam[1 + floor(random() * array_length(fam,1))::int];
          fname := names[1 + floor(random() * array_length(names,1))::int] || ' ' || tname;
          tries := tries + 1;
          exit when tries > 6 or not exists (select 1 from public.students where class_id = cid and full_name = fname);
        end loop;
        insert into public.students(school_id, section_id, class_id, full_name, student_no, guardian_name, guardian_phone, active)
        values (p_school, sec.id, cid, fname,
          (1 + floor(random() * 2))::int::text || lpad((floor(random() * 1e9))::bigint::text, 9, '0'), tname,
          pfx[1 + floor(random() * array_length(pfx,1))::int] || lpad((floor(random() * 1e7))::bigint::text, 7, '0'), true);
      end loop;
    end loop; end loop;

    -- الجدول المعتمد
    insert into public.timetable_versions(section_id, label, status, source, note, created_by, approved_by, approved_at)
    values (sec.id, 'الجدول الأساسي', 'approved', 'demo', 'بيانات تجريبية', ownr, ownr, now()) returning id into vid;
    ids := jsonb_set(ids, '{versions}', (ids->'versions') || to_jsonb(vid));

    create temp table if not exists _dbusy(t_id uuid, dd int, pp int) on commit drop;
    create temp table if not exists _dslot(c_id uuid, dd int, pp int, sb uuid, t_id uuid) on commit drop;
    truncate _dbusy, _dslot;

    for i in 1..array_length(cls_ids, 1) loop
      cid := cls_ids[i];
      select stage into c_st from public.classes where id = cid;
      -- وحدات المادة مرتبة بالأكبر نصاباً
      for r in select e->>0 sname, (e->>1)::int cnt from jsonb_array_elements(plan->c_st) e order by (e->>1)::int desc loop
        -- معلم لكل مادة في المرحلة (أو في الصف إن تعددت فصوله) حتى لا يتجاوز نصابه ٢٤ حصة
        teacher_key := r.sname || '|' || case when kpg = 1 then case when r.sname = any(shared) then 'all' else c_st end
                                              else case when r.sname = any(shared) then c_st else c_st || cls_g[i] end end;
        sub_id := (subj_map->>r.sname)::uuid;
        for n in 1..r.cnt loop
          ok := false;
          -- المعلم الأول ثم الثاني (يُنشأ عند الحاجة)؛ والمحاولة الأخيرة بلا شرط التوزيع على الأيام
          for k in 1..3 loop
            tid := nullif(tmap->>(teacher_key || '#' || least(k, 2)), '')::uuid;
            if tid is null then
              insert into public.staff(school_id, full_name, specialty, gender, title, active)
              values (p_school, coalesce((select x.n from (select 'أ. ' || names[1 + floor(random() * array_length(names,1))::int] || ' ' || fm2[1 + floor(random() * array_length(fm2,1))::int] || ' ' || fam[1 + floor(random() * array_length(fam,1))::int] n from generate_series(1, 8)) x
                                 where not exists (select 1 from public.staff z where z.school_id = p_school and z.full_name = x.n) limit 1),
                                 'أ. ' || names[1 + floor(random() * array_length(names,1))::int] || ' ' || fam[1 + floor(random() * array_length(fam,1))::int] || ' ' || (100 + floor(random() * 900))::int),
                      r.sname, case when fem then 'f' else 'm' end, case when fem then 'معلمة' else 'معلم' end, true) returning id into tid;
              insert into public.memberships(staff_id, section_id, role) values (tid, sec.id, 'teacher');
              ids := jsonb_set(ids, '{staff}', (ids->'staff') || to_jsonb(tid));
              tmap := tmap || jsonb_build_object(teacher_key || '#' || least(k, 2), tid);
            end if;
            select a.d, b.p into vd, vp from generate_series(0, 4) a(d), generate_series(0, 6) b(p)
              where not exists (select 1 from _dslot x where x.c_id = cid and x.dd = a.d and x.pp = b.p)
                and not exists (select 1 from _dbusy y where y.t_id = tid and y.dd = a.d and y.pp = b.p)
                and (k = 3 or (select count(*) from _dslot x where x.c_id = cid and x.dd = a.d and x.sb = sub_id) < case when r.cnt > 5 then 2 else 1 end)
              order by (select count(*) from _dslot x where x.c_id = cid and x.dd = a.d and x.sb = sub_id), random()
              limit 1;
            if found then
              insert into _dslot values (cid, vd, vp, sub_id, tid);
              insert into _dbusy values (tid, vd, vp);
              ok := true; exit;
            end if;
          end loop;
          if not ok then
            -- آخر حل: أي خانة فارغة في الفصل بلا معلم
            select a.d, b.p into vd, vp from generate_series(0, 4) a(d), generate_series(0, 6) b(p)
              where not exists (select 1 from _dslot x where x.c_id = cid and x.dd = a.d and x.pp = b.p) limit 1;
            if found then insert into _dslot values (cid, vd, vp, sub_id, null); end if;
          end if;
        end loop;
      end loop;
    end loop;
    insert into public.timetable_slots(version_id, class_id, day, period, subject_id, teacher_id)
    select vid, x.c_id, x.dd, x.pp, x.sb, x.t_id from _dslot x;

    -- الأسابيع والخطة
    for i in 0..(wback + 1) loop
      wnum := 10 + i;
      wst := case when i < wback then 'published' when i = wback then 'published' else 'open' end;
      insert into public.weeks(section_id, number, word, start_date, deadline, status, holidays, timetable_version_id, term_id)
      values (sec.id, wnum, words[wnum], wk0 + 7 * (i - wback), (wk0 + 7 * (i - wback) - 3)::timestamp + time '20:00', wst, '[]'::jsonb, vid, trm)
      returning id into wid;
      ids := jsonb_set(ids, '{weeks}', (ids->'weeks') || to_jsonb(wid));
      insert into public.plan_entries(week_id, class_id, day, period, subject_id, teacher_id, topic, homework, status, exec_status, updated_by, updated_at, submitted_at, approved_at)
      select wid, x.c_id, x.dd, x.pp, x.sb, x.t_id,
        case when i > wback and random() < 0.55 then '' else
          (select t.v from (select jsonb_array_elements_text(topics->(select name from public.subjects where id = x.sb)) v) t offset ((wnum + x.pp + x.dd) % greatest(1, jsonb_array_length(topics->(select name from public.subjects where id = x.sb)))) limit 1) end,
        case when random() < 0.35 and i <= wback then hw[1 + floor(random() * array_length(hw,1))::int] || (5 + floor(random() * 140))::int else '' end,
        case when i < wback then 'approved'
             when i = wback then (array['approved','approved','approved','submitted','submitted','draft'])[1 + floor(random() * 6)::int]
             else (array['empty','draft','draft','submitted'])[1 + floor(random() * 4)::int] end,
        case when i < wback then (array['done','done','done','done','done','done','modified','not_done'])[1 + floor(random() * 8)::int]
             when i = wback and x.dd < extract(dow from current_date)::int then (array['done','done','done','pending'])[1 + floor(random() * 4)::int]
             else 'pending' end,
        x.t_id, now(), case when i <= wback then now() end, case when i < wback then now() end
      from _dslot x;
      update public.plan_entries set status = 'empty', homework = '' where week_id = wid and topic = '';
    end loop;

    -- الحضور اليومي والسلوك
    insert into public.attendance(school_id, student_id, class_id, day, status, by_staff, created_by, created_at, updated_at)
    select p_school, st2.id, st2.class_id, dd::date,
      -- لكل طالب نمط ثابت: منتظم (٧٠٪)، متوسط (٢٢٪)، كثير الغياب (٨٪) — فتظهر في التقارير حالات حقيقية للمتابعة
      case when rnd < pr.p then 'present' when rnd < pr.p + (1 - pr.p) * 0.55 then 'absent' when rnd < pr.p + (1 - pr.p) * 0.85 then 'late' else 'excused' end,
      ownr, ownr, now(), now()
    from public.students st2
    cross join lateral (select case when h < 0.70 then 0.975 when h < 0.92 then 0.92 else 0.78 end p
                        from (select ('x' || substr(md5(st2.id::text), 1, 8))::bit(32)::int::numeric / 4294967296 + 0.5 h) hh) pr
    cross join generate_series(current_date - adays * 7 / 5 - 2, current_date - 1, interval '1 day') dd
    cross join lateral (select random() + 0 * extract(day from dd) rnd) rr
    where st2.class_id = any(cls_ids) and extract(dow from dd) between 0 and 4 and adays > 0;

    insert into public.behaviors(school_id, student_id, class_id, day, kind, category, points, note, referred, status, by_staff, created_at, period)
    select p_school, st2.id, st2.class_id, current_date - (1 + floor(random() * 14))::int,
      case when random() < 0.45 then 'positive' else 'negative' end, '', 0, '', false, 'open', ownr, now(), (1 + floor(random() * 7))::int
    from public.students st2 where st2.class_id = any(cls_ids) and random() < 0.12;
    update public.behaviors b set category = q.c, note = q.n, points = q.pt
    from (select b2.id, case when b2.kind = 'positive' then posc[ix] else negc[least(ix, array_length(negc,1))] end c,
                 case when b2.kind = 'positive' then posn[ix] else negn[least(ix, array_length(negn,1))] end n,
                 case when b2.kind = 'positive' then (array[1,2,2,3])[1 + floor(random() * 4)::int] else -(array[1,1,2])[1 + floor(random() * 3)::int] end pt
          from public.behaviors b2 cross join lateral (select 1 + floor(random() * array_length(posc,1))::int + 0 * length(b2.kind) ix) r
          where b2.class_id = any(cls_ids) and b2.category = '') q
    where b.id = q.id;
  end loop;

  perform public.platform_demo_triggers(true);

  select jsonb_build_object(
    'classes', jsonb_array_length(ids->'classes'), 'teachers', jsonb_array_length(ids->'staff'),
    'students', (select count(*) from public.students where class_id in (select (jsonb_array_elements_text(ids->'classes'))::uuid)),
    'weeks', jsonb_array_length(ids->'weeks'),
    'slots', (select count(*) from public.timetable_slots where version_id in (select (jsonb_array_elements_text(ids->'versions'))::uuid)),
    'no_teacher', (select count(*) from public.timetable_slots where teacher_id is null and version_id in (select (jsonb_array_elements_text(ids->'versions'))::uuid)),
    'entries', (select count(*) from public.plan_entries where week_id in (select (jsonb_array_elements_text(ids->'weeks'))::uuid)),
    'attendance', (select count(*) from public.attendance where class_id in (select (jsonb_array_elements_text(ids->'classes'))::uuid)),
    'behaviors', (select count(*) from public.behaviors where class_id in (select (jsonb_array_elements_text(ids->'classes'))::uuid))) into v_cnt;

  update public.schools set settings = jsonb_set(coalesce(settings, '{}'::jsonb), '{platform}',
    coalesce(settings->'platform', '{}'::jsonb) || jsonb_build_object('demo', ids || jsonb_build_object('on', true, 'at', now(), 'by', auth.uid(), 'opts', p_opts, 'counts', v_cnt)))
  where id = p_school;
  return v_cnt;
end $fn$;
