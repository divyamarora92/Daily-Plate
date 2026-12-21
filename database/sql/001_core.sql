-- Daily Plate v0.1. Empty PostgreSQL 15+ database with Supabase Auth prerequisites.
begin;
create schema plate;
revoke all on schema plate from public, anon, authenticated;
grant usage on schema plate to authenticated;
set local search_path=plate,pg_catalog;
create domain amount as numeric check(value >= 0 and value < 1000000000);
create domain positive as numeric check(value > 0 and value < 1000000000);
create domain title as text check(length(btrim(value)) between 1 and 160);

create table profiles(
 owner_id uuid primary key references auth.users(id) on delete cascade,
 zone title not null, analytics_opt_in boolean not null default false,
 state text not null default 'active' check(state in ('active','closing')),
 cursor_no bigint not null default 0 check(cursor_no>=0), created_at timestamptz not null default now()
);
create table journal_days(
 owner_id uuid references profiles on delete cascade, day date, completed_at timestamptz,
 revision bigint not null default 0 check(revision>=0), primary key(owner_id,day)
);
create table weights(
 owner_id uuid references profiles on delete cascade, day date, kg positive not null,
 revision bigint not null default 1, deleted_at timestamptz, primary key(owner_id,day)
);
create table goals(
 owner_id uuid references profiles on delete cascade, effective_on date,
 kcal positive, protein_g positive, carb_g positive, fat_g positive, fibre_g positive,
 revision bigint not null default 1, primary key(owner_id,effective_on)
);
create table sources(
 id uuid primary key, name title not null, evidence text, attribution text, reviewed_at timestamptz,
 status text not null check(status in ('pending','approved','blocked')),
 check(status<>'approved' or (nullif(btrim(evidence),'') is not null and reviewed_at is not null))
);
create table foods(
 id uuid primary key, source_id uuid not null references sources, external_key title not null,
 revision integer not null check(revision>0), name title not null, preparation title not null,
 basis_unit text not null check(basis_unit in ('g','ml','serving')),basis_qty positive not null,
 kcal amount not null,protein_g amount,carb_g amount,fat_g amount,fibre_g amount,
 reviewed_by text, reviewed_at timestamptz, status text not null check(status in ('draft','published','quarantined','retired')),
 unique(source_id,external_key,revision),
 check(status<>'published' or (reviewed_at is not null and nullif(btrim(reviewed_by),'') is not null))
);
create index food_prefix on foods(lower(name) text_pattern_ops) where status='published';
create table food_units(
 food_id uuid references foods, unit title, basis_units positive not null, primary key(food_id,unit)
);
create table labels(
 owner_id uuid references profiles on delete cascade, id uuid, revision int not null check(revision>0),
 name title not null, basis_unit text not null check(basis_unit in ('g','ml','serving')), basis_qty positive not null,
 kcal amount not null,protein_g amount,carb_g amount,fat_g amount,fibre_g amount,
 archived_at timestamptz, primary key(owner_id,id,revision)
);
create table recipes(
 owner_id uuid references profiles on delete cascade, id uuid, archived_at timestamptz,
 primary key(owner_id,id)
);
create table recipe_versions(
 owner_id uuid, recipe_id uuid, version int check(version>0), name title not null,
 cooked_g positive not null, bowl_g positive not null check(bowl_g<=cooked_g),
 created_at timestamptz not null default now(), sealed_at timestamptz,
 primary key(owner_id,recipe_id,version),
 foreign key(owner_id,recipe_id) references recipes on delete cascade
);
create table ingredients(
 owner_id uuid, recipe_id uuid, version int, line_no int check(line_no>0),
 food_id uuid references foods, label_id uuid,label_revision int, name title not null, preparation title not null,
 qty positive not null,unit title not null, edible_fraction positive not null default 1 check(edible_fraction<=1),
 kcal amount not null,protein_g amount,carb_g amount,fat_g amount,fibre_g amount,
 primary key(owner_id,recipe_id,version,line_no),
 foreign key(owner_id,recipe_id,version) references recipe_versions on delete cascade,
 foreign key(owner_id,label_id,label_revision) references labels on delete cascade,
 check((label_id is null)=(label_revision is null) and num_nonnulls(food_id,label_id)=1)
);
create table meals(
 owner_id uuid, id uuid, day date not null, slot text not null check(slot in ('breakfast','mid_morning','lunch','snacks','dinner','extras')),
 revision bigint not null check(revision>0), deleted_at timestamptz, updated_at timestamptz not null default now(),
 primary key(owner_id,id), foreign key(owner_id,day) references journal_days on delete cascade
);
create index active_meal_day on meals(owner_id,day,slot) where deleted_at is null;
create table meal_items(
 owner_id uuid,meal_id uuid,line_no int check(line_no>0),name title not null,qty positive not null,unit title not null,
 food_id uuid references foods,label_id uuid,label_revision int,recipe_id uuid,version int,
 basis jsonb not null check(jsonb_typeof(basis)='object' and basis <> '{}'::jsonb),
 kcal amount not null,protein_g amount,carb_g amount,fat_g amount,fibre_g amount,
 primary key(owner_id,meal_id,line_no),foreign key(owner_id,meal_id) references meals on delete cascade,
 foreign key(owner_id,recipe_id,version) references recipe_versions on delete cascade,
 foreign key(owner_id,label_id,label_revision) references labels on delete cascade,
 check((recipe_id is null)=(version is null) and (label_id is null)=(label_revision is null)
 and num_nonnulls(food_id,label_id,recipe_id)<=1)
);
create index recipe_repeat on meal_items(owner_id,recipe_id,meal_id) where recipe_id is not null;
create table operations(
 owner_id uuid references profiles on delete cascade,op_id uuid,seq bigint not null,
 entity title not null,record_key text not null,request jsonb not null,result jsonb not null,
 applied_at timestamptz not null default now(),primary key(owner_id,op_id),unique(owner_id,seq)
);
create table imports(
 owner_id uuid references profiles on delete cascade,id uuid,source_key title not null,format_version int not null check(format_version>0),
 status text not null check(status in ('staged','committed','failed','undone')),counts jsonb not null default '{}',
 created_at timestamptz not null default now(),primary key(owner_id,id),unique(owner_id,source_key)
);
create table import_rows(
 owner_id uuid,batch_id uuid,entity title,source_row title,record_key title not null,applied_revision bigint not null,
 prior_record jsonb,primary key(owner_id,batch_id,entity,source_row),
 foreign key(owner_id,batch_id) references imports on delete cascade
);
-- Public clients can read only their own rows. Mutations go through reviewed commands.
revoke all on all tables in schema plate from public,anon,authenticated;
do $policies$
declare t text;
begin
 foreach t in array array['profiles','journal_days','weights','goals','labels','recipes','recipe_versions',
 'ingredients','meals','meal_items','operations','imports','import_rows'] loop
 execute format('alter table plate.%I enable row level security',t);
 execute format('create policy own_read on plate.%I for select to authenticated using
 (owner_id=(select auth.uid()) and %s)',t,case when t='profiles' then 'state=''active'''
 else 'exists(select 1 from plate.profiles p where p.owner_id=(select auth.uid()))' end);
 if t not in ('operations','import_rows') then execute format('grant select on plate.%I to authenticated',t); end if;
 end loop;
end $policies$;
alter table sources enable row level security;
alter table foods enable row level security;
alter table food_units enable row level security;
-- Evidence and reviewer details stay private. Expose only projected catalogue columns.
create view catalogue with(security_barrier=true) as
 select f.id,f.name,f.preparation,f.revision,f.basis_qty,f.basis_unit,f.kcal,f.protein_g,f.carb_g,f.fat_g,f.fibre_g,
 s.name as source_name,s.attribution,f.reviewed_at,
 (select jsonb_object_agg(u.unit,u.basis_units) from plate.food_units u where u.food_id=f.id) as units
 from plate.foods f join plate.sources s on s.id=f.source_id
 where f.status='published' and s.status='approved';
grant select on catalogue to authenticated;
create function check_publication() returns trigger language plpgsql set search_path='' as $$
begin
 if new.status='published' and not exists(select 1 from plate.sources where id=new.source_id and status='approved' for share)
 then raise exception 'source approval required'; end if;
 return new;
end $$;
create trigger check_source before insert or update on foods for each row execute function check_publication();
create function freeze_version() returns trigger language plpgsql set search_path='' as $$
declare sealed timestamptz;
begin
 if tg_table_name='recipe_versions' then
   if old.sealed_at is not null then raise exception 'create a new version'; end if;
   if new.sealed_at is not null and not exists(select from plate.ingredients where owner_id=new.owner_id and recipe_id=new.recipe_id and version=new.version)
   then raise exception 'empty recipe'; end if;
 else
   if tg_op='UPDATE' then raise exception 'replace draft lines by delete and insert'; end if;
   if tg_op='DELETE' then
     select sealed_at into sealed from plate.recipe_versions where owner_id=old.owner_id and recipe_id=old.recipe_id and version=old.version for update;
     if sealed is not null then raise exception 'sealed ingredient'; end if;
     return old;
   end if;
   select sealed_at into sealed from plate.recipe_versions where owner_id=new.owner_id and recipe_id=new.recipe_id and version=new.version for update;
   if sealed is not null then raise exception 'sealed ingredient'; end if;
 end if;
 return new;
end $$;
create trigger freeze_version before update on recipe_versions for each row execute function freeze_version();
create trigger freeze_line before insert or update or delete on ingredients for each row execute function freeze_version();
create view recipe_totals with(security_invoker=true) as
 select v.owner_id,v.recipe_id,v.version,v.name,v.cooked_g,v.bowl_g,sum(i.kcal) kcal,
 case when count(*)=count(i.protein_g) then sum(i.protein_g) end protein_g,
 case when count(*)=count(i.carb_g) then sum(i.carb_g) end carb_g,
 case when count(*)=count(i.fat_g) then sum(i.fat_g) end fat_g,
 case when count(*)=count(i.fibre_g) then sum(i.fibre_g) end fibre_g
 from plate.recipe_versions v join plate.ingredients i using(owner_id,recipe_id,version)
 where v.sealed_at is not null group by v.owner_id,v.recipe_id,v.version;
create view day_totals with(security_invoker=true) as
 select d.owner_id,d.day,d.completed_at,count(*) items,sum(i.kcal) kcal,
 sum(i.protein_g) protein_g,count(*)-count(i.protein_g) missing_protein,
 sum(i.carb_g) carb_g,count(*)-count(i.carb_g) missing_carb,
 sum(i.fat_g) fat_g,count(*)-count(i.fat_g) missing_fat,
 sum(i.fibre_g) fibre_g,count(*)-count(i.fibre_g) missing_fibre
 from plate.journal_days d join plate.meals m using(owner_id,day)
 join plate.meal_items i on i.owner_id=m.owner_id and i.meal_id=m.id
 where m.deleted_at is null group by d.owner_id,d.day;
grant select on day_totals,recipe_totals to authenticated;
revoke execute on all functions in schema plate from public,anon,authenticated;
commit;
