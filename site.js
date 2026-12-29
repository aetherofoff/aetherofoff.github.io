'use strict';
const one = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const menu = one('.menu');
const nav = one('nav');
const anchors = all('nav a');
function setMenu(open) {
  nav.classList.toggle('open',open);
  menu.setAttribute('aria-expanded',String(open));
  menu.setAttribute('aria-label',open ? 'Fermer le menu' : 'Ouvrir le menu');
  menu.querySelector('use').setAttribute('href',open ? '#close' : '#dots');
}
menu.onclick = () => setMenu(!nav.classList.contains('open'));
document.addEventListener('click', e => {
  if (!menu.contains(e.target) && nav.classList.contains('open')) setMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav.classList.contains('open')) {setMenu(false);menu.focus()}
});
const sections = anchors.map(a => one(a.hash));
function markSection() {
  let index = 0;
  sections.forEach((s,i) => {if (s.getBoundingClientRect().top <= 148) index = i;});
  if (innerHeight+scrollY >= document.documentElement.scrollHeight-4) index=sections.length-1;
  anchors.forEach((a,i) => i===index ? a.setAttribute('aria-current','location') : a.removeAttribute('aria-current'));
}
window.addEventListener('scroll',markSection,{passive:true});
window.addEventListener('resize',markSection);
markSection();

