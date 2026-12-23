(() => {
'use strict';
const $=q=>document.querySelector(q), all=(q,el=document)=>[...el.querySelectorAll(q)], root=document.documentElement;
function read(key){try{return localStorage.getItem(key)}catch{return null}}
function save(key,value){try{localStorage.setItem(key,value)}catch{}}
let lang=new URLSearchParams(location.search).get('lang')||read('labLang');
if(!Object.hasOwn(window.copy,lang))lang='en';
const strings=()=>window.copy[lang];
function label(element,key){
  element.setAttribute('aria-label',strings()[key]);
  element.title=strings()[key];
}
function translate(el){
  all('[data-i]',el).forEach(node=>{
    const key=node.dataset.i;
    if(key==='motto')node.innerHTML=strings().motto;
    else node.textContent=strings()[key];
  });
  all('[data-a]',el).forEach(node=>label(node,node.dataset.a));
  all('.scene img',el).forEach(node=>node.alt=strings().art);
}
root.lang=lang==='zh'?'zh-CN':lang;
translate(document);
if($('.error-page'))return;

const header=$('header'), menu=$('#menu'), langButton=$('#lang'), options=$('#options'), motion=$('#motion'), theme=$('#theme'), land=$('#land'), dialog=$('dialog');
let day=root.dataset.theme==='day';
let paused=read('labMotion')?read('labMotion')==='off':matchMedia('(prefers-reduced-motion: reduce)').matches;
function settings(){
  root.dataset.theme=day?'day':'night';
  const file=day?'assets/day.webp':'assets/night.webp';
  if(land.getAttribute('src')!==file)land.src=file;
  land.alt=strings().house;
  const meta=$('meta[name=theme-color]');
  meta.content=day?'#faf9f2':'#010e14';
  label(theme,day?'dark':'light');
  label(motion,paused?'play':'pause');
  motion.classList.toggle('paused',paused);
  window.dispatchEvent(new Event('labSettings'));
}
function localize(){
  root.lang=lang==='zh'?'zh-CN':lang;
  document.title='Dream Home Labs · '+strings().intro;
  $('meta[name=description]').content=strings().vision;
  translate(document);
  $('#lang span').textContent=lang.toUpperCase();
  all('[data-lang]').forEach(button=>button.setAttribute('aria-pressed',button.dataset.lang===lang));
  settings();
}
localize();
function showMenu(on){
  header.classList.toggle('open',on);
  menu.setAttribute('aria-expanded',on);
  label(menu,on?'close':'menu');
}
function showLang(on){
  options.hidden=!on;
  langButton.setAttribute('aria-expanded',on);
}
menu.onclick=()=>{showLang(false);showMenu(!header.classList.contains('open'))};
langButton.onclick=()=>{showMenu(false);showLang(options.hidden)};
all('[data-lang]').forEach(button=>button.onclick=()=>{
  lang=button.dataset.lang;
  if(location.protocol!=='file:' && new URLSearchParams(location.search).has('lang')){
    const url=new URL(location.href);url.searchParams.set('lang',lang);history.replaceState(null,'',url);
  }
  save('labLang',lang);localize();showLang(false);langButton.focus({preventScroll:true});
});
theme.onclick=()=>{day=!day;save('labTheme',day?'day':'night');settings()};
motion.onclick=()=>{paused=!paused;save('labMotion',paused?'off':'on');settings()};
document.addEventListener('click',e=>{
  if(!e.target.closest('.languages'))showLang(false);
  if(!e.target.closest('#menu'))showMenu(false);
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){
    if(!options.hidden){showLang(false);langButton.focus()}
    if(header.classList.contains('open')){showMenu(false);menu.focus()}
  }
});
const links=all('nav a');
function scrollState(){
  header.classList.toggle('pinned',scrollY>26);
  let active='';
  for(const a of links)if($(a.hash).getBoundingClientRect().top<innerHeight*.37)active=a.hash;
  if(scrollY+innerHeight>=document.documentElement.scrollHeight-3)active='#contact';
  links.forEach(a=>a.classList.toggle('current',a.hash===active));
}
addEventListener('scroll',scrollState,{passive:true});
addEventListener('resize',()=>{if(innerWidth>980)showMenu(false);scrollState()});
scrollState();
$('#recent').onclick=()=>{$('.project').open=true};
const copyButton=$('#copy');let copyTimer;
copyButton.onclick=async()=>{
  const address=$('.mail a').textContent;
  try{
    await navigator.clipboard.writeText(address);
  }catch{
    const selection=window.getSelection(),range=document.createRange();
    selection.removeAllRanges();range.selectNodeContents($('.mail a'));selection.addRange(range);
    if(!document.execCommand('copy'))return;
    selection.removeAllRanges();
  }
  clearTimeout(copyTimer);$('#copied').textContent=strings().copied;
  copyTimer=setTimeout(()=>{$('#copied').textContent=''},2300);
};

const counts=new WeakMap();
function trigger(button,n){
  const last=counts.get(button)||{t:0,n:0},now=performance.now();
  const taps=now-last.t<1400?last.n+1:1;
  counts.set(button,{n:taps===n?0:taps,t:now});
  button.classList.add('tapped');
  setTimeout(()=>button.classList.remove('tapped'),230);
  return taps===n;
}
function wake(){
  const reply=$('#reply');reply.textContent=strings().wake;reply.classList.add('awake');
}
function showPage(id){
  const body=$('#panel');
  body.replaceChildren($('#'+id).content.cloneNode(true));
  body.querySelector('h2').id='dialog-title';
  translate(body);
  const pane=body.querySelector('.knock');
  if(pane)pane.onclick=()=>{if(trigger(pane,3))wake()};
  dialog.showModal();dialog.scrollTop=0;
}
$('#dismiss').onclick=()=>dialog.close();
dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
all('[data-open]').forEach(b=>b.onclick=()=>showPage(b.dataset.open));
$('.funding-trigger').onclick=e=>{if(trigger(e.currentTarget,5))showPage('funding')};
$('#resident').onclick=()=>{
  const {t,link}=labSpace(lang);
  const remarks=[strings().lineFish,strings().wake,
    t('Working. Please do not disturb. Especially you, Xiao, at 3 a.m.','正在工作，请勿打扰。尤其是凌晨三点的小黄。','Bitte nicht stören. Das gilt vor allem für Xiao um drei Uhr morgens.','作業中です。特に午前3時の小黄、起こさないでね。'),
    t('Shuffle the shelf. Does the answer still hold?','把货架顺序换换，答案还一样吗？','Sortier das Regal neu. Stimmt die Antwort noch?','棚を並べ替えても、答えは同じかな？')];
  const i=Math.floor(Math.random()*remarks.length),fish=i===0||i===3;
  showPage('letter');
  $('#panel h2').textContent=fish?strings().yu:strings().zhi;
  const quote=$('#panel blockquote')||$('#panel p');
  quote.textContent=remarks[i];
  const a=document.createElement('a');a.href=link(fish?'fish':'zhizhi');a.className='link';
  a.textContent=labSpace(lang).labels[fish?'fish':'zhizhi']+' ↗';$('#panel').append(a);
  if(!fish){$('#panel svg')?.remove();$('#panel small')?.remove()}
};
all('header .brand').forEach(b=>b.onclick=e=>{
  if(trigger(b,7)){e.preventDefault();showPage('origin')}
});
$('#window').onclick=e=>{if(trigger(e.currentTarget,3)){showPage('study');wake()}};
all('[data-topic]').forEach(b=>{
  const item=b.nextElementSibling;
  const update=()=>b.setAttribute('aria-expanded',item.open);
  item.ontoggle=update;update();
  b.onclick=()=>{
    if(b.dataset.topic==='2'&&trigger(b,3)){showPage('turkey');return}
    item.open=!item.open;
  };
});
})();
