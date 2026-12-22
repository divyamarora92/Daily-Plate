"""Build the offline food subset. Run from apps/web with the USDA SR Legacy ZIP path."""
import csv, hashlib, io, json, sys, zipfile
from pathlib import Path

source = Path(sys.argv[1])
assert hashlib.sha256(source.read_bytes()).hexdigest() == 'b80817294b8850530aaedf2e515c02593b1824f763a0ff356e5c2081643e6fd0'
archive = zipfile.ZipFile(source)
def rows(name):
    stream = archive.open('FoodData_Central_sr_legacy_food_csv_2018-04/' + name + '.csv')
    yield from csv.DictReader(io.TextIOWrapper(stream,encoding='utf-8-sig'))

foods = {}
for row in rows('food'):
    name = row['description'].strip()
    if int(row['food_category_id'] or 0) in [1,2,4,5,8,9,11,12,15,16,18,20] and 'babyfood' not in name.lower():
        foods[row['fdc_id']] = [name, {}]
keys=['1008','1003','1005','1004','1079','1093','1087','1089','1092','1162','2000']
for row in rows('food_nutrient'):
    if row['fdc_id'] in foods and row['nutrient_id'] in keys and row['amount']:
        foods[row['fdc_id']][1][row['nutrient_id']] = float(row['amount'])
result = []
seen=set()
for ident,(name,n) in foods.items():
    if '1008' not in n or name.lower() in seen or not 0<=n['1008']<=950 or min(n.values())<0: continue
    seen.add(name.lower())
    result.append([int(ident),name,*[n.get(key) for key in keys]])
print(len(result))
Path('src/usda.json').write_text('[\n'+',\n'.join(json.dumps(r,separators=(',',':')) for r in result)+'\n]\n')
