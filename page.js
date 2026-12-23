'use strict';
window.renderPage = ({root, lang, t}) => {
  const names = [t('Baseline','基准运行','Referenz','基準の実行'),t('Candidate','对照运行','Vergleich','比較する実行')];
  const topics = ['home-01','home-02','home-03','home-04','shop-01','shop-02','shop-03','shop-04','qa-01','qa-02','qa-03','qa-04'];
  const demos = ['101010100110','111011110101'].map((bits,k) =>
    topics.map((id,i) => ({id,success:bits[i]==='1',repeatedErrors:(k?'010100012001':'020312031002').charCodeAt(i)-48})));
  const demoLabel = t('Fictional example','虚构示例数据','Fiktives Beispiel','架空のサンプル');
  const choose = t('Choose JSON','选择 JSON 文件','JSON auswählen','JSON を選択');
  const tasks = t('Tasks','任务数','Aufgaben','タスク数');
  const matched = t('Matched tasks','共同任务','Gemeinsame Aufgaben','共通タスク');
  const success = t('Success rate','成功率','Erfolgsquote','成功率');
  const errors = t('Repeated errors','重复错误次数','Fehlerwiederholungen','エラーの再発回数');
  const pass = t('Pass','成功','Erfolg','成功'), fail = t('Fail','失败','Fehlschlag','失敗');
  const states = {
    improved:t('Improved','改进','Verbessert','改善'),
    regressed:t('Regressed','退步','Verschlechtert','悪化'),
    passed:t('Both passed','均成功','Beide erfolgreich','両方成功'),
    failed:t('Both failed','均失败','Beide gescheitert','両方失敗'),
    onlyA:t('Only A','仅 A 有','Nur A','A のみ'),
    onlyB:t('Only B','仅 B 有','Nur B','B のみ')
  };
  const all = t('All tasks','全部任务','Alle Aufgaben','全タスク');
  const format = t('JSON format and sample files','JSON 格式与示例文件','JSON-Format und Beispieldateien','JSON 形式とサンプルファイル');
  const noMatch = t('No shared task IDs. Choose files from the same task set.','两份文件没有相同的任务 ID，请选用同一组任务的结果。','Keine gemeinsamen IDs. Bitte zwei Läufe derselben Aufgaben wählen.','共通のタスク ID がありません。同じタスク群の結果を選択してください。');
  const ready = t('Choose both files to compare them automatically.','选好两份文件后会自动对比。','Sobald beide Dateien vorliegen, startet der Vergleich.','ファイルを 2 つ選ぶと自動で比較します。');
  const reportTitle = t('Comparison','对比结果','Vergleich','比較結果');
  const nf = new Intl.NumberFormat(lang,{maximumFractionDigits:2});
  const pct = new Intl.NumberFormat(lang,{style:'percent',maximumFractionDigits:2});
  const signed = new Intl.NumberFormat(lang,{maximumFractionDigits:2,signDisplay:'exceptZero'});
  const codes = ['A','B'];
  const rowLimit=12;
  let runs=[null,null], demo=false, pending=[0,0], model=null, page=0;
  const $=id=>root.querySelector('#bench-'+id);
  // Only static, translated interface strings go into this template. Data read
  // from files is kept as plain text, including names, identifiers and errors.
  root.innerHTML=`
    <style>
      .bench {font-variant-numeric:tabular-nums;min-width:0}
      .bench .bn-group {display:flex;align-items:center;justify-content:space-between;gap:1rem;flex-wrap:wrap}
      .bench .bn-files {margin-block:1.5rem 1rem}
      .bench .bn-slot {min-width:0;display:flex;flex-direction:column;gap:1rem}
      .bench .bn-slot strong {font-weight:560}
      .bench .bn-code {font:600 .88rem/1 monospace;display:inline-grid;place-items:center;width:2rem;aspect-ratio:1;border-radius:50%;background:var(--line);color:var(--mint);margin-inline-end:.5rem}
      .bench .bn-name {display:block;overflow-wrap:anywhere;font-size:.98rem;min-width:0;flex:1 1 11rem}
      .bench .bn-slot[data-over] {outline:2px solid var(--mint)}
      .bench .bn-error,.bench .bn-warm {color:var(--accent)}
      .bench .bn-good {color:var(--mint)}
      .bench .bn-format {padding:1.1rem 0;border-block:1px solid var(--line);margin:1.2rem 0}
      .bench .bn-format summary {font-weight:530;color:var(--mint);display:flex;gap:.8rem}
      .bench .bn-format summary:before {content:'+'}
      .bench .bn-format[open] summary:before {content:'−'}
      .bench .bn-format p {max-width:76ch;margin:1rem 0}
      .bench pre {white-space:pre-wrap;overflow-wrap:anywhere;color:var(--ink);background:var(--alt);padding:1rem;border-radius:.65rem;font-size:.94rem;line-height:1.7}
      .bench #bench-results {margin-top:2.4rem}
      .bench .bn-key {font-size:1rem;font-weight:550}
      .bench .bn-dashboard {margin-block:1.3rem}
      .bench .bn-meter {display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:.8rem;margin-top:.95rem}
      .bench .bn-bar {height:.52rem;overflow:hidden;background:var(--line);border-radius:1rem}
      .bench .bn-bar i {background:var(--mint);display:block;height:100%;border-radius:inherit}
      .bench .bn-first .bn-bar i {background:var(--muted)}
      .bench .bn-meter strong {font-size:1.15rem;font-weight:530}
      .bench .bn-delta {font-size:1rem;font-weight:600}
      .bench .bn-tools {margin:2rem 0 1rem}
      .bench .bn-tools input,.bench .bn-tools select {min-width:0;max-width:100%;flex:1 1 12rem}
      .bench .bn-scroll {overflow:auto;margin-bottom:1rem}
      .bench table {width:100%;border-collapse:collapse;text-align:start}
      .bench td,.bench th {padding:.85rem .65rem;border-bottom:1px solid var(--line);text-align:start;vertical-align:middle}
      .bench td:first-child,.bench th:first-child {padding-inline-start:0;min-width:7rem;max-width:20rem;overflow-wrap:anywhere}
      .bench th {font-size:.9rem;font-weight:550;color:var(--muted)}
      .bench td {font-size:.96rem}
      .bench td:not(:first-child) {white-space:nowrap}
      .bench button:disabled {opacity:.48;cursor:default}
      .bench .bn-pages {margin-top:.8rem}
      .bench .bn-status {min-height:1.6em;font-size:1rem}
      @media(max-width:650px){.bench .bn-group{gap:.75rem}.bench .bn-slot .secondary{width:100%}.bench .bn-dashboard,.bench .bn-files{grid-template-columns:1fr}.bench .bn-meter{gap:.5rem}.bench .bn-meter strong{font-size:1rem}}
    </style>
    <div class="eyebrow">${t('Agent evaluation','智能体评测','KI-Agenten im Test','AI エージェント評価')}</div>
    <h1>${t('Compare two runs','对比两次运行','Zwei Läufe vergleichen','2 回の実行を比較')}</h1>
    <p class="lede">${t('See which tasks improved, which regressed and where errors repeated. Files stay in this tab. No data is uploaded and no model is called.','看看哪些任务有改进、哪些退步了，哪些错误反复出现。文件只在当前标签页处理，不上传数据，不调用模型。','Welche Aufgaben gelingen jetzt besser, welche schlechter? Wo wiederholen sich Fehler? Alles läuft in diesem Tab, ohne Upload oder Modellaufruf.','改善したタスク、悪化したタスク、繰り返したエラーを確認できます。処理はこのタブ内で完結し、ファイルの送信やモデルの呼び出しはありません。')}</p>
    <div class="bench">
      <div class="grid bn-files">
        ${codes.map((c,i)=>`<div class="panel bn-slot" id="bench-slot${i}">
          <strong><span class="bn-code">${c}</span>${names[i]}</strong>
          <div class="bn-group">
            <button type="button" class="secondary" id="bench-pick${i}" aria-label="${names[i]} · ${choose}">${choose}</button>
            <input type="file" accept=".json,application/json" id="bench-file${i}" aria-label="${names[i]}" hidden>
            <bdi class="bn-name muted" id="bench-name${i}" aria-live="polite"></bdi>
          </div>
        </div>`).join('')}
      </div>
      <div class="bn-group">
        <div class="row">
          <button type="button" class="primary" id="bench-demo">${t('Try a fictional example','载入虚构示例','Fiktives Beispiel laden','架空の例を試す')}</button>
          <button type="button" class="link" id="bench-clear">${t('Clear','清空','Zurücksetzen','クリア')}</button>
        </div>
        <div class="bn-status muted" id="bench-status" role="status"></div>
      </div>
      <details class="bn-format">
        <summary>${format}</summary>
        <p>${t('Use one UTF-8 JSON array per run, with 1–10,000 tasks and up to 5 MiB per file. All three fields are required.','每次运行对应一个 UTF-8 编码的 JSON 数组，每份 1 至 10,000 项，最大 5 MiB。以下三个字段均为必填。','Pro Lauf ein JSON-Array in UTF-8 mit 1 bis 10.000 Aufgaben und höchstens 5 MiB. Alle drei Felder sind erforderlich.','実行ごとに UTF-8 の JSON 配列を用意します。各ファイルは 1～10,000 件、最大 5 MiB です。3 項目とも必須です。')}</p>
        <pre><code>[
  {"id":"home-01","success":true,"repeatedErrors":0},
  {"id":"shop-02","success":false,"repeatedErrors":2}
]</code></pre>
        <p>${t('Use a unique, case-sensitive string for id (1–160 characters after trimming). Set success to true or false. repeatedErrors counts occurrences of the same error after the first, summed within one task (integer, 0–1,000,000).','id 为区分大小写的唯一字符串，去掉首尾空白后长度为 1 至 160 个字符。success 只能填 true 或 false。repeatedErrors 填同一任务内各类错误在首次出现后再次发生的总次数，取 0 至 1,000,000 的整数。','id ist eine eindeutige Zeichenfolge mit 1–160 Zeichen ohne äußere Leerzeichen. Groß- und Kleinschreibung zählen. success ist true oder false. repeatedErrors zählt je Aufgabe für jeden Fehler alle Vorkommen nach dem ersten und summiert sie (Ganzzahl von 0 bis 1.000.000).','id は前後の空白を除き 1～160 文字の一意な文字列で、大文字と小文字を区別します。success は true または false です。repeatedErrors はタスク内で各エラーが最初の発生後に繰り返された回数の合計です（0～1,000,000 の整数）。')}</p>
        <div class="row">${codes.map((c,i)=>`<button class="link" id="bench-sample${i}" type="button">${t('Download example','下载示例','Beispiel herunterladen','サンプルを保存')} ${c} · JSON</button>`).join('')}</div>
      </details>
      <section id="bench-results" hidden>
        <div class="bn-group">
          <h2>${reportTitle}</h2>
          <button class="secondary" type="button" id="bench-export">${t('Export report','导出报告','Bericht exportieren','レポートを保存')} · JSON</button>
        </div>
        <div class="bn-group" style="margin-top:1.2rem">
          <strong id="bench-count"></strong><span class="bn-warm" id="bench-badge">${demoLabel}</span>
        </div>
        <div class="grid bn-dashboard" id="bench-stats"></div>
        <p class="muted">${t('Only matching IDs count toward totals. A failure in A followed by a pass in B is an improvement. The reverse is a regression.','只统计两组共有的任务。A 失败而 B 成功记为改进，A 成功而 B 失败记为退步。','Nur gemeinsame IDs zählen. Ein Fehlschlag in A und Erfolg in B gilt als Verbesserung, der umgekehrte Fall als Verschlechterung.','集計対象は共通の ID のみです。A で失敗し B で成功したら改善、逆の場合は悪化とします。')}</p>
        <div class="row bn-tools">
          <select id="bench-filter" aria-label="${t('Filter tasks','筛选任务','Aufgaben filtern','タスクの絞り込み')}"></select>
          <input id="bench-search" type="search" autocomplete="off" placeholder="${t('Search task ID','搜索任务 ID','Aufgaben-ID suchen','タスク ID を検索')}" aria-label="${t('Search task ID','搜索任务 ID','Aufgaben-ID suchen','タスク ID を検索')}">
        </div>
        <div class="bn-scroll" tabindex="0">
          <table aria-label="${reportTitle}"><thead><tr>
            <th scope="col">ID</th><th scope="col">A</th><th scope="col">B</th>
            <th scope="col">${errors} (A / B)</th><th scope="col">${t('Outcome','结果','Ergebnis','結果')}</th>
          </tr></thead><tbody id="bench-list"></tbody></table>
        </div>
        <div class="bn-group bn-pages">
          <span id="bench-range" role="status"></span>
          <div class="row">
            <button type="button" class="secondary" id="bench-prev">${t('Previous','上一页','Zurück','前へ')}</button>
            <button type="button" class="secondary" id="bench-next">${t('Next','下一页','Weiter','次へ')}</button>
          </div>
        </div>
      </section>
    </div>`;
  const label=(i,msg,error=false)=>{
    const name=$('name'+i);name.textContent=msg;
    name.className='bn-name '+(error?'bn-error':'muted');
  };
  const save=(name, data)=>{
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
    link.download=name+'.json';root.append(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  };
  const clear=()=>{
    demo=false;runs=[null,null];model=null;
    codes.forEach((_,i)=>{
      pending[i]++;
      $('file'+i).value='';
      label(i,t('or drop one file here','也可以拖入单个文件','oder Datei hier ablegen','またはファイルをドロップ'));
    });
    compare();
  };

  function compare(){
    $('results').hidden=true;
    $('list').replaceChildren();$('stats').replaceChildren();$('search').value='';
    model=null;
    if(!runs[0]||!runs[1]){$('status').textContent=ready;return;}
    const [A,B]=runs.map(data=>new Map(data.map(row=>[row.id,row])));
    const rows=[], counts=Object.fromEntries(Object.keys(states).map(s=>[s,0]));
    const totals=[{successes:0,repeatedErrors:0},{successes:0,repeatedErrors:0}];
    for(const id of new Set([...A.keys(),...B.keys()])){
      const a=A.get(id), b=B.get(id);
      const outcome=!a?'onlyB':!b?'onlyA':a.success?(b.success?'passed':'regressed'):(b.success?'improved':'failed');
      counts[outcome]++;
      const values=[a,b].map((item,i)=>{
        if(!item)return null;
        if(a&&b){totals[i].successes+=Number(item.success);totals[i].repeatedErrors+=item.repeatedErrors;}
        return {success:item.success,repeatedErrors:item.repeatedErrors};
      });
      rows.push({id,A:values[0],B:values[1],outcome});
    }
    const n=rows.length-counts.onlyA-counts.onlyB;
    if(!n){$('status').textContent=noMatch;return;}
    totals.forEach(r=>r.successRate=r.successes/n);
    const [a,b]=totals;
    model={fictionalExample:demo,matchedTasks:n,counts,A:a,B:b,
      change:{successPercentagePoints:(b.successes-a.successes)*100/n,repeatedErrors:b.repeatedErrors-a.repeatedErrors},tasks:rows};
    $('status').textContent=demo?demoLabel:matched+' · '+nf.format(n);
    $('badge').hidden=!demo;
    $('count').textContent=[[matched,n],...['improved','regressed','onlyA','onlyB'].map(k=>[states[k],counts[k]])]
      .filter(pair=>pair[1]).map(([name,num])=>name+' '+nf.format(num)).join('   ·   ');
    function metric(label,key,diff,isRate){
      const max=isRate?1:Math.max(1,a[key],b[key]);
      const unit=isRate?t(' pp',' 个百分点',' Pp.',' ポイント'):'';
      const tone=!diff?'muted':(diff>0)===isRate?'bn-good':'bn-warm';
      const el=document.createElement('div');el.className='panel';
      el.innerHTML=`<div class="bn-group"><div class="bn-key">${label}</div><span class="bn-delta ${tone}">${signed.format(diff)}${unit}</span></div>`+
        totals.map((r,i)=>`<div class="bn-meter ${i?'':'bn-first'}"><span>${codes[i]}</span>
          <div class="bn-bar" aria-hidden="true"><i style="width:${r[key]*100/max}%"></i></div>
          <strong>${isRate?pct.format(r[key])+' · '+r.successes+'/'+n:nf.format(r[key])}</strong></div>`).join('');
      $('stats').append(el);
    }
    metric(success,'successRate',model.change.successPercentagePoints,true);
    metric(errors,'repeatedErrors',model.change.repeatedErrors,false);
    const filter=$('filter');filter.replaceChildren(new Option(all+' · '+rows.length,''));
    for(const key of Object.keys(counts))if(counts[key])filter.add(new Option(states[key]+' · '+counts[key],key));
    $('results').hidden=false;
    renderTable();
  }

  function renderTable(index=0){
    if(!model)return;
    const query=$('search').value.trim().toLowerCase(),filter=$('filter').value;
    const matching=model.tasks.filter(r=>(!filter||filter===r.outcome)&&r.id.toLowerCase().includes(query));
    const total=matching.length;
    page=Math.min(Math.max(0,Math.ceil(total/rowLimit)-1),Math.max(0,index));
    const start=page*rowLimit, end=Math.min(start+rowLimit,total);
    const body=$('list');body.replaceChildren();
    for(const r of matching.slice(start,end)){
      const tr=body.insertRow(), status=v=>v?(v.success?pass:fail):'—';
      const values=[r.id,status(r.A),status(r.B),(r.A?.repeatedErrors??'—')+' / '+(r.B?.repeatedErrors??'—'),states[r.outcome]];
      values.forEach((v,i)=>{
        const td=tr.insertCell();td.textContent=v;
        if(!i)td.dir='auto';
        if(i===4)td.className=r.outcome==='improved'?'bn-good':r.outcome==='regressed'?'bn-warm':'muted';
      });
    }
    $('range').textContent=total?(start+1)+'–'+end+' / '+total:t('No matching tasks','没有匹配的任务','Keine passenden Aufgaben','一致するタスクはありません');
    $('prev').disabled=!page;$('next').disabled=end>=total;
  }
  async function load(i,files){
    if(!files.length)return;
    if(demo)clear();
    const token=++pending[i],file=files[0];
    runs[i]=null;compare();label(i,t('Reading…','正在读取…','Wird gelesen…','読み込み中…'));
    const problem=msg=>{if(token===pending[i])label(i,msg,true);};
    if(files.length!==1||file.size>5*1024*1024)return problem(t('Choose one file up to 5 MiB.','请选择一个不超过 5 MiB 的文件。','Eine Datei bis 5 MiB wählen.','5 MiB 以下のファイルを 1 つ選択してください。'));
    let data;
    try{
      const buf=await file.arrayBuffer();
      if(token!==pending[i])return;
      data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(buf));
    }catch{return problem(t('Cannot read UTF-8 JSON. Check the file.','无法读取，请检查文件是否为 UTF-8 编码的 JSON。','Keine lesbare JSON-Datei in UTF-8.','UTF-8 の JSON ファイルを読み込めません。'));}
    if(!Array.isArray(data)||!data.length||data.length>10000)return problem(t('Expected an array of 1–10,000 tasks.','需要包含 1 至 10,000 项任务的数组。','Ein Array mit 1 bis 10.000 Aufgaben ist erforderlich.','1～10,000 件の配列が必要です。'));
    const clean=[],ids=new Set();
    for(const row of data){
      const id=typeof row?.id==='string'?row.id.trim():'';
      const pos=t('Record','记录','Eintrag','行')+' '+(clean.length+1)+' · ';
      if(!id||id.length>320||Array.from(id).length>160||/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(id))return problem(pos+t('Invalid id','id 无效','Ungültige ID','id が無効です'));
      if(ids.has(id))return problem(pos+t('Duplicate id','id 重复','Doppelte ID','id が重複しています'));
      if(typeof row.success!=='boolean')return problem(pos+'success · true / false');
      if(!Number.isInteger(row.repeatedErrors)||row.repeatedErrors<0||row.repeatedErrors>1000000)return problem(pos+'repeatedErrors · 0–1000000');
      ids.add(id);clean.push({id,success:row.success,repeatedErrors:row.repeatedErrors});
    }
    runs[i]=clean;label(i,file.name+' · '+tasks+' '+clean.length);compare();
  }
  codes.forEach((_,i)=>{
    const input=$('file'+i),slot=$('slot'+i);
    $('pick'+i).onclick=()=>input.click();
    input.onchange=()=>{load(i,[...input.files]);input.value='';};
    slot.ondragover=e=>{e.preventDefault();slot.dataset.over='';};
    slot.ondragleave=()=>delete slot.dataset.over;
    slot.ondrop=e=>{e.preventDefault();delete slot.dataset.over;load(i,[...e.dataTransfer.files]);};
    $('sample'+i).onclick=()=>save('fictional-'+codes[i],demos[i]);
  });
  $('demo').onclick=()=>{
    clear();demo=true;runs=demos.slice();
    runs.forEach((r,i)=>label(i,demoLabel+' · '+tasks+' '+r.length));compare();
  };
  $('clear').onclick=clear;
  $('export').onclick=()=>{if(model)save((demo?'fictional-':'')+'dream-home-bench',model);};
  $('filter').onchange=()=>renderTable();
  $('search').oninput=()=>renderTable();
  $('prev').onclick=()=>renderTable(page-1);
  $('next').onclick=()=>renderTable(page+1);
  clear();
};
