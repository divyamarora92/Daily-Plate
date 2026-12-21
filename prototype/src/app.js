const $=id=>document.getElementById(id),fmt=n=>Math.round(n).toLocaleString('en-US'),round=n=>Number(n.toFixed(1)),fixed=n=>Number(n.toFixed(5))
const paths={plus:'M12 5v14M5 12h14',minus:'M5 12h14',left:'m15 5-7 7 7 7',right:'m9 5 7 7-7 7',phone:'M7 2h10q2 0 2 2v16q0 2-2 2H7q-2 0-2-2V4q0-2 2-2M11 19h2',desktop:'M2 4h20v13H2zM12 17v4M7 21h10',moon:'M21 14A9 9 0 0 1 10 3A9 9 0 1 0 21 14Z',sun:'M7 12a5 5 0 1 0 10 0a5 5 0 1 0-10 0M12 1v2M12 21v2M1 12h2M21 12h2M4 4l2 2M18 18l2 2M20 4l-2 2M6 18l-2 2',gear:'M3 7h4m4 0h10M3 17h10m4 0h4M7 4v6h4V4zM13 14v6h4v-6z',check:'m4 12 5 5L20 6',close:'m6 6 12 12M18 6 6 18',calendar:'M4 5h16v16H4zM8 3v4M16 3v4M4 10h16',book:'M4 3h16v18H4zM8 3v18M11 8h6M11 12h5',bowl:'M2 11h20Q20 20 12 20T2 11M7 7V4m5 3V2m5 5V4',chart:'M4 20V9m5 11V4m6 16v-7m5 7V7',copy:'M8 8h12v13H8zM15 5V3H4v13h1',edit:'M4 16 17 3l4 4L8 20l-5 1zM14 6l4 4',clock:'M12 3a9 9 0 1 1-9 9 9 9 0 0 1 9-9M12 7v6l3 2',list:'M8 6h13M8 12h13M8 18h13M3 6h1M3 12h1M3 18h1'}
function icon(key){return '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[key]+'"/></svg>'}
function btn(act,label,cls='',attrs=''){return '<button class="'+cls+'" data-act="'+act+'" '+attrs+'>'+label+'</button>'}
function ib(act,key,label){return btn(act,icon(key),'ib','title="'+label+'" aria-label="'+label+'"')}
const foods=[
['Home dal','katori',150,163.6,10.5,24.895,3.0425,9.5575,'Cooked lentils, tomato, onion and oil. The 600 g cooked batch contains 654.4 kcal.'],
['Chocolate oats','bowl',300,352,13.1,45.8,12.95,5,'50 g chocolate oats with 250 ml toned milk. One bowl is assumed to weigh 300 g.'],
['Paneer bowl','bowl',200,315,19,19,18,4,'Paneer, capsicum, onion and spices. Sample values per 200 g bowl.'],
['Pomegranate','cup',200,166,3.4,37.4,2.4,8,'Edible seeds only, weighed without the peel.'],
['Boiled eggs','egg',50,78,6.3,.6,5.3,0,'Whole boiled egg without shell.'],
['Plain curd','katori',100,61,3.5,4.7,3.3,0,'Unsweetened plain curd.'],
['Sweet corn','cob',100,96,3.4,21,1.5,2.4,'Boiled edible kernels without the cob.'],
['Steamed rice','katori',150,195,4,42,.5,.6,'Cooked white rice. Use the cooked weight.'],
['Chapati','piece',40,102,4,22,.8,3,'One plain chapati made from 30 g atta, without ghee.'],
['Mixed nuts','handful',30,182,6,6.3,16.2,2.1,'Unsalted mixed nuts. One sample handful is 30 g.']]
const slots=['Breakfast','Mid-morning','Lunch','Snacks','Dinner','Extras'],nut=['Protein','Carbs','Fat','Fibre'],dayNames=['Tue','Wed','Thu','Fri','Sat','Sun','Mon'],base=[[1,0,1],[3,1,1],[4,2,3],[5,2,1],[6,2,1]]
let mode=['A','B','C'].includes(location.hash.slice(1))?location.hash.slice(1):'A',day=6,logs,done,goals,phone=false,selected=0,slot=2,qty=1,unit='portion',edit=-1,undo,timeout,origin
function reset(){logs=[[],[...base,[0,4,2],[7,4,1],[9,3,1]],[[1,0,1],[3,1,1]],[...base,[2,4,1],[8,4,2]],[],[...base,[0,4,1.5],[8,4,2],[9,3,1]],base].map(a=>a.map(x=>[...x]));done=[false,true,false,true,false,true,false];goals=[2000,115,240,65,30];day=6;undo=null}
reset()
const date=(i=day)=>dayNames[i]+', '+(15+i)+' Dec 2026',total=(i=day)=>logs[i].reduce((s,[f,m,q])=>s.map((n,k)=>n+foods[f][3+k]*q),[0,0,0,0,0]),ratio=(v,g)=>g?Math.min(100,v/g*100):0
const portion=(i,q)=>fixed(q)+' '+foods[i][1]+(q!==1?'s':'')+' · '+fixed(q*foods[i][2])+' g'
let drawings={}
function art(f){
 if(drawings[f])return drawings[f]
 let g='',baseColor=['#f5bb49','#683a29','#ba5425','#8a2036','#edefd9','#fff8ea','#f4bb2f','#f8ecd7','#e9bb76','#cf9762'][f]
 let c=['#ffd272','#e9962d','#ffdf8e','#b76522','#e57830']
 if(f===1)c=['#a96e49','#b48051','#573326','#daab78','#4a2a1f']
 if(f===3)c=['#fa7f78','#c62248','#9e153a','#f1535b','#d83449']
 if(f===6)c=['#facc36','#ffdc67','#ffa700','#ffd144','#ffed7d']
 if(f===7||f===5)c=['#efe6d8','#fffcf0','#fffefc','#f5ecdb','#f7f1e8']
 if(f===8||f===9)c=['#b76f3b','#f5d186','#bd7d45','#8b431d','#eebd72']
 for(let i=1;i<186;i++){let a=i*2.4,r=Math.sqrt(i)*5.95,x=100+r*Math.cos(a),y=100+r*Math.sin(a)
 g+='<ellipse transform="translate('+x.toFixed(1)+' '+y.toFixed(1)+') rotate('+(i*37%180)+')" rx="'+(f===8?3:f===9?10:6)+'" ry="'+([1,7,8].includes(f)?2.5:4.8)+'" fill="'+c[i%5]+'"/>'}
 if(f===2)for(let i=0;i<13;i++){let a=i*2.4,r=Math.sqrt(i)*18;g+='<g transform="translate('+(100+r*Math.cos(a))+' '+(100+r*Math.sin(a))+') rotate('+i*37+')"><rect x="-16" y="-16" width="32" height="32" rx="6" fill="#d98b34"/><rect x="-14" y="-15" width="28" height="24" rx="4" fill="#ffdc8e"/><path d="M-9 -9H5M-5 -3H8" stroke="#dd842d" stroke-width="3"/></g>'}
 if([0,2,5,7].includes(f))g+='<g fill="#2c753b" stroke="#296231" stroke-width="2"><path d="M100 96Q62 101 60 66Q92 65 100 96M102 95Q94 50 136 54Q136 88 102 95M105 98Q142 80 149 110Q115 127 105 98"/></g><path d="M88 117L101 95L127 63M101 95L69 73M101 95L139 106" fill="none" stroke="#b5db83" stroke-width="2"/>'
 if(f===0)g+='<path d="M50 114Q96 151 149 115Q110 178 50 114" fill="#a4271c"/><path d="M148 116l10-10" stroke="#4c531f" stroke-width="4"/>'
 if(f===1)for(let i=0;i<5;i++){g+='<g transform="translate('+(53+i*21)+' '+(78-28*Math.sin(.78*i))+')"><circle r="20" fill="#ffe895" stroke="#fff2c4" stroke-width="4"/><path d="M0 -10L2 -2L10 5L0 3L-9 6L-2 -2Z" fill="#c18d4c"/></g><circle cx="'+(78+i*13)+'" cy="'+(133+11*Math.cos(3*i))+'" r="12" fill="#364361" stroke="#75809b" stroke-width="2"/>'}
 if(f===4)g='<g transform="rotate(-25 100 100)">'+[62,138].map(x=>'<ellipse cx="'+x+'" cy="100" rx="38" ry="55" fill="#fffdfa"/><circle cx="'+x+'" cy="109" r="28" fill="#f6a61c" stroke="#ffda58" stroke-width="4"/>').join('')+'</g>'
 return drawings[f]='<svg class="dish" viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="98" fill="#d2cbb6"/><circle cx="100" cy="98" r="97" fill="#fffaee"/><circle cx="100" cy="100" r="87" fill="'+baseColor+'" stroke="#d9c6a8" stroke-width="2"/>'+g+'</svg>'
}
const meals=(i=day)=>slots.map((n,m)=>({n,m,rows:logs[i].map((r,k)=>[...r,k]).filter(r=>r[1]===m)}))
function group(o,detail=false){let {n,m,rows}=o,cal=rows.reduce((t,[f,,q])=>t+foods[f][3]*q,0)
 return '<div class="group"><div class="line"><b>'+n+'</b><span class="muted">'+(rows.length?fmt(cal)+' kcal':'No entries')+'</span>'+ib('add:'+m,'plus','Add to '+n)+'</div>'+rows.map(([f,,q,k])=>btn('edit:'+k,art(f)+'<span class="fill"><b>'+foods[f][0]+'</b><small>'+portion(f,q)+(detail?' · '+round(foods[f][4]*q)+' g protein':'')+'</small></span><b>'+fmt(foods[f][3]*q)+'</b>'+icon('right'),'row')).join('')+'</div>'}
const head=(title,action='')=>'<div class="line"><h2>'+title+'</h2>'+action+'</div>'
function journal(detail=false){return '<section class="card diary">'+head('Meals',btn('copy',icon('copy')+'Copy day','link',day===0||!logs[day-1].length?'disabled title="No meals available from the previous day"':''))+
 (!logs[day].length?'<p class="empty">No food logged yet. Pick a meal below to begin.</p>':'')+meals().filter(o=>o.rows.length||[0,2,3,4].includes(o.m)).map(o=>group(o,detail)).join('')+
 btn('done',icon('check')+(done[day]?'Reopen day':'Mark day complete'),'soft wide',!logs[day].length?'disabled':'')+'</section>'}
function macros(){
 return '<div class="macros">'+nut.map((n,i)=>{let v=total()[i+1],g=goals[i+1];return '<div><div class="line"><b>'+n+'</b><span>'+round(v)+' g'+(g?' <small>/ '+g+'</small>':'')+'</span></div>'+(g?'<div class="track"><i style="width:'+ratio(v,g)+'%;background:var(--chart-'+(i+1)+')"></i></div>':'')+'</div>'}).join('')+'</div>'
}
function energy(){let t=total()[0],g=goals[0],v=ratio(t,g)
return '<section class="summary"><div class="power"><div class="ring" style="--pct:'+v+'%"><div><strong>'+fmt(t)+'</strong><span>kcal logged</span></div></div><div><div class="over">DAILY ENERGY</div><h3>'+(g?fmt(Math.abs(g-t))+' kcal':'No target')+'</h3><span>'+(g?(g>=t?'remaining of ':'above ')+fmt(g)+' kcal':'Track at your pace')+'</span>'+btn('settings','Edit targets','lightlink')+'</div></div>'+macros()+'</section>'}
function week(){
 let a=logs.map((_,i)=>total(i)[0]),avg=a.filter((v,i)=>done[i]),max=Math.max(1,...a)
 return '<section class="card week">'+head('Your week',ib('insights','chart','Weekly details'))+'<p class="muted">'+(avg.length?'<b>'+fmt(avg.reduce((a,b)=>a+b,0)/avg.length)+' kcal</b> average · '+avg.length+' complete':'No completed days')+'</p><div class="bars">'+a.map((v,i)=>btn('day:'+i,'<i class="'+(done[i]?'solid':'')+'" style="height:'+Math.max(3,v/max*80)+'px"></i><span>'+dayNames[i]+'</span>',i===day?'picked':'','aria-label="'+date(i)+' · '+fmt(v)+' kcal · '+(!v?'Empty':done[i]?'Complete':'Open')+'"')).join('')+'</div><small>Solid bars count toward the average.</small></section>'
}
function favorites(){return '<section class="card saved">'+head('Saved dishes',btn('library','View all','link'))+[0,1,2].map(f=>btn('pick:'+f,art(f)+'<span class="fill"><b>'+foods[f][0]+'</b><small>'+fmt(foods[f][3])+' kcal / '+foods[f][1]+'</small></span>'+icon('plus'),'row')).join('')+'</section>'}
function dates(){return '<div class="dates">'+dayNames.map((n,i)=>btn('day:'+i,'<small>'+n+'</small><b>'+(15+i)+'</b><i>'+(done[i]?'✓':logs[i].length?'•':'')+'</i>',day===i?'active':'','aria-label="'+date(i)+'"')).join('')+'</div>'}
function switchDay(){return '<div class="choose">'+ib('prev','left','Previous day')+btn('calendar',icon('calendar')+date(),'link')+ib('next','right','Next day')+'</div>'}
function kitchen(){return '<div class="plates">'+[0,1,2].map((f,i)=>btn('pick:'+f,'<div class="foodart">'+art(f)+'</div><div class="foodlabel"><span><b>'+foods[f][0]+'</b><small>'+fmt(foods[f][3])+' kcal · '+foods[f][2]+' g</small></span>'+icon('plus')+'</div>','recipe dish'+i)).join('')+'</div>'}
function render(){
 allButtons()
 const a=mode==='A',b=mode==='B'
 let name=day===6?'Today':date().split(',')[0]+', '+(day+15)+' Dec'
 let top='<div class="top"><div class="brand">'+$('logo').innerHTML+'Daily Plate</div><div class="nav">'+btn('diary',icon('book')+'Journal','link')+btn('library',icon('bowl')+'Kitchen','link')+btn('insights',icon('chart')+'Insights','link')+'</div><div class="tools">'+ib('theme',document.documentElement.classList.contains('dark')?'sun':'moon','Switch theme')+ib('settings','gear','Sample targets')+'</div></div>'
 let title='<div class="title"><div><div class="over">'+(done[day]?'COMPLETE':'OPEN')+' &nbsp; / &nbsp; SAMPLE DAY</div><h1>'+(a?name:b?'Meal journal':'From my kitchen')+'</h1></div>'+switchDay()+btn('add',icon('plus')+'Add food','primary')+'</div>'
 let compact='<div class="quick"><div><strong>'+fmt(total()[0])+'</strong> kcal <small>logged</small></div>'+nut.map((n,i)=>'<div><small>'+n+'</small><b>'+round(total()[i+1])+' g</b></div>').join('')+'</div>'
 let body=a?energy()+'<div class="grid">'+journal()+'<aside>'+week()+favorites()+'</aside></div>':b?'<div class="grid"><aside><section class="card paper">'+head(name,ib('calendar','calendar','Choose date'))+dates()+'<p><strong>'+fmt(total()[0])+'</strong> kcal logged</p>'+macros()+btn('settings','Edit targets','link')+'</section>'+favorites()+'</aside>'+journal(true)+'</div>':kitchen()+compact+'<div class="grid">'+journal()+'<aside>'+week()+'</aside></div>'
 $('app').className=mode
 $('app').innerHTML=top+'<main>'+title+body+'<footer>Prototype only · 15–21 Dec 2026 · Estimated values and illustrative goals<br>'+btn('reset','Reset sample week','link')+btn('license','Font licences','link')+'</footer></main>'
 document.querySelector('[data-act="prev"]').disabled=day===0;document.querySelector('[data-act="next"]').disabled=day===6
}
function allButtons(){for(let el of document.querySelectorAll('.switch button'))el.setAttribute('aria-pressed',el.dataset.act==='mode:'+mode);$('device').innerHTML=icon(phone?'desktop':'phone');$('device').setAttribute('aria-pressed',phone)}
const modal=$('modal')
function show(title,body){
 modal.innerHTML='<div class="line"><h2 id="dialogName">'+title+'</h2>'+ib('close','close','Close dialog')+'</div>'+body
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
 modal.querySelector('button').focus()
}
function options(){return '<label>Meal<select id="meal">'+slots.map((s,i)=>'<option '+(i===slot?'selected':'')+'>'+s+'</option>').join('')+'</select></label>'}
function picker(saved=false){
 edit=-1;show(saved?'My kitchen':'Add food','<p class="muted">'+date()+'</p>'+options()+'<label>Search sample foods<input id="search" placeholder="Try dal, rice or oats" type="search"></label><div id="list"></div>')
 $('meal').onchange=()=>slot=$('meal').selectedIndex
 function list(){let q=$('search').value.toLowerCase().trim();$('list').innerHTML=foods.map((f,i)=>f[0].toLowerCase().includes(q)&&(!saved||i<=2)?btn('pick:'+i,art(i)+'<span class="fill"><b>'+f[0]+'</b><small>'+fmt(f[3])+' kcal · '+f[2]+' g per '+f[1]+'</small></span>'+icon('plus'),'row'):'').join('')||'<p>No match in this sample set.</p>'}
 $('search').oninput=list;list()
}
function portionForm(){
 let f=foods[selected]
 show(edit<0?'Review portion':'Edit entry','<div class="line focusfood">'+art(selected)+'<div><h3>'+f[0]+'</h3><small>'+date()+'</small></div></div>'+options()+'<label for="q">Portion</label><div class="adjust">'+ib('less','minus','Decrease portion')+'<input id="q" inputmode="decimal" type="number" min="0.01" step="any" value="'+fixed(qty)+'">'+ib('more','plus','Increase portion')+'<select aria-label="Serving unit" id="unit"><option>'+f[1]+'</option><option>grams</option></select></div><div id="values" aria-live="polite"></div><details><summary>How this is calculated</summary><p>'+f[8]+'</p><p id="formula"></p></details>'+btn('save',edit<0?'Log food':'Save changes','primary wide','id="save"')+(edit>=0?btn('delete','Delete entry','link red wide'):''))
 $('unit').selectedIndex=unit==='g'?1:0;$('meal').onchange=()=>slot=$('meal').selectedIndex
 $('unit').onchange=()=>{unit=$('unit').selectedIndex?'g':'portion';if(qty>0)$('q').value=fixed(unit==='g'?qty*f[2]:qty);preview()}
 $('q').oninput=preview;preview()
}
function preview(){let f=foods[selected],n=$('q').valueAsNumber;qty=unit==='g'?n/f[2]:n
 let ok=Number.isFinite(qty)&&qty>0&&qty<=100&&fixed(qty)>0
 $('save').disabled=!ok;$('q').setAttribute('aria-invalid',!ok)
 $('values').innerHTML=ok?'<b>'+fmt(qty*f[3])+' kcal · '+fixed(qty*f[2])+' g</b><small>'+nut.map((n,k)=>n+' '+round(qty*f[4+k])+' g').join(' · ')+'</small>':'Enter a positive amount up to 100 servings in this demo.'
 $('formula').textContent=ok?f[3]+' kcal × '+fixed(qty)+' = '+fixed(qty*f[3])+' kcal before rounding.':''
}
function note(s,revert=false){
 clearTimeout(timeout);$('toast').innerHTML='<div>'+s+(revert?btn('undo','Undo','link'):'')+ib('dismiss','close','Dismiss')+'</div>';if(!revert)timeout=setTimeout(()=>$('toast').innerHTML='',3600)
}
function change(fn,text){
 let i=day,prior=logs[i].map(r=>r.slice()),was=done[i];undo=()=>{day=i;logs[i]=prior;done[i]=was}
 fn();done[i]=false;modal.close();render();note(text+(was?' · Day reopened':''),true)
}
function guide(){
 show('Compare the layouts','<p>The same sample week runs through all three views. No real records are changed.</p>'+[
 ['A','Overview','Check energy and all four nutrients together. The journal begins lower on small screens.'],
 ['B','Journal','Inspect entries, spot a duplicate and edit lunch. The full weekly chart lives under Insights.'],
 ['C','Kitchen','Log a favourite directly from the dashboard. The layout needs useful saved recipes to earn its space.']].map(([k,n,t])=>btn('mode:'+k,'<b>'+k+' · '+n+'</b><small>'+t+'</small>','guide')).join('')+
 '<h3>Three tasks to try</h3><ol><li>Log 1.5 katoris of Home dal for lunch. Confirm that 225 g equals 245 kcal.</li><li>Find the eggs, change 3 to 2, then undo.</li><li>Open Insights. Which days count toward the average?</li></ol><p class="muted">Use Reset to compare from the same starting point. Notice how many taps each task takes and whether you can explain a portion without guessing.</p>'+btn('reset','Reset sample week','soft wide'))
}
function settings(){
 show('Sample targets','<p>Optional goals for this preview. Clear a value to hide its meter. These examples are not personal recommendations.</p><form id="targets">'+['Energy (kcal)',...nut.map(n=>n+' (g)')].map((n,i)=>'<label>'+n+'<input type="number" step="any" min=".01" max="99999" value="'+(goals[i]||'')+'"></label>').join('')+'<button class="primary wide">Apply to preview</button></form>')
 $('targets').onsubmit=e=>{e.preventDefault();goals=Array.from($('targets').querySelectorAll('input'),x=>Number(x.value));modal.close();render()}
}
function insights(){
 show('Weekly insights',week().replace(/<button[^>]+data-act="insights"[\s\S]*?<\/button>/,'')+'<p>15–21 December · Only completed days enter the average. Select a date to open that journal.</p>'+dayNames.map((n,i)=>btn('day:'+i,'<b>'+n+' '+(15+i)+'</b><span class="fill">'+(!logs[i].length?'Empty':done[i]?'Complete':'Open')+'</span><b>'+(logs[i].length?fmt(total(i)[0])+' kcal':'—')+'</b>','row')).join(''))
}
function act(s){
 let [k,value]=s.split(':'),i=Number(value)
 switch(k){
 case 'mode':mode=value;modal.close();render();window.scrollTo(0,0);break
 case 'device':phone=!phone;$('frame').classList.toggle('phone',phone);allButtons();break
 case 'theme':document.documentElement.classList.toggle('dark');render();break
 case 'guide':guide();break
 case 'settings':settings();break
 case 'license':show('Font licences','<pre id="terms"></pre>');$('terms').textContent=$('licences').content.textContent;break
 case 'insights':insights();break
 case 'calendar':show('Choose sample day','<p>15–21 December 2026</p>'+dates()+'<p>✓ Complete &nbsp; · &nbsp; • Open</p>');break
 case 'prev':case 'next':case 'day':day=k==='day'?i:day+(k==='prev'?-1:1);modal.close();render();break
 case 'diary':document.querySelector('.diary').scrollIntoView({block:'start'});break
 case 'library':case 'add':slot=Number.isFinite(i)?i:2;picker(k==='library');break
 case 'pick':if(!modal.open)slot=2;edit=-1;selected=i;qty=1;unit='portion';portionForm();break
 case 'edit':edit=i;[selected,slot,qty]=logs[day][i];unit='portion';portionForm();break
 case 'more':case 'less':{let delta=unit==='g'?25:selected===4||selected===8?1:.25;$('q').value=fixed(Math.max(delta,($('q').valueAsNumber||0)+(k==='more'?delta:-delta)));preview();break}
 case 'save':if($('save').disabled)return;change(()=>{logs[day][edit<0?logs[day].length:edit]=[selected,slot,qty]},(edit<0?'Logged':'Updated')+' · '+foods[selected][0]);break
 case 'delete':show('Delete '+foods[selected][0]+'?','<p>'+date()+' · '+slots[logs[day][edit][1]]+'</p>'+btn('close','Keep entry','soft wide')+btn('remove','Delete sample entry','link red wide'));break
 case 'remove':change(()=>logs[day].splice(edit,1),'Entry deleted');break
 case 'copy':show('Copy previous day?','<p>Add '+logs[day-1].length+' items from '+date(day-1)+' to '+date()+'? Existing items stay, including any duplicates.</p>'+btn('repeat','Add these items','primary wide'));break
 case 'repeat':change(()=>logs[day].push(...logs[day-1].map(x=>x.slice())),'Day copied');break
 case 'done':done[day]=!done[day];render();note(done[day]?'Included in the weekly average':'Removed from weekly average');break
 case 'undo':if(undo)undo();undo=null;render();note('Change undone');break
 case 'dismiss':$('toast').innerHTML='';break
 case 'close':modal.close();break
 case 'reset':modal.close();reset();render();note('Sample week reset');break
 }
}
document.addEventListener('click',e=>{let b=e.target.closest('[data-act]');if(!b||b.disabled)return;let a=b.dataset.act;act(a)
if(!b.isConnected&&!modal.open){let next=document.querySelector('#app [data-act="'+a+'"]');if(next&&!next.disabled)next.focus({preventScroll:true})}})
render()
