(() => {
  const html=document.documentElement;
  const {page,root:base}=document.body.dataset;
  const requested=new URLSearchParams(location.search).get('lang');
  let lang='en';
  try {lang=localStorage.getItem('labLang')||'en'}catch{}
  if(Object.hasOwn(window.copy,requested))lang=requested;
  if(!Object.hasOwn(window.copy,lang))lang='en';
  const tools=labSpace(lang);
  const {labels,t,link,menu,directory,copy}=tools;
  html.lang=lang==='zh'?'zh-CN':lang;
  document.title=labels[page]+' · Dream Home Labs';
  document.querySelector('header').innerHTML=`
    <div class="wrap bar">
      <a class="brand" href="${link()}"><img alt="" src="${base}assets/lab.svg">Dream Home Labs</a>
      <div class="space-tools">
        <details id="places"><summary>${directory}<span aria-hidden="true"> ⁺</span></summary><div class="place-menu">${menu}</div></details>
        <select id="locale" aria-label="${copy.language}"><option value="en">EN</option><option value="zh">中文</option><option value="de">DE</option><option value="ja">日本語</option></select>
        <button id="switch" type="button"></button>
      </div>
    </div>`;
  const footer=document.querySelector('footer');
  footer.innerHTML='<a class="link" href="'+link()+'">← '+copy.home+'</a><span>© 2026 Dream Home Labs</span><a class="link" href="#home">'+copy.top+' ↑</a>';
  const mode=document.querySelector('#switch');
  function update(){
    const day=html.dataset.theme==='day';
    mode.textContent=day?'☾':'☼';
    mode.setAttribute('aria-label',day?copy.dark:copy.light);mode.title=day?copy.dark:copy.light;
    document.querySelector('meta[name=theme-color]').content=day?'#faf9f2':'#041218';
  }
  update();
  mode.onclick=()=>{
    html.dataset.theme=html.dataset.theme==='day'?'night':'day';
    try{localStorage.setItem('labTheme',html.dataset.theme)}catch{}
    update();
  };
  const select=document.querySelector('#locale');
  select.value=lang;
  select.onchange=()=>{
    try{localStorage.setItem('labLang',select.value)}catch{}
    const url=new URL(location.href);url.searchParams.set('lang',select.value);location.href=url.href;
  };
  const places=document.querySelector('#places');
  document.addEventListener('click',e=>{if(!places.contains(e.target))places.open=false});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&places.open){places.open=false;places.querySelector('summary').focus()}});
  const root=document.querySelector('main');
  window.renderPage({...tools,root});
})();
