// Only switch links to a separate host after its certificate has been validated.
window.labSpace = function(lang) {
  const languages=['en','zh','de','ja'];
  const t=(...values)=>values[languages.indexOf(lang)]||values[0];
  const copy=window.copy[lang];
  const labels={
    docs:t('Documentation','技术文档','Dokumentation','技術資料'),
    research:t('Research notebook','研究笔记','Forschungsnotizen','研究ノート'),
    wsdm2027:'WSDM Cup 2027',
    bench:t('Agent evaluation','智能体评测','Agententests','エージェント評価'),
    api:t('Public API','开放 API','Offene API','公開 API'),
    chat:t('Review room','智能体讨论室','Diskussionsraum','議論の部屋'),
    life:t('Life assistant','生活助手','Alltagshelfer','暮らしの手帳'),
    zhizhi:copy.study,
    fish:t('Fish’s reef','大肥鱼的珊瑚礁','Fischs Korallenriff','お魚のサンゴ礁'),
    xiao:copy.xiao
  };
  const active=["docs","research","bench","api","chat","life","zhizhi","fish","xiao"];
  const base=document.body.dataset.root||'./';
  const standalone=document.body.hasAttribute('data-independent');
  const page=document.body.dataset.page;
  const local=location.protocol==='file:';
  const home=standalone||document.body.hasAttribute('data-offline')?'https://dreamhomelabs.org/':base;
  function link(dest=''){
    if(dest.startsWith('assets/'))return base+dest;
    const offline=local&&home===base;
    const query='?lang='+lang;
    if(!dest || dest[0]==='#')return home+(offline?'index.html':'')+query+dest;
    if(dest===page)return './'+(local?'index.html':'')+query;
    const key=dest==='wsdm2027'?'research':dest;
    const folder=dest==='wsdm2027'?'wsdm2027/':'';
    if(active.includes(key)&&!offline)
      return 'https://'+key+'.dreamhomelabs.org/'+folder+query;
    return home+key+'/'+folder+(offline?'index.html':'')+query;
  }
  const directory=t('Explore the lab','逛逛梦想之家','Das Labor entdecken','ラボを巡る');
  const entries=Object.keys(labels);
  const menu=entries.map(id=>'<a href="'+link(id)+'" '+(page===id?'aria-current="page"':'')+'>'+labels[id]+'</a>').join('');
  return {lang,t,copy,link,directory,labels,menu};
};
