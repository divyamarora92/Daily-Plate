begin;
-- Only this narrow entry point is callable by the account. Never trust owner_id from a payload.
create function plate.apply(p_op uuid,p jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 u uuid:=auth.uid(); act text:=p->>'action'; mid uuid:=(p->>'id')::uuid;
 expected bigint:=(p->>'expected')::bigint; d date:=(p->>'day')::date;
 v_seq bigint; old plate.operations%rowtype; m plate.meals%rowtype;
 v_rev bigint; reply jsonb; x jsonb; n integer:=0; src record; q plate.positive;
 f uuid; l uuid; r uuid; ver integer; lr integer; mul numeric; un text; base numeric; frac plate.positive;
begin
 if u is null or p_op is null or p is null or pg_column_size(p)>262144 then raise exception 'invalid request';end if;
 select cursor_no into v_seq from plate.profiles where owner_id=u and state='active' for update;
 if not found then raise exception 'inactive account'; end if;
 select * into old from plate.operations where owner_id=u and op_id=p_op;
 if found then
   if old.request is distinct from p then raise exception 'operation reused'; end if;
   return old.result;
 end if;
 if expected is null or expected<0 then raise exception 'missing expected revision';end if;
 if act in ('complete','reopen') then
   if act='complete' and not exists(select from plate.meals where owner_id=u and day=d and deleted_at is null) then raise exception 'empty day';end if;
   update plate.journal_days set completed_at=case when act='complete' then clock_timestamp() end,revision=revision+1
   where owner_id=u and day=d and revision=expected returning revision into v_rev;
   if not found then raise exception 'revision conflict';end if;
 elsif act in ('put','delete','restore') then
   if mid is null then raise exception 'missing meal id';end if;
   select * into m from plate.meals where owner_id=u and id=mid for update;
   if coalesce(m.revision,0)<>expected then raise exception 'revision conflict';end if;
   v_rev:=expected+1;
   if act='put' then
    if m.deleted_at is not null then raise exception 'explicit restore required';end if;
    if d is null or not isfinite(d) or jsonb_typeof(p->'items') is distinct from 'array' or jsonb_array_length(p->'items') not between 1 and 100 then raise exception 'invalid meal';end if;
    insert into plate.journal_days(owner_id,day) values(u,d) on conflict do nothing;
    insert into plate.meals(owner_id,id,day,slot,revision) values(u,mid,d,p->>'slot',v_rev)
    on conflict(owner_id,id) do update set day=excluded.day,slot=excluded.slot,revision=excluded.revision,updated_at=clock_timestamp();
    delete from plate.meal_items where owner_id=u and meal_id=mid;
    for x in select value from jsonb_array_elements(p->'items') loop
      n:=n+1; q:=(x->>'qty')::numeric; un:=x->>'unit';
      f:=(x->>'food')::uuid; l:=(x->>'label')::uuid; r:=(x->>'recipe')::uuid;
      ver:=(x->>'version')::integer;lr:=(x->>'label_revision')::integer;
      if num_nonnulls(f,l,r)<>1 or q is null or un is null then raise exception 'invalid portion';end if;
      frac:=coalesce((x->>'edible_fraction')::numeric,1);
      if frac>1 or (frac<>1 and (f is null or un<>'g')) then raise exception 'invalid yield';end if;
      if r is not null then
        select t.name,t.cooked_g,t.bowl_g,t.kcal::plate.amount as kcal,t.protein_g::plate.amount as protein_g,t.carb_g::plate.amount as carb_g,t.fat_g::plate.amount as fat_g,t.fibre_g::plate.amount as fibre_g into src from plate.recipe_totals t where owner_id=u and recipe_id=r and version=ver;
        if not found or un not in ('g','katori') then raise exception 'invalid recipe or unit';end if;
        base:=src.cooked_g; mul:=q*case when un='g' then 1 else src.bowl_g end;
      else
        if f is not null then select * into src from plate.catalogue where id=f;
        else select * into src from plate.labels where owner_id=u and id=l and revision=lr; end if;
        if not found then raise exception 'unavailable food';end if;
        base:=src.basis_qty;mul:=q*frac;
        if un<>src.basis_unit then
          if un='kg' and src.basis_unit='g' or un='l' and src.basis_unit='ml' then mul:=mul*1000;
          elsif f is not null then
            select mul*basis_units into mul from plate.food_units where food_id=f and unit=un;
            if not found then raise exception 'unsupported conversion';end if;
          else raise exception 'unsupported conversion';end if;
        end if;
      end if;
      insert into plate.meal_items(owner_id,meal_id,line_no,name,qty,unit,food_id,label_id,label_revision,recipe_id,version,basis,kcal,protein_g,carb_g,fat_g,fibre_g)
      values(u,mid,n,src.name,q,un,f,l,lr,r,ver,jsonb_build_object('source',to_jsonb(src)-'owner_id','quantity',mul,'divisor',base,'yield',frac),
      src.kcal*mul/base,src.protein_g*mul/base,src.carb_g*mul/base,src.fat_g*mul/base,src.fibre_g*mul/base);
    end loop;
   else
    if m.id is null or (act='restore')<>(m.deleted_at is not null) then raise exception 'invalid tombstone transition';end if;
    d:=m.day;
    update plate.meals set deleted_at=case when act='delete' then clock_timestamp() end,revision=v_rev,updated_at=clock_timestamp() where owner_id=u and id=mid;
   end if;
   update plate.journal_days set completed_at=null,revision=revision+1 where owner_id=u and day in (d,m.day);
 else raise exception 'unknown action';end if;
 v_seq:=v_seq+1;
 update plate.profiles set cursor_no=v_seq where owner_id=u;
 reply:=jsonb_build_object('seq',v_seq,'revision',v_rev,'day',d,'previous_day',m.day,'id',mid);
 insert into plate.operations(owner_id,op_id,seq,entity,record_key,request,result)
 values(u,p_op,v_seq,case when act in ('put','delete','restore') then 'meal' else 'day' end,
 case when act in ('put','delete','restore') then mid::text else d::text end,p,reply);
 return reply;
end $$;
revoke all on function plate.apply(uuid,jsonb) from public,anon;
grant execute on function plate.apply(uuid,jsonb) to authenticated;

create function plate.week_ending(p_end date) returns table(
 completed bigint,avg_kcal numeric,avg_protein numeric,protein_days bigint,
 avg_carb numeric,carb_days bigint,avg_fat numeric,fat_days bigint,avg_fibre numeric,fibre_days bigint)
language sql stable security invoker set search_path='' as $$
 select count(*),round(avg(kcal)),round(avg(protein_g) filter(where missing_protein=0),1),
 count(*) filter(where missing_protein=0),round(avg(carb_g) filter(where missing_carb=0),1),
 count(*) filter(where missing_carb=0),round(avg(fat_g) filter(where missing_fat=0),1),
 count(*) filter(where missing_fat=0),round(avg(fibre_g) filter(where missing_fibre=0),1),
 count(*) filter(where missing_fibre=0)
 from plate.day_totals where owner_id=auth.uid() and day between p_end-6 and p_end and completed_at is not null
$$;
revoke all on function plate.week_ending(date) from public,anon;
grant execute on function plate.week_ending(date) to authenticated;
commit;
