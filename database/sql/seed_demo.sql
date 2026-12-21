-- Disposable fixtures only. The test harness provides two auth identities.
set search_path=plate,pg_catalog;
insert into profiles(owner_id,zone) values
 ('00000000-0000-4000-8000-000000000001','Asia/Kolkata'),('00000000-0000-4000-8000-000000000002','Asia/Kolkata');
insert into sources values ('00000000-0000-4000-8000-000000000003','Synthetic reference','Arithmetic test only',null,now(),'approved');
insert into foods(id,source_id,external_key,revision,name,preparation,basis_unit,basis_qty,kcal,protein_g,reviewed_by,reviewed_at,status)
select ('00000000-0000-4000-8000-'||lpad(id::text,12,'0'))::uuid,'00000000-0000-4000-8000-000000000003',id::text,1,n,prep,'g',100,k,prot,'test',now(),'published'
from (values (10,'Lentils','cooked',116,9),(11,'Oil','plain',900,0),(12,'Onion','raw',40,1),(13,'Tomato','raw',18,1),(14,'Chicken','raw edible',120,22.5)) v(id,n,prep,k,prot);
insert into labels(owner_id,id,revision,name,basis_unit,basis_qty,kcal) values
('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000004',1,'Personal label','g',100,400);
insert into recipes select owner_id,'00000000-0000-4000-8000-000000000005'::uuid from labels;
insert into recipe_versions(owner_id,recipe_id,version,name,cooked_g,bowl_g) select owner_id,id,1,'Home dal',600,150 from recipes;
insert into ingredients(owner_id,recipe_id,version,line_no,food_id,name,preparation,qty,unit,kcal,protein_g)
select owner_id,recipe_id,v.version,idx,f.id,f.name,f.preparation,q,'g',q*f.kcal/100,q*f.protein_g/100
from recipe_versions v cross join (values(1,450),(2,10),(3,70),(4,80)) x(idx,q) join foods f on f.external_key=(idx+9)::text;
update recipe_versions set sealed_at=now();
reset search_path;
