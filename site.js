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
function listTests(){
  const q=clean(query.value);
  const hits=essais.filter(([name,id])=>clean(name+' '+id).includes(q));
  one('#count').textContent=hits.length+' essai'+(hits.length>1?'s':'')+' sur '+essais.length;
  const list=one('#test-list');
  list.replaceChildren();
  hits.forEach(([name,id,seconds])=>{
    const row=document.createElement('li');
    row.innerHTML='<svg aria-hidden="true"><use href="#check"/></svg><span></span><code></code>';
    row.querySelector('span').textContent=name;
    row.querySelector('code').textContent=sec.format(seconds)+' s';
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

