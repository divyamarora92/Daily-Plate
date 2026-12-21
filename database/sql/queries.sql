-- Read examples in an authenticated session with plate schema access.
select * from plate.week_ending(date '2026-12-27');
select * from plate.goals where owner_id=auth.uid() and effective_on<=date '2026-12-27'
order by effective_on desc limit 1;
select * from plate.catalogue where lower(name) like 'chi%' order by name,id limit 20;
select m.id,m.slot,m.revision,i.line_no,i.name,i.qty,i.unit,i.kcal
from plate.meals m join plate.meal_items i on (m.owner_id,m.id)=(i.owner_id,i.meal_id)
where m.owner_id=auth.uid() and m.day=date '2026-12-21' and m.deleted_at is null
order by m.slot,m.id,i.line_no;