const items = all('.choices button');
const viewer = one('#viewer');
let slide = 0;
function showSlide(n){
  slide = (n+items.length)%items.length;
  const item = items[slide];
  items.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===slide)));
  const title = item.querySelector('strong').textContent;
  one('#counter').textContent = String(slide+1).padStart(2,'0')+' / 05';
  one('#picture-title').textContent=title;
  one('.shot').setAttribute('aria-label','Agrandir la capture · '+title);
  for(const img of [one('#capture'),one('#big')]){
    img.src=item.dataset.pic+'.webp';
    img.alt=item.dataset.alt;
  }
}
items.forEach((button,i)=>{
  button.onclick=()=>{
    showSlide(i);
    const photo=one('.stage');
    if(innerWidth<=720 && photo.getBoundingClientRect().top<60) photo.scrollIntoView({block:'start'});
  };
});
all('.prev').forEach(button=>button.onclick=()=>showSlide(slide-1));
all('.next').forEach(button=>button.onclick=()=>showSlide(slide+1));
one('.shot').onclick=()=>{showSlide(slide);viewer.showModal()};
for(const node of [viewer,one('.tour')]){
  node.addEventListener('keydown',e=>{
    if (!['ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();
    showSlide(slide+(e.key==='ArrowRight'?1:-1));
    if (items.includes(e.target))items[slide].focus();
  });
}
all('dialog').forEach(dialog=>{
  dialog.querySelector('.close').onclick=()=>dialog.close();
  dialog.addEventListener('click',e=>{
    if(e.target!==dialog)return;
    const rect=dialog.getBoundingClientRect();
    if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)dialog.close();
  });
});
const query=one('#query');
const clean=t=>t.toLocaleLowerCase('fr').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
const sec= new Intl.NumberFormat('fr-FR',{minimumFractionDigits:2,maximumFractionDigits:2});
let essais=[],active=null;
const clock=new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris',day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'});
const words=new Intl.ListFormat('fr',{type:'conjunction'});
const areas=['le bureau','les applications','le démarrage','le noyau','les pilotes','AetherFS','les services','le kit de développement','les essais','les outils','les composants communs','les scripts','la documentation','la recette','le projet'];
const version=x=>typeof x==='string' && /^[12]\.\d{1,2}\.\d{1,3}$/.test(x);
const timestamp=x=>typeof x==='string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(x) && Number.isFinite(Date.parse(x));
const number=(n,max=5000)=>Number.isInteger(n) && n>=0 && n<=max;
function valid(d){
  if(!d||d.schema!==1||!timestamp(d.updated)||!d.work||!d.vm)return false;
  const {vm,work,host,endurance,targeted,updated}=d;
  const c=work.checklist;
  if(!version(work.version)||!version(vm.version)||!timestamp(work.at)||!timestamp(vm.at))return false;
  if(!Array.isArray(work.areas)||work.areas.length>6||!work.areas.every(a=>number(a,areas.length-1)))return false;
  if(!Array.isArray(vm.tests)||!vm.tests.length||vm.tests.length>5000||!vm.tests.every(r=>
    Array.isArray(r)&&r.length===3&&number(r[0])&&number(r[1],1)&&(r[2]===null||number(r[2],60480000))))return false;
  const ids=vm.tests.map(r=>r[0]).filter(Boolean);
  if(new Set(ids).size!==ids.length)return false;
  if(c && (!(c.version===null||version(c.version))||![c.total,c.passed,c.blocked,c.failed,c.ongoing].every(n=>number(n))||c.passed+c.blocked+c.failed+c.ongoing>c.total))return false;
  for(const entry of [host,endurance]){
    if(entry!==null && (!entry||!timestamp(entry.at)||typeof entry.passed!=='boolean'))return false;
  }
  if(targeted && (!timestamp(targeted.at)||!version(targeted.version)||!number(targeted.kind,1)||
    !number(targeted.total)||!targeted.total||!number(targeted.passed,targeted.total)||targeted.at<=vm.at))return false;
  return updated===[work,vm,host,endurance,targeted].filter(Boolean).map(x=>x.at).sort().pop();
}
function listTests(){
  const q=clean(query.value);
  const hits=essais.filter(([name,id,,passed])=>clean(name+' '+id+' '+(passed?'réussi':'échec')).includes(q));
  one('#count').textContent=hits.length+' essai'+(hits.length>1?'s':'')+' sur '+essais.length;
  const list=one('#test-list');
  list.replaceChildren();
  hits.forEach(([name,id,seconds,passed])=>{
    const row=document.createElement('li');
    row.innerHTML='<svg aria-hidden="true"><use href="#check"/></svg><span></span><code></code>';
    if(!passed){
      row.className='error';
      row.querySelector('use').setAttribute('href','#close');
    }
    row.querySelector('span').textContent=name+(passed?'':' · Échec');
    row.querySelector('code').textContent=seconds===null?'—':sec.format(seconds)+' s';
    row.title=id;
    list.append(row);
  });
  if(!hits.length)list.textContent='Aucun résultat. Essayez « réseau », « jeu » ou « notes ».';
  list.scrollTop=0;
}
query.addEventListener('input',listTests);
all('.report').forEach(button=>button.onclick=()=>{
  query.value='';
  listTests();
  one('#results').showModal();
  query.focus({preventScroll:true});
});
const put=(s,v)=>{one(s).textContent=v};
function showTime(s,v){
  const node=one(s);
  node.dateTime=v;
  node.textContent=clock.format(new Date(v));
}
function card(id,at,title,body){
  showTime(id+' time',at);
  put(id+' h3',title);
  put(id+' p',body);
}
function verdict(s,val,label){
  const el=one(s);
  el.textContent=val?(val.passed?label:'Échec'):'À confirmer';
  el.className=val?(val.passed?'':'error'):'pending';
}
const milestones=all('.timeline details').map(el=>({
  el,code:el.querySelector('code').textContent,label:el.querySelector('small').textContent,initial:el.className
}));
function roadmap(work,vm){
  const matches=(code,v)=>code.split('.').length===3?v===code:v.startsWith(code+'.');
  const current=milestones.find(m=>matches(m.code,work.version))||
    (work.version.startsWith('1.0.')?milestones.find(m=>m.code==='1.0.1'):null);
  for(const {el,code,initial,label} of milestones){
    const live=el===current?.el;
    const verified=matches(code,vm.version);
    el.className=live?'current':verified?'past':initial==='current'?'':initial;
    el.querySelector('small').textContent=live?'En cours':verified?'Testé en VM':initial==='current'?'Jalon antérieur':label;
    if(live)el.open=true;
    else if(initial==='current')el.open=false;
  }
}
function apply(d){
  if(!valid(d))throw new Error('Données de suivi non conformes');
  const {updated,work,vm,host,endurance,targeted}=d;
  if(active&&(updated<active.updated||vm.at<active.vm.at||work.at<active.work.at))throw new Error('Ancien relevé');
  if(active&&JSON.stringify(active)===JSON.stringify(d))return;
  const changed=!active||JSON.stringify(vm)!==JSON.stringify(active.vm);
  const total=vm.tests.length,passed=vm.tests.reduce((sum,t)=>sum+t[1],0);
  essais=vm.tests.map(([id,result,t],i)=>{
    const [label,name]=catalogue[id]||['Scénario complémentaire '+(i+1),'VM-'+(i+1)];
    return [label,name,t===null?null:t/100,Boolean(result)];
  });
  put('#dev-version','v'+work.version);
  put('#vm-version',vm.version);
  put('#passed',passed);
  put('#total','/ '+total);
  one('.stat.report').classList.toggle('error',passed!==total);
  put('#report-link','Consulter les '+total+' essais');
  put('#build-title','Essais de la version '+vm.version);
  put('#suite',passed+' sur '+total);
  one('#suite').classList.toggle('error',passed!==total);
  verdict('#host',host,'Réussis');
  verdict('#endurance',endurance,'Réussie');
  showTime('#updated',updated);
  if(!active||work.version!==active.work.version||vm.version!==active.vm.version)roadmap(work,vm);
  const date=clock.format(new Date(vm.at));
  put('#results-note','Version '+vm.version+' · '+date+' (Paris) · QEMU. '+passed+' réussites sur '+total+' essais. Les durées dépendent de la machine de test. Un tiret indique une durée non mesurée.');
  if(changed && one('#results').open)listTests();
  const topics=words.format(work.areas.map(id=>areas[id]));
  card('#changes',work.at,'Développement de la '+work.version,
       topics?'Les dernières modifications enregistrées concernent '+topics+'.':'Une nouvelle étape du développement a été enregistrée.');
  const known=vm.tests.filter(t=>t[1]===1).map(t=>catalogue[t[0]]?.[1]);
  const highlight=known.includes('vingt-demarrages')&&known.includes('cent-notes')?
    ' Les essais réussis comprennent 20 démarrages à froid et 100 ouvertures de Notes.':'';
  card('#campaign',vm.at,passed+' sur '+total+' en VM',
    'La dernière campagne complète porte sur la version '+vm.version+'.'+highlight);
  if(endurance&&(!targeted||endurance.at>=targeted.at)){
    card('#milestone',endurance.at,'Endurance de la '+vm.version,endurance.passed?
      'La même image du système a tenu deux heures en machine virtuelle.':'Le test d’endurance a échoué sur cette version en machine virtuelle.');
  }else if(targeted){
    const t=targeted;
    const result=t.kind?(t.passed?'Le dernier essai de mise à jour vers la '+t.version+' a réussi en machine virtuelle.':'Le dernier essai de mise à jour vers la '+t.version+' a échoué en machine virtuelle.'):
      'Résultat du dernier contrôle ciblé sur la '+t.version+' en VM — '+t.passed+' sur '+t.total+'.';
    card('#milestone',t.at,t.kind?'Mise à jour en VM':'Essais ciblés',result+' Ce contrôle est compté séparément.');
  }else{
    card('#milestone',host?.at||vm.at,'Vérifications complémentaires',host?
      'Les essais sur la machine hôte ont '+(host.passed?'réussi':'échoué')+' pour la version '+vm.version+'.':
      'Les résultats sur la machine hôte et en endurance restent à confirmer pour cette version.');
  }
  const c=work.checklist;
  one('#checklist').hidden=!c;
  if(c){
    const parts=[c.passed+(c.passed===1?' contrôle réussi sur ':' contrôles réussis sur ')+c.total];
    if(c.blocked)parts.push(c.blocked+' bloqué'+(c.blocked>1?'s':''));
    if(c.failed)parts.push(c.failed+' en échec');
    if(c.ongoing)parts.push(c.ongoing+' en cours');
    const other=c.total-c.passed-c.failed-c.blocked-c.ongoing;
    if(other>0)parts.push(other+(other===1?' autre':' autres'));
    put('#check-title',c.version?'Recette de la '+c.version:'Recette du projet');
    put('#check-values',parts.join(' · '));
  }
  for(const a of all('#activity article').sort((a,b)=>b.querySelector('time').dateTime.localeCompare(a.querySelector('time').dateTime))){
    one('#activity').append(a);
  }
  active=d;
  markSection();
}
const cache='aether:suivi:v1';
try{apply(JSON.parse(one('#initial').textContent))}catch{one('#stale').hidden=false}
try{
  const saved=JSON.parse(localStorage.getItem(cache));
  if(saved&&valid(saved)&&(!active||saved.updated>active.updated))apply(saved);
}catch{}
let lastFetch=0,pending=false;
async function sync(){
  if(document.hidden||pending||Date.now()-lastFetch<30000)return;
  pending=true;
  lastFetch=Date.now();
  try{
    const response=await fetch('./avancement.json',{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(12000)});
    if(!response.ok)throw new Error('Indisponible');
    const data=await response.json();
    apply(data);
    one('#stale').hidden=true;
    try{localStorage.setItem(cache,JSON.stringify(data))}catch{}
  }catch{one('#stale').hidden=false}
  finally{pending=false}
}
if(location.protocol==='https:'||location.protocol==='http:'){
  sync();
  setInterval(sync,300000);
  document.addEventListener('visibilitychange',sync);
}else one('#stale').hidden=false;
