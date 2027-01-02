/* ぷちぷら図鑑 */
(function(){
  /* サイトのいちばん上の場所（例：/petitplalist/）。ページのURLや画像の場所は、ここをもとに作る */
  const scriptURL=new URL(document.currentScript.src);
  const ROOT=new URL('../../',scriptURL).pathname, AS=ROOT+'assets/';
  const fixA=o=>{if(Array.isArray(o)){o.forEach((v,i)=>{if(typeof v==='string'){if(v.startsWith('assets/'))o[i]=ROOT+v;}else if(v&&typeof v==='object')fixA(v);});}else if(o&&typeof o==='object'){for(const k in o){const v=o[k];if(typeof v==='string'){if(v.startsWith('assets/'))o[k]=ROOT+v;}else if(v&&typeof v==='object')fixA(v);}}};
  fixA(window.DEX);fixA(window.DEX_CRAFT);fixA(window.DEX_WEAR);
  const D=window.DEX; // {cre,dish,plants,neighbors,motions,trail,trailCats,codes,events,gacha,img}
  const CRE=D.cre, DISH=D.dish, PL=D.plants, NB=D.neighbors, MO=D.motions, TR=D.trail, TC=D.trailCats, IMG=D.img;
  const KEY='petitpla-';
  const $=s=>document.querySelector(s);
  const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const ls={get(k,d){try{const v=localStorage.getItem(KEY+k);return v==null?d:JSON.parse(v);}catch(e){return d;}},set(k,v){try{localStorage.setItem(KEY+k,JSON.stringify(v));}catch(e){}}};
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ================= records ================= */
  const SETS=['c','cmax','rainbow','p','pv','d','n','m','code','f','w','v'];
  const R={tr:ls.get('tr',{})}; SETS.forEach(k=>R[k]=new Set(ls.get(k,[])));
  const restoreRainbow=ids=>{R.rainbow=new Set(ids);R.rainbow.forEach(id=>R.c.add(id));};
  /* 旧形式で端末に残っている虹色の記録を、初回だけ読み込む */
  const oldRainbow=ls.get('crb',[]);
  if(ls.get('rainbow',null)===null&&Array.isArray(oldRainbow)&&oldRainbow.length){
    restoreRainbow(oldRainbow);
    ls.set('c',[...R.c]);
    ls.set('rainbow',[...R.rainbow]);
  }
  {const ok=new Set(CRE.map(x=>x.id));['c','cmax','rainbow'].forEach(k=>R[k].forEach(i=>{if(!ok.has(i))R[k].delete(i);}));}
  function save(){SETS.forEach(k=>ls.set(k,[...R[k]]));ls.set('tr',R.tr);document.dispatchEvent(new CustomEvent('zukan:rec'));}
  function toggle(kind,id){
    if(kind==='cmax'||kind==='rainbow'){ if(R[kind].has(id)) R[kind].delete(id); else {R[kind].add(id); R.c.add(id);} }
    else if(kind==='c'){ if(R.c.has(id)){R.c.delete(id);R.cmax.delete(id);R.rainbow.delete(id);} else R.c.add(id); }
    else if(kind==='pv'){ if(R.pv.has(id)) R.pv.delete(id); else {R.pv.add(id); R.p.add(+id.split('|')[0]);} }
    else if(kind==='p'&&R.p.has(id)){ R.p.delete(id); [...R.pv].forEach(k=>{if(k.split('|')[0]===String(id))R.pv.delete(k);}); }
    else R[kind].has(id)?R[kind].delete(id):R[kind].add(id);
    save();
  }
  window.ZUKAN={stats:()=>[R.c.size,CRE.length,R.cmax.size]};

  /* ================= theme ================= */
  const root=document.documentElement;
  function applyTheme(t){root.dataset.theme=t;const b=$('#themeBtn');b.dataset.mode=t;b.setAttribute('aria-label',t==='dark'?'ライトモードにする':'ダークモードにする');}
  applyTheme(ls.get('theme',matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'));
  $('#themeBtn').onclick=()=>{const t=root.dataset.theme==='dark'?'light':'dark';applyTheme(t);ls.set('theme',t);};

  /* ================= time helpers ================= */
  const now=new Date();
  const JST=d=>new Date(d.getTime()+9*36e5);
  const p2=n=>String(n).padStart(2,'0');
  const fmtJ=(d,seconds=false)=>{const j=JST(d);return `${j.getUTCFullYear()}/${j.getUTCMonth()+1}/${j.getUTCDate()} ${p2(j.getUTCHours())}:${p2(j.getUTCMinutes())}${seconds?':'+p2(j.getUTCSeconds()):''}`;};
  const leftTxt=ms=>{if(ms<=0)return '終了';const d=Math.floor(ms/864e5),h=Math.floor(ms%864e5/36e5);return d>0?`あと${d}日${h?h+'時間':''}`:`あと${h}時間${Math.floor(ms%36e5/6e4)}分`;};
  const CODES=D.codes.map(c=>({...c,until:c.until?new Date(c.until):null}));
  const codeLive=c=>c.until&&c.until>=Date.now(),codeT=c=>+c.until;
  const EVENTS=D.events.map(e=>({...e,from:new Date(e.from),to:e.to?new Date(e.to):null,toLate:e.toLocal?new Date(Date.parse(e.toLocal+'Z')+12*36e5):null}));
  const evState=e=>(e.to&&e.to<now)||(e.toLate&&e.toLate<now)?'end':e.from>now?'soon':'now';
  const fmtLocal=l=>{const [d,t]=l.split('T'),[y,m,dd]=d.split('-').map(Number);return `${y}/${m}/${dd} ${t.slice(0,5)}`;};

  /* ================= builders ================= */
  const RAR={'白':{t:'ノーマル',c:'r-w',o:1},'青':{t:'アンコモン',c:'r-b',o:2},'紫':{t:'レア',c:'r-p',o:3},'金':{t:'スター',c:'r-g',o:4}};
  const rarBadge=r=>'';
  const ic=(n,c='')=>`<svg class="ic ${c}" aria-hidden="true" focusable="false"><use href="#i-${n}"/></svg>`;
  const T_IC={'昼':'sun','夜':'moon','終日':'allday'},S_IC={'春':'sakura','夏':'summer','秋':'autumn','冬':'snowflake','通年':'allyear'},W_IC={'雨':'rain','雪':'snow','指定なし':'cloudsun'};
  /* 天気のアイコン（雨はまだ分からないので、前の絵のまま） */
  const WXI={'晴れ':'sun','指定なし':'sun','雪':'snow'},wxImg=w=>`<img class="ic wxi" src="${AS}img/ui/wx-${WXI[w]}.webp" alt="" width="20" height="20">`;
  const tIc=t=>ic(T_IC[t]||'allday')+t, sIc=a=>a.map(x=>ic(S_IC[x]||'allyear')).join('')+a.join('・'), wIc=w=>(WXI[w]?wxImg(w):ic(W_IC[w]||'cloudsun'))+w;
  const GLYPH={c:'check',cmax:'star',rainbow:'rainbow',p:'check',d:'check',n:'check',m:'check',code:'check',f:'check',w:'check',v:'check'};
  const appIc=(k,w=34)=>`<img class="appi" src="${AS}img/ui/${k}.webp" alt="" width="${w}" height="${w}" loading="lazy">`;
  const RANKI='<img class="rank" src="'+AS+'img/ui/rank.webp" alt="" width="16" height="16">',rank=(n=1)=>RANKI.repeat(n);
  const rec=(kind,id,on,label,cls='')=>`<button type="button" class="rec rec-${kind} ${cls}${on?' on':''}" data-rec="${kind}:${id}" aria-pressed="${on}"${kind==='cmax'?' aria-label="サイズ3"':''}><span class="mk${kind==='cmax'?' rk3':''}" aria-hidden="true">${kind==='cmax'?rank(3):ic(GLYPH[kind])}</span><small>${label}</small></button>`;

  /* ページの見かた */
  const HELP={
    'guide':[['このページで分かること','星での暮らしをはじめるときや、栽培・家具づくり・図鑑集めで迷ったときに、やり方を記事で見られます。'],['記事のさがし方','上のボタンで、読みたいジャンルをえらべます。検索のらんでは、記事の名前のほか、本文や画像に出てくる道具・素材の名前でもさがせます。'],['記事を開いたら','目次の項目をおすと、読みたいところに進めます。記事の下にある「関連する図鑑・ページ」や「関連記事」から、くわしい情報も見られます。']],
    'zukan/creatures':[['このページで分かること','ゲームの生き物を、水生生物・陸生生物・沿岸生物に分けてのせています。いる場所、出やすい季節・時間帯・天気、売ったときの値段が分かります。'],['使い方','カードをおすと、くわしい情報が出ます。「入手」「サイズ3」「レインボー」のボタンで記録できます。捕まえたときのサイズと虹色の光を見て、サイズ3とレインボーをそれぞれ記録してください。検索のらんの横のボタンで、季節や時間帯、地域（ヘシャ・タファ）、いる場所、まだ記録していないものなどにしぼりこめます。シーズン限定の生き物を外すこともできます。並べかえもできます。'],['知っておくとよいこと','記録は、このブラウザの中だけに残ります。「記録とバックアップ」のページで、記録をファイルにして残しておけます。']],
    'zukan/plants':[['このページで分かること','ゲームの中と同じように、作物・花・環境植物・素材採集の4つに分けてのせています。色や品質のちがいも見られます。作物には、畑で育てるくだものや野菜が入ります。環境植物は、木や低木など、星をかざる植物です。素材採集は、キノコや草など、とって素材にするものです。「木の実」は、ゲームの図鑑（万象フォリオ）にはのっていない、木などになる実です。'],['使い方','カードをおすと、くわしい情報が出ます。手に入れたものは、ボタンをおして記録できます。上のボタンで、作物・花・環境植物・素材採集・木の実に分けて見られます。木の詳しい画面からは、その木になる実へ進めます。']],
    'zukan/dishes':[['このページで分かること','料理ごとに、使う道具・材料・体力の回復・食べたときの効果が分かります。'],['使い方','カードをおすと、材料などがくわしく出ます。作った料理は「作成」をおして記録できます。検索のらんの横のボタンで、材料や食べたときの効果から探せます。'],['知っておくとよいこと','材料の点線の丸は、そのなかまの食材なら、どれを使ってもよいところです。「青以上」などは、その色か、それより上の品質の材料が必要という意味です。']],
    'zukan/furniture':[['このページで分かること','家具の手に入れ方と、作るのに使う素材が見られます。'],['使い方','カードをおすと、くわしい情報が出ます。持っている家具は記録できます。検索のらんの横のボタンで、手に入れ方や「自分で作れる」家具だけを出せます。'],['知っておくとよいこと','作れる家具は「材料計算のリストに入れる」をおすと、「材料計算」のページで必要な素材をまとめて計算できます。']],
    'zukan/clothes':[['このページで分かること','服・アクセ・髪型などの品質と手に入れ方が見られます。上のボタンで、ゲームのクローゼットと同じ分け方で見られます。'],['使い方','カードをおすと、色・素材・スタイルや、同じコーデセットの服が出ます。持っている服は「持ってる」をおして記録できます。'],['知っておくとよいこと','品質は、ひくい順に「普通」「上質」「こだわり」「ステラ」「ミラクル」です。「ご近所さんも」と書いてある服は、ご近所さんにも着せられます。']],
    'list/vignettes':[['このページで分かること','ヴィネット（決まったものを決まった置き方でならべると、できあがるレイアウト）の一覧です。置くものと置き方の決まり、もらえるトレイルが分かります。'],['使い方','カードをおすと、置くものと置き方の決まりが出ます。できたヴィネットは「できた」をおして記録できます。'],['知っておくとよいこと','できあがると、生き物が星にやってくるヴィネットもあります。ご近所さんの名前が書いてあるものは、そのご近所さんとの親密度がLv.3になると出てきます。']],
    'zukan/materials':[['このページで分かること','ゲームの図鑑の「その他」にあたるページです。家具を作るのに使う素材と、その素材を使う家具が見られます。'],['使い方','カードをおすと、その素材を使う家具の一覧が出ます。並べかえで、使う家具が多い順や、名前の順にできます。']],
    'list/neighbors':[['このページで分かること','住民の誕生日、どの星系から来たか、好きなものなどが見られます。'],['使い方','カードをおすと、くわしい情報が出ます。住んでいる住民は記録できます。上のボタンで「招待できる」「お話で仲間になる」に分けて見られます。検索では、好きなものの名前でも探せます。']],
    'list/islets':[['このページで分かること','星の海の旅で行ける小島の一覧です。とれるものや、出てくる生き物・住民が分かります。'],['使い方','上のボタンで、星の海ごとに分けて見られます。検索のらんの横のボタンで、小島の種類や時間帯・天気からえらべます。'],['さ迷い案内板','小島には、旅人がのこした「さ迷い案内板」があることがあります。近くの「旅人の残響」をしらべて、なぞときを手伝うと「旅する漂流星」がもらえます。なぞときがある小島は、くわしい画面にやり方を書いています。'],['知っておくとよいこと','「仮」とついている小島の名前は、正式な名前が分かるまでの仮の名前です。ゲームで名前が分かった小島は、ゲームと同じ名前とアイコンにしています。']],
    'list/motions':[['このページで分かること','モーションの一覧です。スターマーケットの交換所でマーケットゼリーと交換できるものは、交換に使う数も分かります。'],['使い方','持っているモーションは記録できます。検索のらんの横のボタンで「入手まだ」「交換できるもの」「はじめから持っているもの」だけを出せます。']],
    'list/trail':[['このページで分かること','ゲームの「トレイルノート」にあるトレイルの一覧です。それぞれの段階のめあての数と、もらえるトレイル・ルカの数が分かります。'],['使い方','足あとをおすと、その段階までクリアしたことになります。最後にクリアした足あとをもう一度おすと、1つ前にもどります。上のボタンでなかまをえらんだり、「未完了」「進行中」でしぼりこんだりできます。'],['知っておくとよいこと','「仮」の印があるものは、まだたしかめていない数が入っています。数が分からない段階は、数を出していません。']],
    'calc':[['このページで分かること','作りたい家具と数をえらぶと、必要な素材の数をまとめて出します。'],['使い方','家具の名前で検索して「＋」をおすと、リストに入ります。数は「−」「＋」で変えられます。家具のくわしい情報にある「材料計算のリストに入れる」からも入れられます。'],['知っておくとよいこと','リストは、このブラウザの中に残ります。']],
    'info/events':[['このページで分かること','今やっているイベントと、これからはじまるイベント、キュリオモールの商品が分かります。'],['使い方','それぞれのイベントの期間と、もらえるごほうびが見られます。'],['知っておくとよいこと','時間は、とくに書いていなければ日本時間です。']],
    'info/gacha':[['このページで分かること','「星海の呼び舟」に今出ているものと、これから出るものが分かります。'],['使い方','それぞれの期間と、出てくるものが見られます。']],
    'info/codes':[['このページで分かること','今使える交換コードと、もらえるものが分かります。'],['使い方','「コピー」をおして、ゲームの中か、公式サイトの交換ページで入力します。受け取ったら「受取済み」をおすと、そのコードは「受取済み」のところへ移ります。まちがえておしたときは、もう一度おすともどります。'],['知っておくとよいこと','コードは「有効なコード」と「期限切れ」に分けています。期限が近いコードは、残りの時間の色が変わります。期限がまだ分からないコードは「期限はしらべ中」と出ます。']],
    'record':[['このページで分かること','生き物・植物・料理などを、それぞれどれだけ集めたかが見られます。'],['使い方','記録をファイルにして残したり、そのファイルから記録をもどしたりできます。'],['知っておくとよいこと','記録は、このブラウザの中だけに残ります。ブラウザのデータを消すと記録も消えるので、ときどきバックアップをとっておくと安心です。']]
  };
  /* 今のページの名前（例：info/codes）。前の「#/info/codes」の形で開いたときは、新しいURLに直す */
  const curKey=()=>{let p=decodeURI(location.pathname);p=p.startsWith(ROOT)?p.slice(ROOT.length):'';p=p.replace(/index\.html$/,'').replace(/^\/+|\/+$/g,'');return p||'home';};
  const U=k=>{k=String(k||'').replace(/^\/+|\/+$/g,'');if(!k||k==='home')return ROOT;if(typeof SEG!=='undefined'&&SEG[k])k=k+'/'+SEG[k][0][0];return ROOT+k+'/';};
  const helpKey=()=>{let k=curKey();if(typeof SEG!=='undefined'&&SEG[k])k=k+'/'+SEG[k][0][0];return k;};
  const helpSeen=()=>{const v=ls.get('help',[]);return Array.isArray(v)?v:[];};
  const helpBtn=()=>{const k=helpKey();return HELP[k]?`<button type="button" class="ph-help${helpSeen().includes(k)?'':' new'}" data-help="${k}" aria-haspopup="dialog"><span class="hq" aria-hidden="true">?</span>このページの見かた</button>`:'';};
  const helpBody=k=>`<p class="d-no">このページの見かた</p><h2 class="d-name">${esc(document.querySelector('.ph-ja')?.textContent||'')}</h2>${HELP[k].map(([h,t])=>`<h3 class="d-h">${h}</h3><p class="help-t">${t}</p>`).join('')}`;
  document.addEventListener('click',e=>{const b=e.target.closest('[data-help]');if(!b)return;const k=b.dataset.help;if(!HELP[k])return;const v=helpSeen();if(!v.includes(k)){v.push(k);ls.set('help',v);}b.classList.remove('new');openDetail(()=>helpBody(k),'このページの見かた');});
  const head=(en,ja,sub)=>`<section class="ph" data-sec="${curKey().split('/')[0].replace(/[^a-z]/g,'')}"><div class="wrap"><p class="ph-en">${en}</p><h1 class="ph-ja">${ja}</h1>${sub?`<p class="ph-sub">${sub}</p>`:''}${helpBtn()}</div></section>`;
  const SEGI={creatures:'cre',plants:'plant',dishes:'dish',furniture:'furn',clothes:'wear',materials:'other'};
const catIc=k=>SEGI[k]?`<i class="sgi ic-${SEGI[k]}" aria-hidden="true"></i>`:'';
const seg=(items,cur,base)=>`<div class="wrap"><nav class="seg" aria-label="切り替え">${items.map(([k,l])=>`<a href="#/${base}/${k}" class="${cur===k?'on':''}" ${cur===k?'aria-current="page"':''}>${catIc(k)}${l}</a>`).join('')}</nav></div>`;
  const pct=(a,b)=>b?Math.round(a/b*100):0;
  const meter=(a,b,label,cls='')=>`<div class="meter ${cls}"><div class="meter-top"><span>${label}</span><b>${a}<small>/${b}</small></b></div><div class="bar" role="progressbar" aria-label="${label.replace(/<[^>]+>/g,'')}" aria-valuenow="${pct(a,b)}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct(a,b)}%"></i></div></div>`;
  let io; function reveal(el,animate=true){ const xs=el.querySelectorAll('.rv:not(.in)'); if(!animate||reduce||!('IntersectionObserver' in window)){xs.forEach(c=>c.classList.add('in'));return;} if(!io)io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}}),{rootMargin:'0px 0px -4% 0px'}); xs.forEach(c=>io.observe(c)); }
  const XSVG='<svg class="x" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  const fchip=c=>`<button type="button" class="fchip" data-f="${c[0]}" data-v="${c[1]||''}" aria-pressed="false">${c[2]}</button>`;
  const FSVG='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></svg>';
  const isGrouped=chips=>!!(chips&&chips.length&&Array.isArray(chips[0][1]));
  const kana=t=>t.replace(/[\u3041-\u3096]/g,c=>String.fromCharCode(c.charCodeAt(0)+96)).toLowerCase();
  /* 検索のことば：スペースで区切ると「ぜんぶふくむ」。前に「-」（スマホの「ー」も）をつけると、そのことばをふくむものをのぞく */
  const qParse=v=>{const inc=[],exc=[];kana(v).split(/\s+/).forEach(w=>{const m=w.match(/^[-－−ー]+(.+)$/);if(m)exc.push(m[1]);else if(w&&!/^[-－−ー]+$/.test(w))inc.push(w);});return inc.length||exc.length?{inc,exc}:null;};
  const qHit=(t,q)=>{t=kana(t);return q.inc.every(w=>t.includes(w))&&!q.exc.some(w=>t.includes(w));};
  function searchBar(ph,chips){const G=isGrouped(chips);return `<div class="toolbar"><div class="wrap"><div class="sbar"><label class="search"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><span class="sr">検索</span><input class="q" type="search" placeholder="${ph}" autocomplete="off"></label>${G?`<button type="button" class="fbtn" aria-haspopup="dialog">${FSVG}<span>絞り込み</span><b class="fbadge" hidden></b></button>`:''}</div>${!G&&chips&&chips.length?`<div class="fchips">${chips.map(fchip).join('')}</div>`:''}${G?'<div class="factive" hidden></div>':''}<p class="qtip">スペースで区切ると、ぜんぶふくむものをさがせます。前に「-」をつけると、そのことばをふくむものを、のぞけます</p><div class="listhead"><span class="rc"><b>0</b> 件</span><span class="sortSlot"></span></div></div></div>`;}

  function listView(el,o){
    const st={q:'',f:{},cat:o.cats?o.cats[0][0]:null,sort:o.sorts?o.sorts[0][0]:null,n:60,cnt:0};
    if(INIT_F){Object.assign(st.f,INIT_F);INIT_F=null;}
    const G=isGrouped(o.chips)?o.chips:null, ALL=G?G.flatMap(g=>g[1]):(o.chips||[]);
    const onOf=c=>st.f[c[0]]===(c[1]||true), plain=h=>h.replace(/<[^>]*>/g,'');
    el.insertAdjacentHTML('beforeend',(o.cats?`<div class="wrap"><div class="subcats" role="tablist">${o.cats.map(([k,l])=>`<button type="button" role="tab" data-cat="${k}" class="${st.cat===k?'on':''}" aria-selected="${st.cat===k}">${l}</button>`).join('')}</div></div>`:'')+searchBar(o.ph,o.chips)+`<main class="wrap">${o.top||''}<ul class="list ${o.cls||''}"></ul><div class="more-wrap"></div></main>`);
    const L=el.querySelector('.list'), M=el.querySelector('.more-wrap');
    if(o.sorts){el.querySelector('.sortSlot').innerHTML=`<label class="sortbox">並び替え <select>${o.sorts.map(s=>`<option value="${s[0]}">${s[1]}</option>`).join('')}</select></label>`;el.querySelector('.sortbox select').onchange=e=>{st.sort=e.target.value;st.n=60;draw();};}
    function draw(animate=true){
      let xs=o.items.filter(x=>(!st.cat||st.cat==='all'||o.catOf(x)===st.cat)&&(!st.q||qHit(o.text(x),st.q))&&o.pass(x,st.f));
      if(o.sorter)xs=[...xs].sort(o.sorter[st.sort]);
      el.querySelector('.rc b').textContent=st.cnt=xs.length;sync();
      L.innerHTML=xs.length?xs.slice(0,st.n).map(o.card).join(''):`<li class="empty">条件に合うものがありません</li>`;
      M.innerHTML=xs.length>st.n?`<button type="button" class="btn more">もっと見る（あと${xs.length-st.n}件）</button>`:'';
      reveal(L,animate);
    }
    M.onclick=e=>{if(e.target.closest('.more')){st.n+=60;draw();}};
    el.querySelector('input.q').oninput=e=>{st.q=qParse(e.target.value.trim());el.querySelector('.toolbar').classList.toggle('has-q',!!e.target.value.trim());st.n=60;draw();};
    /* 絞り込み：チップ・シート・選択中の条件の表示をそろえる */
    const sheetOpen=()=>$('#detailBody').dataset.filter==='1';
    function sync(){
      const scope=[el,...(sheetOpen()?[$('#detailBody')]:[])];
      scope.forEach(r=>r.querySelectorAll('.fchip[data-f]').forEach(x=>{const on=st.f[x.dataset.f]===(x.dataset.v||true);x.classList.toggle('on',on);x.setAttribute('aria-pressed',on);}));
      if(!G)return;
      const act=ALL.filter(onOf),fa=el.querySelector('.factive'),bd=el.querySelector('.fbadge');
      fa.hidden=!act.length;
      fa.innerHTML=act.map(c=>`<button type="button" class="fx" data-x="${c[0]}" aria-label="${esc(plain(c[2]))}の条件を外す">${c[2]}${XSVG}</button>`).join('')+(act.length>1?'<button type="button" class="fclear" data-clear>ぜんぶ外す</button>':'');
      bd.hidden=!act.length;bd.textContent=act.length;
      el.querySelector('.fbtn').setAttribute('aria-label',act.length?`絞り込み（${act.length}この条件をえらんでいます）`:'絞り込み');
      if(sheetOpen()){const d=$('#detailBody [data-done]');d&&(d.textContent=st.cnt?`${st.cnt}件を表示`:'見つかりません（条件をへらしてください）');const r=$('#detailBody [data-clear]');r&&(r.disabled=!act.length);}
    }
    const setF=(f,v)=>{v=v||true;st.f[f]=st.f[f]===v?undefined:v;st.n=60;draw();};
    el.querySelectorAll('.fchips [data-f]').forEach(b=>b.onclick=()=>setF(b.dataset.f,b.dataset.v));
    if(G){
      el.querySelector('.factive').onclick=e=>{const x=e.target.closest('[data-x]');if(x){st.f[x.dataset.x]=undefined;}else if(e.target.closest('[data-clear]')){st.f={};}else return;st.n=60;draw();};
      el.querySelector('.fbtn').onclick=()=>{openDetail(()=>`<p class="d-no">${esc(plain(el.querySelector('.ph-ja')?.innerHTML||''))}</p><h2 class="d-name">絞り込み</h2>${G.map(([lab,items])=>{const one=items.length>1&&new Set(items.map(c=>c[0])).size===1;return `<section class="fgrp" aria-label="${lab}"><h3 class="d-h">${lab}${one?'<small>どれか1つ</small>':''}</h3><div class="fopts">${items.map(fchip).join('')}</div></section>`;}).join('')}<div class="fs-foot"><button type="button" class="btn" data-clear>リセット</button><button type="button" class="btn solid" data-done></button></div>`,'絞り込み');
        const B=$('#detailBody');B.dataset.filter='1';
        B.onclick=e=>{const c=e.target.closest('[data-f]');if(c){setF(c.dataset.f,c.dataset.v);return;}if(e.target.closest('[data-clear]')){st.f={};st.n=60;draw();return;}if(e.target.closest('[data-done]'))closeDetail();};
        sync();};
    }
    el.querySelectorAll('[data-cat]').forEach(b=>b.onclick=()=>{st.cat=b.dataset.cat;el.querySelectorAll('[data-cat]').forEach(x=>{x.classList.toggle('on',x===b);x.setAttribute('aria-selected',x===b);});st.n=60;draw();});
    L.addEventListener('click',e=>{const h=e.target.closest('[data-open]');if(h&&o.detail&&!e.target.closest('[data-rec],[data-step]'))openDetail(()=>o.detail(o.items.find(x=>String(x.id)===h.dataset.open)));});
    draw(); return draw;
  }

  /* ================= creatures ================= */
  const CATN={fish:'水生生物',bug:'陸生生物',shore:'沿岸生物'};
  const CNO={};['fish','bug','shore'].forEach(c=>{let i=0;CRE.filter(x=>x.cat===c).sort((a,b)=>a.id-b.id).forEach(x=>CNO[x.id]=x.nono?'???':String(++i).padStart(3,'0'));});
  const limTag=x=>x.limited==='snow'?`<span class="lim">${ic('snowflake')}雪見シーズン限定</span>`:'';
  const condTags=x=>[x.place,tIc(x.time),sIc(x.season),x.weather!=='指定なし'?wIc(x.weather):null].filter(Boolean).map(t=>`<span>${t}</span>`).join('');
  const creatureRecords=(id,cls='')=>rec('c',id,R.c.has(id),'入手',cls)
    +rec('cmax',id,R.cmax.has(id),'サイズ3','gold '+cls)
    +rec('rainbow',id,R.rainbow.has(id),'レインボー','rainbow '+cls);
  function creCard(x,i){
    return `<li class="card cre rv${R.c.has(x.id)?' got':''}${R.cmax.has(x.id)?' max':''}${R.rainbow.has(x.id)?' rb':''}" style="--i:${i%12}"><button type="button" class="hit" data-open="${x.id}" aria-label="${esc(x.name.ja)}の詳細を見る"></button>
      <div class="thumb ${RAR[x.rarity]?.c||''}"><img src="${x.img}" alt="" loading="lazy" width="56" height="56"></div>
      <div class="body"><div class="meta"><span class="no">${CATN[x.cat]} No.${CNO[x.id]}</span>${rarBadge(x.rarity)}${limTag(x)}</div><h2 class="name">${esc(x.name.ja)}</h2><p class="tags">${condTags(x)}</p></div>
      <div class="recs row">${creatureRecords(x.id)}</div></li>`;}
  const twinNote=x=>CRE.filter(y=>y.id!==x.id&&y.name.ja===x.name.ja).map(y=>`<p class="note">※ 同じ名前の、ちがう生き物がいます（${CATN[y.cat]} No.${CNO[y.id]}・${y.season.join('・')}・${y.time}・${esc(y.area)}）。出てくる季節・時間・場所で見分けられます。</p>`).join('');
  const creIslets=x=>{const is=(window.DEX_CRAFT?DEX_CRAFT.islets:[]).filter(i=>i.cre.includes(x.id));return is.length?`<h3 class="d-h">星の海の旅で出てくる小島</h3><div class="pref">${is.map(i=>`<button type="button" class="ptag go" data-go="i:${i.id}">${esc(i.name)}</button>`).join('')}</div>`:'';};
  function creDetail(x){const P=x.price.concat([null,null,null]).slice(0,3);
    return `<div class="d-hero ${RAR[x.rarity]?.c||''}"><img src="${x.img}" alt="" width="128" height="128"></div>
      <p class="d-no">${CATN[x.cat]} ・ No.${CNO[x.id]}</p><h2 class="d-name">${esc(x.name.ja)}</h2><div class="d-badges">${rarBadge(x.rarity)}${limTag(x)}</div>
      <div class="d-recs">${creatureRecords(x.id,'lg')}</div>
      <dl class="d-grid"><div><dt>生息環境</dt><dd>${x.place}</dd></div><div><dt>時間帯</dt><dd>${tIc(x.time)}</dd></div><div><dt>季節</dt><dd>${sIc(x.season)}</dd></div><div><dt>天気</dt><dd>${x.weather==='指定なし'?wxImg('晴れ')+'指定なし':wIc(x.weather)}</dd></div><div><dt>地域</dt><dd>${x.area}</dd></div><div><dt>サイズ</dt><dd>${x.size||'しらべ中'}</dd></div></dl>${x.note?`<p class="note">※ ${esc(x.note)}</p>`:''}
      <h3 class="d-h">売ったときの値段（サイズ別）</h3><div class="stars s3">${['1','2','3'].map((s,i)=>`<div><span aria-label="${'サイズ'+s}">${rank(i+1)}</span>${P[i]!=null?`<b>${P[i]}</b>`:'<b class="tbd">しらべ中</b>'}</div>`).join('')}</div>${twinNote(x)}${creIslets(x)}`;}
  const creAreas=[
    ['area','ヘシャ','ヘシャの星'],
    ['area','タファ','タファの星'],
    ['area','ヘシャ・スターランド特産','ヘシャのスターランド'],
    ['area','タファ・スターランド特産','タファのスターランド'],
    ['area','star','スターランド特産すべて'],
  ];
  const creAreaMatches=(area,choice)=>{
    if(choice==='star')return area.endsWith('スターランド特産');
    if(area===choice)return true;
    if(choice.endsWith('スターランド特産'))return area==='全地域・スターランド特産';
    return area==='全地域';
  };
  const creChips=[['記録',[['un','','入手まだ'],['nomax','',rank(3)+'サイズ3まだ'],['rainbow','got',ic('rainbow')+'レインボー入手済み'],['rainbow','missing',ic('rainbow')+'レインボーまだ']]],['季節',[['season','春',sIc(['春'])],['season','夏',sIc(['夏'])],['season','冬',sIc(['冬'])]]],...(CRE.some(x=>x.limited)?[['イベント',[['lim','',ic('snowflake')+'シーズン限定だけ'],['lim','no','シーズン限定を除く']]]]:[]),['地域',creAreas],['生息環境',[['place','潮間帯','潮間帯'],['place','近海','近海'],['place','川','川'],['place','山の湖','山の湖'],['place','平原の湖','平原の湖'],['place','滝の下流','滝の下流'],['place','空中','空中'],['place','木の幹','木の幹'],['place','草地','草地'],['place','花のそば','花のそば'],['place','低木のそば','低木のそば'],['place','作物の近く','作物の近く'],['place','鉱石','鉱石'],['place','崖','崖']]],['時間帯',['昼','夜','終日'].map(t=>['time',t,tIc(t)])],['天気',[['weather','雨',wIc('雨')],['weather','雪',wIc('雪')]]]];
  const crePass=(x,f)=>(!f.un||!R.c.has(x.id))&&(!f.nomax||!R.cmax.has(x.id))&&(!f.rainbow||R.rainbow.has(x.id)===(f.rainbow==='got'))&&(!f.lim||(f.lim==='no'?!x.limited:x.limited))&&(!f.area||creAreaMatches(x.area,f.area))&&(!f.place||x.place===f.place)&&(!f.season||x.season.includes(f.season)||x.season.includes('通年'))&&(!f.time||x.time===f.time)&&(!f.weather||x.weather===f.weather);
  const creaturesPage=el=>{el.innerHTML=head('Creatures','生物図鑑','入手・サイズ3・レインボーを記録できます。');
    return listView(el,{items:CRE,cats:[['all','すべて'],['fish','水生生物'],['bug','陸生生物'],['shore','沿岸生物']],catOf:x=>x.cat,text:x=>x.name.ja+(x.oldName||'')+x.place,ph:'名前・場所で検索',chips:creChips,pass:crePass,
      sorts:[['no','図鑑順'],['rar','レア度順'],['price','高く売れる順']],sorter:{no:(a,b)=>a.id-b.id,rar:(a,b)=>(RAR[b.rarity]?.o||0)-(RAR[a.rarity]?.o||0)||a.id-b.id,price:(a,b)=>(b.price.at(-1)||0)-(a.price.at(-1)||0)},card:creCard,detail:creDetail});};

  /* ================= plants ================= */
  const PCAT=x=>x.nodex?'木の実':x.cat==='花'?'花':x.cat==='樹木・環境'?'環境植物':x.cat==='素材採集'?'素材採集':'作物';
  const TMP='<p class="note tmp">※ 正式版でしらべ中の項目があります。</p>';
  const tmpTag='<span class="tmp-tag">仮</span>';
  const fmtH=h=>h>=24&&h%24===0?`${h/24}日`:`${h}時間`;
  const pImg=x=>{const m=IMG.plant[x.id];if(!m)return null;return m.base||(m.colors[0]&&m.colors[0].src)||null;};
  const NOIMG=''+AS+'img/ui/noimage.webp',noImg=(w=128)=>`<img class="noimg" src="${NOIMG}" alt="画像なし" width="${w}" height="${w}">`;
  const thumbOr=(src,txt,cls='')=>`<div class="thumb ${cls}"><img src="${src||NOIMG}" alt="" loading="lazy" width="56" height="56"${src?'':' class="noimg"'}></div>`;
  function plCard(x,i){const g=R.p.has(x.id),m=IMG.plant[x.id]||{forms:[],colors:[]};
    const growth=x.crop&&x.days?`${x.days}日`:x.grow?fmtH(x.grow.h):'';
    const [pvn,pvt]=pvCount(x);
    const sub=(m.colors.length?`${m.colors.length}色`:m.forms.length?`品質${m.forms.length+1}段階`:esc(x.how||'手に入れ方はしらべ中'))+(pvt&&pvn?`</span><span class="pvc">記録 ${pvn}/${pvt}`:'')+(growth?`</span><span>成長 ${growth}`:'');
    return `<li class="card rv${g?' got':''}" style="--i:${i%12}"><button type="button" class="hit" data-open="${x.id}" aria-label="${esc(x.name)}の詳細を見る"></button>
      ${thumbOr(pImg(x),x.name,x.rar.length?RAR[x.rar.at(-1)]?.c||'':'')}<div class="body"><div class="meta"><span class="no">${PCAT(x)}</span></div><h2 class="name">${esc(x.name)}</h2><p class="tags"><span>${sub}</span></p></div>
      <div class="recs">${rec('p',x.id,g,'入手')}</div></li>`;}
  const bGrid=()=>{const c=24,r=[];for(let y=0;y<5;y++)for(let x=0;x<5;x++){const inn=x>0&&x<4&&y>0&&y<4,ctr=x===2&&y===2,k=inn&&!ctr?((x+y)%2?'b':'a'):'e';r.push(`<rect x="${x*c+1}" y="${y*c+1}" width="${c-2}" height="${c-2}" rx="5" class="bg-${k}"/>`);}return `<svg viewBox="0 0 120 120" width="150" height="150" role="img" aria-label="2色の花を3×3にたがいちがいに植え、まん中とまわりのマスをあけた図">${r.join('')}</svg>`;};
  const qGrid=mix=>{const c=36,r=[];for(let y=0;y<3;y++)for(let x=0;x<3;x++){const k=mix&&(x+y)%2?'b':'a';r.push(`<rect x="${x*c+2}" y="${y*c+2}" width="${c-4}" height="${c-4}" rx="7" class="q-${k}"/>`);}return `<svg viewBox="0 0 112 112" width="104" height="104" role="img" aria-label="${mix?'2種類の作物をたがいちがいに植えた図':'同じ作物をまとめて植えた図'}">${r.join('')}</svg>`;};
  const flTag=n=>{const pl=PL.filter(x=>n.endsWith(x.name)).sort((a,b)=>b.name.length-a.name.length)[0];if(!pl)return `<span class="ptag">${esc(n)}</span>`;
    const c=n.slice(0,-pl.name.length).replace(/の$/,'').replace(/い$/,'').replace(/色$/,'')||({ストック:'紫'})[n],v=c&&((IMG.plant[pl.id]||{}).colors||[]).find(y=>y.label===c||y.label===c+'色');
    return goI('p',pl.id,n,'',v?v.src:pImg(pl));};
  const CROWN_FL={'赤':'ピンクのコウシンバラ・ピンクのストック・赤いヒマワリ・赤いキングプロテア・ヘシャの花木','黄':'黄色いユリ・黄色いデイジー・黄色いダリア・オレンジのダリア・イチョウの木','青':'青いコウシンバラ・青いアガパンサス・バイオレットパープルのデイジー・スカイブルーのフウリンソウ','水色':'水色のフウリンソウ・水色のユリ・水色のデイジー・水色のコウシンバラ','緑か水色':'緑のヒマワリ・ライムカラーのデイジー・ライムカラーのアマリリス・スギの木・水色のフウリンソウ','紫':'ストック・紫のキングプロテア・紫のマツバボタン・紫のアガパンサス'};
  /* 色・形・レインボーごとの入手記録（キー：植物の番号|種類|名前） */
  const pvKey=(x,k,l)=>`${x.id}|${k}|${l}`;
  const pvBtn=(x,k,l,inner)=>{const key=pvKey(x,k,l),on=R.pv.has(key);return `<button type="button" class="vbtn${on?' on':''}" data-rec="pv:${esc(key)}" aria-pressed="${on}" aria-label="${esc(l)}を${on?'入手済み':'まだ'}として記録">${inner}<span class="vck" aria-hidden="true">${ic('check')}</span></button>`;};
  const pvKeys=x=>{const m=IMG.plant[x.id]||{forms:[],colors:[]};return [...(m.colors.length?m.colors.map(c=>pvKey(x,'c',c.label)):[]),...(x.crop||m.forms.length?[pvKey(x,'f',x.name),...m.forms.map(f=>pvKey(x,'f',f.label))]:[]),...((x.crop&&x.crop.crowns)||[]).map(r=>pvKey(x,'r',r.n))];};
  const pvCount=x=>{const ks=pvKeys(x);return [ks.filter(k=>R.pv.has(k)).length,ks.length];};
  const cropBox=(x,m)=>{const c=x.crop,sd=c.seed||{},ci=m.crowns||[],price=Object.fromEntries(c.sell);
    const used=[...new Set((c.crowns||[]).map(r=>r.c))];
    const ft=(src,l)=>`<li>${pvBtn(x,'f',l,`<div class="vimg">${src?`<img src="${src}" alt="" width="64" height="64" loading="lazy">`:''}</div><span>${esc(l)}</span>${price[l]!=null?`<b class="vp">${price[l]}</b>`:''}`)}</li>`;
    const forms=[[m.base,x.name],...m.forms.map(f=>[f.src,f.label])].sort((a,b)=>(price[a[1]]??0)-(price[b[1]]??0));
    return `<h3 class="d-h">種と育て方</h3><dl class="d-grid"><div class="w"><dt>種の手に入れ方</dt><dd>${esc(sd.from||'しらべ中')}</dd></div>${sd.price!=null?`<div><dt>種の値段</dt><dd>1こ ${sd.price}コイン</dd></div><div><dt>1日に買える種</dt><dd>${sd.day}こまで</dd></div>`:''}${sd.lv!=null?`<div><dt>育てられるレベル</dt><dd>${sd.lv?`栽培レベル ${sd.lv} から`:'最初から'}</dd></div>`:''}${x.days?`<div><dt>育つまでの日数</dt><dd>${x.days}日</dd></div>`:c.h?`<div><dt>育つまでの時間 ${tmpTag}</dt><dd>${fmtH(c.h)}</dd></div>`:''}<div><dt>とれる回数</dt><dd>${c.rounds>1?`${c.rounds}回とるとかれる`:'1回とると、なくなる'}</dd></div><div><dt>1回にとれる数</dt><dd>いちばん多くて${c.max}こ</dd></div></dl>
    <h3 class="d-h">形と売値</h3><ul class="variants vprice">${forms.map(([src,l])=>ft(src,l)).join('')}</ul>
    <p class="note">数字は、グレンマートで売ったときの値段です。青果市では、日によって、この半分から2倍くらいまで変わります。</p>
    ${c.crowns?.length?`<h3 class="d-h">レインボーの王様作物</h3><ul class="crowns">${c.crowns.map((r,i)=>`<li>${pvBtn(x,'r',r.n,`${ci[i]?`<img src="${ci[i]}" alt="" width="56" height="56" loading="lazy">`:''}<span><b>${esc(r.n)}の王様${esc(x.name)}</b><small>まわりに<em>${esc(r.c)}</em>の植物${r.k}本が目安</small></span><i>${r.p}</i>`)}</li>`).join('')}</ul>
    <p class="note">栽培能力が最大になると、夢幻の王様作物のかわりに、レインボーの王様作物ができることがあります。夢幻の王様作物そのものは、いりません。夢幻を植えてレインボーにするのではなく、夢幻と同じ植え方（大きな作物・変わった作物・種）で育てると、夢幻のかわりにレインボーができます。夢幻の王様作物を育てているあいだ、まわりにその色の植物を植えておくと、その色ができる確率が上がります。かならずその色になるわけではありません。植物の本数と、花や木をどの色として数えるかは、目安です。植え方も一例です。右の数字は売値です。</p>
    <details class="crown-fl"><summary>何色の植物になるの？</summary><dl class="d-grid">${used.map(k=>`<div class="w"><dt>${k}の植物</dt><dd class="pref">${CROWN_FL[k].split('・').map(flTag).join('')}</dd></div>`).join('')}</dl></details>`:''}
    <h3 class="d-h">変わった作物・大きな作物・夢幻の王様作物の作り方</h3>
    <div class="qhow"><figure>${qGrid(1)}<figcaption><b>変わった作物</b>ちがう種類の作物を、となりどうしに植える</figcaption></figure><figure>${qGrid(0)}<figcaption><b>大きな作物</b>同じ種類の作物を、まとめて植える</figcaption></figure></div>
    <p class="note">図と下の説明の植え方は、どれも一例です。ほかの植え方でも、できることがあります。</p>
    <ul class="dots qnote"><li><b>変わった作物</b>：ちがう作物をたがいちがいに植えて、毎日水をあげると、色や形がかわった実になることがあります。</li>
    <li><b>大きな作物</b>：同じ作物をならべて植えて、毎日水をあげると、ふつうより大きな実になることがあります。ぎっしり植えると虫がつきやすいので、土をかわかさないようにして、虫は虫捕り網でつかまえましょう。</li>
    <li><b>夢幻の王様作物</b>（栽培レベル6から）：4マス（たて2×よこ2）の畑の中に、実がなった同じ作物の「大きな作物」と「変わった作物」を植えておきます。のこりの2マスに同じ作物の種をまいて育てると、新しく実る作物が、4マス分の夢幻の王様作物になることがあります。夢幻の王様作物は、まわり4マスの畑の栄養を使って育ちます。種が1つだけでも、できることがあります。そのときは、大きな作物・変わった作物・種の3マスを「L」の形にならべて、4マス目は空けておきます。空けたマスには何も植えず、花や雑草が生えないようにしておきましょう。置き方の一例として、L字を4つ作って、十字の形に植えた花のまわりにならべる置き方でも、できたという報告があります。このときは、空けるマスをどれも外側の角にして、花のとなりにならないようにします。3マスでできるのが、もとからそう作られているのか、ゲームの不具合なのかは分かっていません。3マスと4マスのどちらができやすいかも、まだ分かっていません。</li>
    <li>どれも、かならずできるわけではありません。できなかったら、もう一度育てましょう。</li></ul>
    <h3 class="d-h">変わった作物・大きな作物の使いみち</h3>
    <p class="pref"><b>栽培レベルを上げるときに使う</b></p><ul class="lvlist"><li><b>Lv.4</b><span>変わった作物を2こ収穫する</span></li><li><b>Lv.5</b><span>大きな作物を2こ収穫する</span></li><li><b>Lv.8</b><span>変わった作物を5こ収穫する</span></li><li><b>Lv.11</b><span>変わった作物と大きな作物を、10こずつ収穫する</span></li></ul>
    <dl class="d-grid"><div class="w"><dt>料理</dt><dd>料理の材料になります。これがないと作れない料理もあります。</dd></div>
    <div class="w"><dt>体力</dt><dd>大きな作物は、食べたときに体力がたくさん回復します（トマトは15、大きなトマトは35）。</dd></div></dl>
    <p class="note">畑のきほんや、種ごとの育てられるレベルは、攻略ガイドの<a href="${ROOT}guide/farming/">栽培のページ</a>にまとめています。</p>`;};
  const breedRows=(x,pairs=x.breed)=>`<ul class="breed">${pairs.map(([a,b,c])=>{const cs=(IMG.plant[x.id]||{}).colors||[],f=l=>{const m=cs.find(y=>y.label===l);return m?`<img src="${m.src}" alt="" width="28" height="28" loading="lazy">`:'';};return `<li><span>${f(a)}${esc(a)}</span><i>＋</i><span>${f(b)}${esc(b)}</span><i>→</i><b>${f(c)}${esc(c)}</b></li>`;}).join('')}</ul>`;
  const breedPending=x=>x.breedPending?.length?`<p class="note">報告のあった組み合わせです。ゲームでしらべています。</p>${breedRows(x,x.breedPending)}`:'';
  function plDetail(x){const g=R.p.has(x.id),m=IMG.plant[x.id]||{forms:[],colors:[]};
    const tile=(src,l)=>`<li><div class="vimg">${src?`<img src="${src}" alt="" width="64" height="64">`:''}</div><span>${esc(l)}</span></li>`;
    const vtile=(k,src,l)=>`<li>${pvBtn(x,k,l,`<div class="vimg">${src?`<img src="${src}" alt="" width="64" height="64">`:''}</div><span>${esc(l)}</span>`)}</li>`;
    const [pvn,pvt]=pvCount(x);
    return `<div class="d-hero ${x.rar.length?RAR[x.rar.at(-1)]?.c||'':''}">${pImg(x)?`<img src="${pImg(x)}" alt="" width="128" height="128">`:noImg()}</div><p class="d-no">植物 ・ ${PCAT(x)}</p><h2 class="d-name">${esc(x.name)}</h2>
      <div class="d-recs">${rec('p',x.id,g,'入手','lg')}</div>${pvt?`<p class="pv-sum">色・形の記録 <b>${pvn}</b> / ${pvt}　<small>下の画像をおすと、1つずつ記録できます</small></p>`:''}
      <dl class="d-grid"><div class="w"><dt>入手方法</dt><dd>${esc(x.how||'しらべ中')}</dd></div>${x.gal?`<div><dt>もとの星（原産星系）</dt><dd>${esc(x.gal)}</dd></div>`:''}${x.days&&!x.crop?`<div><dt>育つまでの日数</dt><dd>${x.days}日</dd></div>`:''}${x.eat?`<div class="w"><dt>食べたとき</dt><dd>${esc(x.eat)}</dd></div>`:''}</dl>
      ${x.mat&&MAi[x.mat]?`<h3 class="d-h">切るとときどき手に入る素材</h3><p class="pref">${go('m',x.mat,MAi[x.mat].name)}</p>`:''}
      ${x.fruit&&PLi[x.fruit]?`<h3 class="d-h">木になる実</h3><p class="pref">${go('p',x.fruit,PLi[x.fruit].name)}</p>`:''}${x.tree&&PLi[x.tree]?`<h3 class="d-h">この実がなる木</h3><p class="pref">${go('p',x.tree,PLi[x.tree].name)}</p>`:''}${x.stock?`<h3 class="d-h">${esc(x.stock.gal)}の星で育つ株</h3><ul class="variants">${tile(x.stock.img,x.stock.name)}</ul><p class="note">${esc(x.stock.name)}は、${esc(x.stock.how)}。</p>`:''}
      ${x.grow?`<h3 class="d-h">育て方 ${tmpTag}</h3><dl class="d-grid"><div><dt>育つまでの時間</dt><dd>${fmtH(x.grow.h)}</dd></div><div><dt>種の値段</dt><dd>${x.grow.seed}</dd></div><div><dt>売ったときの値段（目安）</dt><dd>${x.grow.price}</dd></div><div><dt>育てられるレベル</dt><dd>${x.grow.lv!=null?`栽培レベル ${x.grow.lv} から`:'しらべ中'}</dd></div></dl>${TMP}`:''}
      ${x.crop?cropBox(x,m):m.forms.length?`<h3 class="d-h">品質のちがい</h3><ul class="variants">${vtile('f',m.base,x.name)}${m.forms.map(f=>vtile('f',f.src,f.label)).join('')}</ul>`:''}
      ${m.colors.length?`<h3 class="d-h">色（${m.colors.length}色）</h3><ul class="variants">${m.colors.map(c=>vtile('c',c.src,c.label)).join('')}</ul>`:''}
      ${x.breed?.length||x.breedPending?.length?`<h3 class="d-h">かけあわせ（交配）</h3>${x.breed.length?breedRows(x):''}${breedPending(x)}<p class="note">左の2色をかけ合わせると、右の色が生まれます。</p><h3 class="d-h">かけあわせの植え方（一例）</h3><figure class="bgrid">${bGrid()}<figcaption><span><i class="bg-a"></i>1つめの色</span><span><i class="bg-b"></i>2つめの色</span><span><i class="bg-e"></i>あけておくマス</span></figcaption></figure><p class="note">植え方の一例です。かけ合わせたい2色の花を、3×3のマスに、たがいちがいになるように植えます。まん中と、まわりのマスはあけておきます。あいているマスに、新しい色の花が生えてくることがあります。</p>`:''}
      ${!pImg(x)?'<p class="note">※ 画像は準備中です。</p>':''}${x.nodex?'<p class="note">※ ゲームの図鑑（万象フォリオ）にはのっていません。手に入れたかどうかを記録できるように、このサイトでのせています。</p>':''}<p class="note">いちばん上の「入手」は、色や形がちがっても同じ種類をまとめて1つとして記録します。色・形・レインボーは、それぞれの画像をおすと1つずつ記録できます。1つでも記録すると、「入手」も記録されます。</p>`;}
  const plantsPage=el=>{el.innerHTML=head('Plants','植物図鑑','色や品質がちがうものも、同じ種類ごとにまとめています。');
    return listView(el,{items:PL,cats:[['all','すべて'],['作物','作物'],['花','花'],['環境植物','環境植物'],['素材採集','素材採集'],['木の実','木の実']],catOf:PCAT,text:x=>x.name+(x.oldName||'')+x.colors.join(''),ph:'名前・色で検索',chips:[['un','','入手まだ'],['pvun','','色・形がそろっていない']],pass:(x,f)=>(!f.un||!R.p.has(x.id))&&(!f.pvun||(([n,t])=>t&&n<t)(pvCount(x))),card:plCard,detail:plDetail});};

  /* ================= dishes ================= */
  const QL={'青':'青以上','紫':'紫以上','金':'金以上'};
  /* 材料の画像：p=植物の番号、c=生き物の番号。g=1 は「なかま」の例として出す画像 */
  const ING_IMG={'コムギ':{p:23},'小麦':{p:23},'米':{p:9},'イネ':{p:9},'トマト':{p:4},'トウモロコシ':{p:29},
    'タケノコ':{p:2},'メロン':{p:24},'ジャガイモ':{p:25},'トウガラシ':{p:7},'イチゴ':{p:3},'ニンジン':{p:26},'キュウリ':{p:30},'ニンニク':{p:32},'ブルーベリー':{p:34},'キャベツ':{p:28},'リンゴ':{p:1},'スモモ':{p:41},'サボテンの実':{p:6},'アボカド':{p:5},'マンゴー':{p:46},'パイナップル':{p:8},
    'イセエビ':{c:43063},'ウニ':{c:43014},'エビ':{c:43055},
    '魚類':{i:'fish'},'淡水魚':{i:'fish'},'海魚':{i:'fish'},'海鮮':{i:'sea'},'魚介類':{i:'sea'},'貝類':{i:'shell'},'カニ類':{i:'crab'},'エビ類':{i:'shrimp'},
    '果実類':{i:'fruit'},'赤い果物':{i:'fruit',t:'r'},'黄色い果物':{i:'fruit',t:'y'},'緑の果物':{i:'fruit',t:'g'},'青い果物':{i:'fruit',t:'b'},
    '野菜類':{i:'veg'},'赤い野菜':{i:'veg',t:'r'},'黄色い野菜':{i:'veg',t:'y'},'緑の野菜':{i:'veg',t:'g'},'穀物類':{i:'grain'},'花':{i:'flower'},'花類':{i:'flower'},'キノコ':{i:'mushroom'},'キノコ類':{i:'mushroom'},
    'ナス':{p:31},'ドラゴンフルーツ':{p:33},'卵':{s:'egg'},'ミルク':{s:'milk'},'肉':{s:'meat'},'肉類':{s:'meat'},'なんでも':{i:'any'}};
  const ingMatches=(n,q)=>n.includes(q)||(n==='イネ'&&q==='米')||(n==='米'&&q==='イネ')||(n==='小麦'&&q==='コムギ');
  const ingSrc=n=>{const m=ING_IMG[n];if(!m)return null;return m.s?AS+'img/ing/'+m.s+'.webp':m.p?(PLi[m.p]&&pImg(PLi[m.p])):(CREi[m.c]&&CREi[m.c].img)||null;};
  const ingPic=n=>n.split('/').map(k=>{const m=ING_IMG[k];if(m&&m.i)return `<span class="ingpic grp"><i class="gly g-${m.i}${m.t?' t-'+m.t:''}"></i></span>`;const src=ingSrc(k);return `<span class="ingpic${m&&m.g?' grp':''}">${src?`<img src="${src}" alt="" loading="lazy" width="40" height="40">`:`<img class="noimg" src="${NOIMG}" alt="" width="40" height="40">`}</span>`;}).join('');
  const ing=g=>`<span class="ing${g.q?' q':''}">${esc(g.n)}${g.q?`<em class="q-${RAR[g.q].c}">${QL[g.q]}</em>`:''}</span>`;
  /* 料理を食べたときの効果 */
  const BUFF={'全力採集':{img:'gather',t:'木を切ったり、石をほったりしたときに、とれる素材がいっぺんに全部出てくる。',lv:{'Ⅰ':'6回まで','Ⅱ':'9回まで','Ⅲ':'15回まで'}},
    '全力撒き':{img:'spread',t:'1回の水やりや肥料やりで、まわりの畑に、いちばん多くて12マスまでまとめてとどく。',lv:{'Ⅰ':'4回'},lb:'使える回数'},
    '高速耕し':{img:'till',t:'畑をたがやしたり、植えかえたりするのが速くなる。',lv:{'Ⅰ':'40秒','Ⅱ':'70秒','Ⅲ':'100秒'}},
    '釣りパワー':{img:'fish',t:'川の魚はえさに食いつきやすくなり、海の魚は引きよせやすくなる。',lv:{'Ⅰ':'25秒','Ⅱ':'40秒','Ⅲ':'60秒'}},
    '忍び足':{img:'sneak',t:'しゃがんで歩くときに、生き物に気づかれにくくなる。',lv:{'Ⅰ':'25秒','Ⅱ':'40秒','Ⅲ':'60秒'}},
    'ハッピーシェア':{img:'share',lb:'贈ったときに回復する体力',t:'この料理をだれかに贈ると、相手の体力が回復して、料理の効果もいっしょに分けあえる。',lv:{'Ⅰ':'+30','Ⅱ':'+50'}},
    'にじ色の水':{img:null,t:'食べてから180秒のあいだ、ときどき口からにじ色の水が出てしまう。ふしぎな料理だけの効果。',lv:{'':'180秒'}}};
  const bSplit=e=>{const m=e.match(/^(.+?)([ⅠⅡⅢ]?)$/);return [m[1],m[2]];};
  const bIc=k=>BUFF[k]&&BUFF[k].img?`<img class="bic" src="${AS}img/buff/${BUFF[k].img}.webp" alt="" width="20" height="20">`:'<span class="bic niji" aria-hidden="true"></span>';
  const bTag=e=>{const [k]=bSplit(e);return `<span class="buff">${bIc(k)}${esc(e)}</span>`;};
  function bBox(x){
    if(!('eff' in x))return '<p class="note">しらべ中</p>';
    if(!x.eff)return '<p class="note">この料理には、とくべつな効果はありません。</p>';
    const [k,l]=bSplit(x.eff),b=BUFF[k],k2=b&&b.lv[l]!=null;
    return `<div class="bfx">${bIc(k)}<div><b>${esc(x.eff)}</b><p>${b?b.t:''}</p><p class="bt">${b&&b.lb?b.lb:k==='全力採集'?'使える回数':'つづく時間'}：${k2?b.lv[l]:'しらべ中'}</p></div></div>`;}
  const BUFFHELP=`<section class="panel qa bond"><details><summary><span class="qm" aria-hidden="true">?</span><span>料理を食べたときの効果 ${tmpTag}</span></summary>
    <p class="note">料理の中には、食べると少しのあいだ、とくべつな力がつくものがあります。Ⅰ・Ⅱ・Ⅲは強さで、数字が大きいほど長くつづきます。</p>
    <ul class="bhelp">${Object.entries(BUFF).filter(([k])=>k!=='にじ色の水').map(([k,b])=>`<li>${bIc(k)}<div><b>${k}</b><p>${b.t}</p><p class="bt">${Object.entries(b.lv).map(([l,v])=>`${k}${l}：${v}`).join(' ／ ')}</p></div></li>`).join('')}</ul></details></section>`;
  const diTool=x=>x.kind==='至高の宴'?'どの道具でも':x.tool;
  const MIRKEY={2140022:'主食',2140024:'スイーツ',2140027:'飲み物',2140021:'焼き物',2140020:'煮込み料理',2140025:'スープ',2140023:'炒め物',2140026:'揚げ物'};
  function diMir(x){
    if(x.kind==='至高の宴'){const src=DISH.filter(d=>d.mir===x.id);
      return `<h3 class="d-h">作り方</h3><p class="note">レシピはなく、直接は作れません。料理レベル4になると、下の${MIRKEY[x.id]||''}のどれかを作ったときに、ときどき「ミラクルの宴！」と出て、この料理ができます。見た目もふつうの料理とちがいます。料理レベル9になると、できやすくなります。どれくらいの確率でできるかは、ゲームには書かれていません。</p><p class="tags dlinks">${src.map(d=>`<button type="button" class="ptag go" data-go="d:${d.id}">${esc(d.name.ja)}</button>`).join('')}</p>`;}
    const go=d=>`<button type="button" class="ptag go" data-go="d:${d.id}">${esc(d.name.ja)}</button>`;
    const u=x.up&&DISH.find(d=>d.id===x.up),from=DISH.filter(d=>d.up===x.id);let h='';
    if(u)h+=`<h3 class="d-h">ときどき変わる料理</h3><p class="note">料理レベル2から、この料理を作ると、ときどき「完璧な仕上がり！」になって、下の料理（より高級な料理）に変わってできることがあります。料理レベル6になると、変わりやすくなります。より高級な料理は、同じ調理器具で作る、「特選」の材料がいる料理です。どれくらいの確率で変わるかは、ゲームには書かれていません。</p><p class="tags dlinks">${go(u)}</p>`;
    if(from.length)h+=`<h3 class="d-h">ほかの料理から変わってできる</h3><p class="note">料理レベル2から、下の料理を作ったときに、ときどき「完璧な仕上がり！」になって、この料理に変わってできることがあります。料理レベル6になると、変わりやすくなります。</p><p class="tags dlinks">${from.map(go).join('')}</p>`;
    const m=x.mir&&DISH.find(d=>d.id===x.mir);
    if(m)h+=`<h3 class="d-h">ミラクルの宴</h3><p class="note">料理レベル4から、この料理を作ると、ときどき「ミラクルの宴！」と出て、至高の宴の料理に変わります。</p><p class="tags dlinks">${go(m)}</p>`;
    return h;}
  function diCard(x,i){const g=R.d.has(x.id);
    return `<li class="card rv${g?' got':''}" style="--i:${i%12}"><button type="button" class="hit" data-open="${x.id}" aria-label="${esc(x.name.ja)}の詳細を見る"></button>
      ${thumbOr(x.img,x.name.ja,'di '+(RAR[x.rarity]?.c||''))}<div class="body"><div class="meta"><span class="no">${diTool(x)}${x.add?' '+tmpTag:''}</span>${x.hp!=null?`<span class="hp">体力 +${x.hp}</span>`:''}${x.eff?bTag(x.eff):''}</div><h2 class="name">${esc(x.name.ja)}</h2><p class="tags">${x.ing.length?x.ing.map(ing).join(''):x.kind==='至高の宴'?'<span>ほかの料理から、運がよければできる</span>':'<span>材料はしらべ中</span>'}</p></div>
      <div class="recs">${rec('d',x.id,g,'作成')}</div></li>`;}
  function diDetail(x){const g=R.d.has(x.id);
    return `<div class="d-hero di ${RAR[x.rarity]?.c||''}">${x.img?`<img src="${x.img}" alt="" width="128" height="128">`:noImg()}</div><p class="d-no">料理 ・ ${diTool(x)}${x.add?' '+tmpTag:''}</p><h2 class="d-name">${esc(x.name.ja)}</h2><div class="d-recs">${rec('d',x.id,g,'作成','lg')}</div>
      ${x.event?`<p class="note">「${esc(EVENTS.find(e=>e.id===x.event)?.name.ja)}」の特典リストにのっています。 ${eventLink(x.event)}</p>`:''}
      <dl class="d-grid"><div><dt>体力の回復</dt><dd>${x.hp!=null?`+${x.hp}`:'しらべ中'}</dd></div><div><dt>料理の種類</dt><dd>${x.kind||'しらべ中'}</dd></div><div><dt>覚えられるレベル</dt><dd>${x.lv==='Free cooking'?'はじめから作れる':x.lv?`料理レベル ${x.lv} から`:x.kind==='秘伝レシピ'?'イベントなどで覚える':x.kind==='至高の宴'?'料理レベル 4 から（ほかの料理から変わる）':'しらべ中'}</dd></div><div><dt>売ったときの値段</dt><dd>材料しだい${x.bp?`（料理の分 ${x.bp}）`:''}</dd></div></dl><p class="note">売ったときの値段は、使った材料の売値を合わせた数に、料理の分の値段を足して決まります。同じ料理でも、使った材料によって値段が変わります。その料理を何回も作って上手になると、さらに上乗せされます（Lv.2 で1割、Lv.3 で1割5分、Lv.4 で2割）。</p>
      <h3 class="d-h">食べたときの効果</h3>${bBox(x)}
      ${x.kind==='至高の宴'?diMir(x):`<h3 class="d-h">材料（${x.ing.length}枠）</h3>${x.ing.length?`<ol class="ings">${x.ing.map(g=>`<li><span class="ingpics">${ingPic(g.n)}</span>${ing(g)}</li>`).join('')}</ol>${x.ing.some(g=>g.n.split('/').some(k=>ING_IMG[k]&&(ING_IMG[k].g||ING_IMG[k].i)))?'<p class="note">点線の丸は、そのなかまの食材なら、どれを使ってもよいところです。（中の絵や写真は、なかまの目じるしです）</p>':''}`:'<p class="note">しらべ中</p>'}
      ${x.ingNote?`<p class="note">${esc(x.ingNote)}</p>`:''}<p class="note">「青以上」「紫以上」「金以上」は、その色の品質か、それより上の材料が必要なところです。「なんでも」は、どの食材でも使えるところです。</p>${diMir(x)}`}${x.add?`<p class="note tmp">※ この料理は、${x.img?'':'画像をじゅんび中です。'}料理の道具・材料・体力の回復は、仮の情報です。</p>`:''}`;}
  const dishesPage=el=>{const UPFROM=new Set(DISH.filter(d=>d.up).map(d=>d.up));el.innerHTML=head('Recipes','料理','料理の道具・材料・食べたときの効果から探せます。');
    return listView(el,{items:DISH,cats:[['all','すべて'],['鍋','鍋'],['オーブン','オーブン'],['ミキサー','ミキサー'],['その他','その他']],catOf:x=>x.tool,sorts:[['no','番号順'],['hp','体力の回復が多い順']],sorter:{no:(a,b)=>a.id-b.id,hp:(a,b)=>(b.hp??-1)-(a.hp??-1)||a.id-b.id},text:x=>x.name.ja+(x.oldName||'')+(x.kind||'')+x.ing.map(g=>g.n+({'イネ':'米','米':'イネ','小麦':'コムギ','コムギ':'小麦'}[g.n]||'')).join(''),ph:'料理名・材料で検索',
      chips:[['記録',[['un','','未作成']]],['材料',[['ing','魚','魚'],['ing','果','果物'],['ing','野菜','野菜'],['ing','イネ','イネ']]],['品質',[['q','','品質の決まりあり']]],['料理が変わる',[['chg','up','ほかの料理に変わる'],['chg','from','ほかの料理から変わる'],['chg','mir','至高の宴に変わる']]],['食べたときの効果',[...Object.keys(BUFF).filter(k=>k!=='にじ色の水').map(k=>['eff',k,bIc(k)+k]),['eff','なし','効果なし']]]],top:BUFFHELP,pass:(x,f)=>(!f.eff||(f.eff==='なし'?x.eff==='':!!x.eff&&x.eff.startsWith(f.eff)))&&(!f.un||!R.d.has(x.id))&&(!f.ing||x.ing.some(g=>ingMatches(g.n,f.ing)))&&(!f.q||x.ing.some(g=>g.q))&&(!f.chg||(f.chg==='up'?!!x.up:f.chg==='from'?UPFROM.has(x.id):!!x.mir)),card:diCard,detail:diDetail});};

  /* ================= neighbors / motions / trail ================= */
  const nbCard=(x,i)=>{const g=R.n.has(x.id);return `<li class="card rv nb${g?' got':''}" style="--i:${i%12}"><button type="button" class="hit" data-open="${x.id}" aria-label="${esc(x.name)}の詳細を見る"></button>${thumbOr(IMG.nb[x.id]?.icon,x.name,'round')}
    <div class="body"><div class="meta"><span class="no">${x.type==='招待'?'さそえる住民':'お話で仲間になる住民'}</span></div><h2 class="name">${esc(x.name)}</h2><p class="tags"><span>${esc(x.title)}</span>${x.galaxy!=='—'?`<span>${x.galaxy}</span>`:''}<span>${ic('cake')}${x.birthday}</span></p></div><div class="recs">${rec('n',x.id,g,'入居')}</div></li>`;};
  const PREF_GLYPH={'魚':'fish','水生生物':'fish','沿岸生物':'sea','海鮮':'sea','魚入りの料理':'fish','魚介入りの料理':'sea',
    '花':'flower','果物':'fruit','果物入りの料理':'fruit','木の実':'fruit','木に成る実':'fruit','野菜料理':'veg'};
  const PREF_COLOR={'白':'#fff','黒':'#292730','赤':'#d24e53','オレンジ':'#e98437','黄':'#e7bd35','緑':'#67a253',
    '青緑':'#449a94','青':'#4d83cb','紫':'#9a66b4','茶':'#986648','カラフル':'var(--rainbow)'};
  const PREF_EXAMPLE={'甲虫':'カブトムシ','甲虫類':'カブトムシ','チョウ':'アオスジアゲハ','ぬいぐるみ':'キジ猫のぬいぐるみ',
    '木材':'原木','木製':'原木','竹素材':'竹','竹製':'竹','石材':'砕石','本棚':'読書室の本棚','机':'読書室の自習机',
    'バスタブ':'朝露のバスタブ','時計':'クルミ材の時計'};
  const prefTag=(name,cls)=>{
    const color=PREF_COLOR[name],glyph=PREF_GLYPH[name],example=PREF_EXAMPLE[name];
    const src=giftImages.get(example||name);
    const art=color?`<i class="pref-swatch" style="background:${color}" aria-hidden="true"></i>`
      :glyph?`<i class="gly g-${glyph}" aria-hidden="true"></i>`
      :src?`<img src="${src}" alt="" width="26" height="26" loading="lazy">`:'';
    return `<span class="ptag pref-tag ${cls}"${example&&src?` title="例：${esc(example)}"`:''}>${art}${esc(name)}</span>`;
  };
  const prefGroup=(label,items,cls)=>items.length?`<p class="pref"><b>${label}</b>${items.map(name=>prefTag(name,cls)).join('')}</p>`:'';
  const NB_REWARD_ITEM={'コイン':1,'ルカの芽':6,'海笛':5};
  const nbReward=([level,label,qty,tmp,pass])=>{
    const name=label.match(/「(.+)」$/)?.[1]||label;
    const src=IMG.item[NB_REWARD_ITEM[label]]||giftImages.get(name)||(label.startsWith('モーション')?AS+'img/item/motion.webp':label.startsWith('ルカの実')?AS+'img/item/luka-fruit.webp':label==='ミラスターベル'?AS+'img/item/mirastar-bell.webp':'');
    return `<li${pass?' class="pass"':''}><b>段階${level}</b>${src?`<img src="${esc(src)}" alt="" width="28" height="28" loading="lazy">`:''}<span>${esc(label)}${qty?' ×'+qty:''}${tmp?' '+tmpTag:''}${pass?' <em class="pill">シーズンパス</em>':''}</span></li>`;
  };
  const nbDetail=x=>`<div class="d-hero nb-hero">${IMG.nb[x.id]?.full?`<img class="full" src="${IMG.nb[x.id].full}" alt="${esc(x.name)}の立ち絵" width="300" height="300">`:IMG.nb[x.id]?.icon?`<img src="${IMG.nb[x.id].icon}" alt="" width="128" height="128">`:noImg()}</div><p class="d-no">住民 ・ ${x.type==='招待'?'さそえる住民':'お話で仲間になる住民'}</p><h2 class="d-name">${esc(x.name)}</h2><div class="d-recs">${rec('n',x.id,R.n.has(x.id),'入居','lg')}</div>
    <dl class="d-grid"><div><dt>肩書き${x.titleTmp?' '+tmpTag:''}</dt><dd>${esc(x.title)}</dd></div><div><dt>星系</dt><dd>${x.galaxy}</dd></div><div><dt>誕生日</dt><dd>${ic('cake')}${x.birthday}</dd></div><div><dt>声（声優）</dt><dd>${x.cv?esc(x.cv):'しらべ中'}</dd></div></dl>
    ${x.type==='招待'?`<h3 class="d-h">好きな贈り物${x.pref&&x.pref.tmp?' '+tmpTag:''}</h3>${x.pref?prefGroup('特に好きな物',x.pref.gifts,'gift')+prefGroup('好きなもの',x.pref.likes,'like')+prefGroup('苦手なもの',x.pref.dislikes,'dis'):'<p class="note">しらべ中</p>'}`:''}${x.note?`<p class="note">※ ${x.note}</p>`:''}${nbMore(x)}`;
  const NB_RANK=l=>l<=2?'顔見知り':l<=5?'気の合う仲間':l<=7?'心の絆':'ソウルメイト';
const nbAbility=ab=>{if(!ab[0]||ab[0].length<4)return `<ul class="lvlist">${ab.map(([l,t])=>`<li><b>Lv.${l}</b><span>${esc(t)}</span></li>`).join('')}</ul>`;
  let r='';return `<ul class="lvlist nb-ab">${ab.map(([l,h,t,k])=>{const rk=NB_RANK(l),head=rk!==r?`<li class="rk">${esc(rk)}</li>`:'';r=rk;
    return `${head}<li><b>Lv.${l}</b><img src="${AS}img/ui/bond-${k}.webp" alt="" width="40" height="40" loading="lazy"><span><strong>${esc(h)}</strong><small>${esc(t)}</small></span></li>`;}).join('')}</ul>`;};
const nbPlay=p=>{const it=g=>{const [t,r]=g.split(':'),o=t==='f'?FUi[r]:DISH.find(d=>d.id===+r);if(!o)return '';const n=t==='f'?o.name:o.name.ja;
    return `<li><button type="button" class="go" data-go="${t}:${r}"><img src="${/^(\/|https?:)/.test(o.img)?o.img:ROOT+o.img}" alt="" width="56" height="56" loading="lazy"><span>${esc(n)}</span></button></li>`;};
  return `<h3 class="d-h">${esc(p.h)}の遊び方 ${p.ok?'':tmpTag}</h3><ul class="nb-play">${p.t.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>${p.ok?'':'<p class="note">「仮」がついているものは、まだゲームの画面で確かめていません。</p>'}${p.g?`<p class="nb-pl">${esc(p.gl)}</p><ul class="nb-pg">${p.g.map(it).join('')}</ul>`:''}`;};
const nbMore=x=>{const story=x.type!=='招待',c=x.comp,cs=(k,l,cl)=>c&&c[k].length?`<p class="pref"><b>${l}</b>${c[k].map(g=>`<span class="ptag ${cl}">${esc(g)}</span>`).join('')}</p>`:'';
    return `<h3 class="d-h">会える場所と、住んでもらう方法 ${tmpTag}</h3><dl class="d-grid"><div class="w"><dt>会える場所</dt><dd>${x.meet?esc(x.meet):'しらべ中'}</dd></div><div class="w"><dt>住んでもらう条件</dt><dd>${x.move?esc(x.move):'しらべ中'}</dd></div></dl>
    <h3 class="d-h">仲よくなるとできること ${x.ok?'':tmpTag}</h3>${story?'<p class="note">お話で仲間になる住民には、親密度がありません。話しかけても、プレゼントをしても変わりません。</p>':x.ability&&x.ability.length?nbAbility(x.ability):'<p class="note">しらべ中</p>'}${x.play?nbPlay(x.play):''}${x.keep?`<h3 class="d-h">ご近所さん記念ギフト</h3><p class="note nb-arc">${x.keep.some(k=>k[4])?`<img src="${AS}img/item/archibo-snow.webp" alt="" width="40" height="40">「スノースプリングのアーキボ」と交換して受け取ります。雪見シーズンだけのアーキボで、期限があります。段階1から、1つずつ順番に交換します。「シーズンパス」とついたものは、シーズンパスを買うと受け取れます。`:`<img src="${AS}img/item/archibo-white.webp" alt="" width="40" height="40">「白いアーキボ」と交換して受け取ります。白いアーキボは、デイリートレイルでもらえます。段階1から、1つずつ順番に交換します。`}</p><ul class="lvlist nb-keep">${x.keep.map(nbReward).join('')}</ul>${x.keep.some(k=>k[3])?'<p class="note">「仮」がついているものは、ゲームの中での名前をしらべ中です。</p>':''}`:''}
    ${story?'':`<h3 class="d-h">いっしょに出かけたときの得意・苦手 ${tmpTag}</h3>${c&&(c.ex.length||c.fan.length||c.weak.length)?cs('ex','とても得意','gift')+cs('fan','得意','like')+cs('weak','苦手','dis'):'<p class="note">しらべ中</p>'}`}${TMP}`;};
  const BOND=`<section class="panel qa bond"><details><summary><span class="qm" aria-hidden="true">?</span><span>親密度（仲よし度）の上げ方 ${tmpTag}</span></summary>
    <ul class="dots"><li>はじめて会うとLv.1。2回目に会うとLv.2になり、自分の星にさそえる。さそったあとの小さなお願いをかなえるとLv.3になり、住める人数にあきがあれば、引っこしをお願いできる。</li>
    <li>話しかける：その日にはじめて話したときだけ上がる（+1〜2）。</li>
    <li>プレゼント：1人に1日1回まで。特に好きな物は+2〜4、好きな物は+1〜2、それ以外は+1。苦手な物は受け取ってもらえないけど、べつの物をえらび直せるので、親密度は下がらない。</li>
    <li>たのまれた物をわたす：話の中でほしがった物をわたすと+4。</li>
    <li>夕ごはんにさそう：+1〜2（お話を進めるとできるようになる）。</li>
    <li>ほかにも、ヴィネットやハウスデコのお願いをかなえる、いっしょに遊ぶ、毎日のちょっとしたやりとりなどでも上がる。</li>
    <li>お話で仲間になる住民（エササーニ・グレン・モーバ・モルス・トリクシー）には、親密度がない。</li></ul>
    <p class="note">親密度が上がると、できることがふえていきます（さそえる住民はみんな同じです）。</p>
    <ul class="lvlist"><li><b>Lv.1</b><span>連絡先をこうかんして、住民のことを見られるようになる</span></li><li><b>Lv.2</b><span>いつでも自分の星に遊びに来てもらえる</span></li><li><b>Lv.3</b><span>引っこしをお願いできる</span></li><li><b>Lv.4</b><span>いっしょに写真をとれる</span></li><li><b>Lv.5</b><span>着る服をすすめられる</span></li><li><b>Lv.6</b><span>住民の家のかざりつけを手伝える</span></li><li><b>Lv.7</b><span>いっしょに遊びに出かけるよう、さそえる</span></li><li><b>Lv.8</b><span>その住民とだけできる遊びと、とくべつな呼び名がもらえる</span></li></ul>${TMP}</details></section>`;
  const neighborsPage=el=>{el.innerHTML=head('Neighbors','ご近所さん一覧','誕生日や、どの星系から来たかが見られます。住んでいる住民を記録できます。');
    return listView(el,{items:NB,cats:[['all','すべて'],['招待','招待できる'],['物語','お話で仲間になる']],catOf:x=>x.type,text:x=>x.name+x.title+x.galaxy+(x.pref?x.pref.gifts.join('')+x.pref.likes.join(''):''),ph:'名前・好きなもので検索',chips:[['記録',[['live','out','未入居'],['live','in','入居中']]],['銀河',[['g','ヘシャ','ヘシャ'],['g','タファ','タファ'],['g','ノーヴァン','ノーヴァン'],['g','パシャ','パシャ']]]],pass:(x,f)=>(!f.g||x.galaxy===f.g)&&(!f.live||(f.live==='in')===R.n.has(x.id)),card:nbCard,detail:nbDetail,top:BOND});};
  const JELLY='<img class="jelly" src="'+AS+'img/ui/jelly.webp" alt="マーケットゼリー" width="18" height="18">';
  const moCard=(x,i)=>{const g=R.m.has(x.id);return `<li class="card rv mo${g?' got':''}" style="--i:${i%12}">${thumbOr(x.img,'')}
    <div class="body"><h2 class="name">${esc(x.name)}</h2><p class="tags">${x.price!=null?`<span class="mprice">${JELLY}${x.price}</span>`:x.dflt||x.event?'':'<span>交換の値段はしらべ中</span>'}<span>${esc(x.how||'')}</span></p>${x.event?`<p class="note">${eventLink(x.event)}</p>`:''}</div><div class="recs">${rec('m',x.id,g,'入手')}</div></li>`;};
  const motionsPage=el=>{el.innerHTML=head('Motions','モーション一覧','持っているモーションを記録できます。');
    return listView(el,{items:MO,text:x=>x.name,ph:'モーション名で検索',chips:[['un','','入手まだ'],['known','','交換できるもの'],['dflt','','はじめから持っているもの']],pass:(x,f)=>(!f.un||!R.m.has(x.id))&&(!f.known||x.price!=null)&&(!f.dflt||!!x.dflt),
      top:`<section class="panel jelly-note">${JELLY}<p><b>マーケットゼリー</b>で、スターマーケットの交換所のモーションと交換できます。数字は、交換に使うマーケットゼリーの数です。</p></section>`,
      sorts:[['no','番号順'],['pl','値段の安い順'],['ph','値段の高い順']],sorter:{no:(a,b)=>a.id-b.id,pl:(a,b)=>(a.price??999)-(b.price??999),ph:(a,b)=>(b.price??-1)-(a.price??-1)},card:moCard});};
  const trailDone=x=>R.tr[x.id]||0;
  const TRI='<img class="cur" src="'+AS+'img/ui/trail.webp" alt="トレイル" width="14" height="14">',LUKA='<img class="cur" src="'+AS+'img/ui/luka.webp" alt="" width="18" height="18">';
  function trCard(x,i){const n=x.stages.length,d=trailDone(x);
    return `<li class="card rv tr${d>=n?' got':''}" style="--i:${i%12}"><div class="body"><div class="meta"><span class="no trc">${trIc(x.cat,1)}${esc(TC.find(c=>c.id===x.cat)?.name||'その他')}</span>${x.tmp?tmpTag:''}<span class="stg">${d}<small>/${n}段階</small></span></div>
      <h2 class="name">${esc(x.name)}</h2><p class="how">${esc(x.how)}</p>
      <ol class="steps" aria-label="段階の記録">${x.stages.map((g,k)=>`<li><button type="button" class="step${k<d?' on':''}" data-step="${x.id}:${k+1}" aria-pressed="${k<d}" aria-label="${k+1}段階目${g?`（目標${g}）`:''}">${k<d?'<img class="paw" src="'+AS+'img/ui/step-on.webp" alt="" width="30" height="30">':'<i class="paw-off"></i>'}${g!=null?`<small>${g}</small>`:''}</button>${(x.rewards&&x.rewards[k]!=null)||(x.luka&&x.luka[k]!=null)?`<span class="trw">${x.rewards&&x.rewards[k]!=null?`<span>${TRI}${x.rewards[k]}</span>`:''}${x.luka&&x.luka[k]!=null?`<span>${LUKA}${x.luka[k]}</span>`:''}</span>`:''}</li>`).join('')}</ol></div></li>`;}
  const TRI_IMG={'12':'trail-11','14':'trail-12','15':'trail-13','16':'trail-14'},trIc=(id,b)=>{const f=TRI_IMG[id]||(/^(0[1-9]|10)$/.test(id)?'trail-'+id:'');return f?`<i class="tri${b?' bub':''}" aria-hidden="true"><i class="sgi" style="-webkit-mask-image:url(${AS}img/ui/${f}.webp);mask-image:url(${AS}img/ui/${f}.webp)"></i></i>`:''};
  const trailPage=el=>{el.innerHTML=head('Lumi Trail','ルミートレイル','実績を段階ごとに記録できます。段階をおすと、そこまでクリアしたことになります。')+`<main class="wrap"><section class="panel trw-note"><p>${TRI}<b>トレイル</b>は、星の生活で使うお金です。段階をクリアすると、トレイルと${LUKA}<b>ルカ</b>（ルカの樹を育てるのに使うもの）がもらえます。段階の下の数字は、もらえるトレイルとルカの数です。まだ分からないところは、出していません。「仮」がついているものは、正式な名前がわかるまでの仮の名前です。</p><div class="trw-sum" aria-live="polite"></div></section></main>`;
    const sumEl=el.querySelector('.trw-sum'),left=k=>TR.reduce((s,x)=>s+(x[k]||[]).slice(trailDone(x)).reduce((a,b)=>a+(b||0),0),0),all=k=>TR.reduce((s,x)=>s+(x[k]||[]).reduce((a,b)=>a+(b||0),0),0);
    const drawSum=()=>{sumEl.innerHTML=`<div><span>${LUKA}のこりのルカ</span><b>${left('luka').toLocaleString('ja-JP')}</b><small>/ ${all('luka').toLocaleString('ja-JP')}</small></div><div><span>${TRI}のこりのトレイル</span><b>${left('rewards').toLocaleString('ja-JP')}</b><small>/ ${all('rewards').toLocaleString('ja-JP')}</small></div>`;};drawSum();
    const draw=listView(el,{items:TR,cats:[['all','すべて'],...TC.filter(c=>TR.some(x=>x.cat===c.id)).map(c=>[c.id,trIc(c.id)+c.name.replace('トレイル・','').replace('のトレイル','')])],catOf:x=>x.cat,text:x=>x.name+x.how,ph:'名前・内容で検索',
      chips:[['un','','未完了'],['started','','進行中']],pass:(x,f)=>(!f.un||trailDone(x)<x.stages.length)&&(!f.started||(trailDone(x)>0&&trailDone(x)<x.stages.length)),card:trCard,cls:'trail'});
    const list=el.querySelector('.list');
    list.addEventListener('click',e=>{
      const b=e.target.closest('[data-step]');if(!b)return;
      const [id,k]=b.dataset.step.split(':').map(Number),was=trailDone({id});
      const focus=document.activeElement===b,y=scrollY;
      R.tr[id]=was===k?k-1:k;save();draw(false);drawSum();scrollTo(0,y);
      if(focus)list.querySelector(`[data-step="${id}:${k}"]`)?.focus({preventScroll:true});
    });
    return draw;};

  /* ================= info ================= */
  const itemIcon=id=>IMG.item[id]?`<img src="${IMG.item[id]}" alt="" width="28" height="28">`:'';
  const codeRow=c=>{const ms=c.until?c.until-Date.now():null,ex=ms!=null&&ms<0,g=R.code.has(c.code);
    return `<li class="panel rv code${ex?' exp':''}${g?' got':''}"><div class="c-main"><div class="c-top"><code>${c.code}</code><span class="pill${ms!=null&&!ex&&ms<3*864e5?' warn':''}">${ex?'期限切れ':ms==null?'期限はしらべ中':leftTxt(ms)}</span></div>
      <ul class="rewards">${c.rewards.map(r=>`<li>${itemIcon(r.itemId)}<span>${esc(r.item)}</span><b>×${r.qty}</b></li>`).join('')}</ul><p class="note">${c.until?`${fmtJ(c.until)}（日本時間）まで`:'使える期限は、まだ分かっていません。'}</p>
      <label class="code-manual" hidden>手動でコピー<input type="text" value="${esc(c.code)}" readonly></label></div>
      <div class="c-act"><button type="button" class="btn" data-copy="${c.code}">コピー</button>${rec('code',c.code,g,'受取済み')}</div></li>`;};
  const codesPage=(el,animate)=>{const live=CODES.filter(codeLive).sort((a,b)=>codeT(a)-codeT(b)),act=live.filter(c=>!R.code.has(c.code)),got=live.filter(c=>R.code.has(c.code)),unknown=CODES.filter(c=>!c.until),old=CODES.filter(c=>c.until&&!codeLive(c));
    el.innerHTML=head('Gift Codes','交換コード','コピーして、ゲームの中か、公式サイトの交換ページで入力できます。')+`<main class="wrap"><h2 class="sec">有効なコード</h2><ul class="stack">${act.map(codeRow).join('')||`<li class="empty">${got.length?'有効なコードは、全部受け取りました':'今は有効なコードがありません'}</li>`}</ul>${got.length?`<h3 class="sec sub">受取済み</h3><ul class="stack">${got.map(codeRow).join('')}</ul>`:''}
      ${unknown.length?`<h2 class="sec">期限が分からないコード</h2><ul class="stack">${unknown.map(codeRow).join('')}</ul>`:''}
      ${old.length?`<h2 class="sec">期限切れ</h2><ul class="stack">${old.map(codeRow).join('')}</ul>`:''}</main>`;
    reveal(el,animate);};
  document.addEventListener('click',async e=>{
    const b=e.target.closest('[data-copy]');if(!b)return;
    const code=b.dataset.copy,manual=b.closest('.code').querySelector('.code-manual');
    try{
      await navigator.clipboard.writeText(code);
      manual.hidden=true;
      toast(`「${code}」をコピーしました`);
    }catch(_){
      manual.hidden=false;
      const input=manual.querySelector('input');
      input.focus();
      input.select();
      toast('選んだコードを手動でコピーしてください');
    }
  });
  const evFrom=e=>e.fromNote?`${fmtJ(e.from).split(' ')[0]} ${e.fromNote}`:`${fmtJ(e.from)}（日本時間）`;
  const evTo=e=>e.to?`${fmtJ(e.to)}（日本時間）${e.toTmp?tmpTag:''}`:e.toLocal?`${fmtLocal(e.toLocal)}（サーバー時間）`:e.endNote?'いつでも':'終わる日はまだ発表されていません';
  const eventLink=id=>{
    const guide=EVENTS.find(e=>e.id===id)?.guideLinks?.[0]?.[0];
    return guide?`<a href="${U('guide/'+guide)}">イベントの攻略を見る</a>`:'<a href="#/info/events">イベント情報を見る</a>';
  };
  const evPeriod=p=>{
    const from=new Date(p.from),to=new Date(p.to),state=evState({from,to});
    return `<li><span><b>${esc(p.name)}</b><small><time datetime="${esc(p.from)}">${fmtJ(from)}</time> 〜 <time datetime="${esc(p.to)}">${fmtJ(to)}</time></small></span><span class="pill s-${state}">${{soon:'開始前',now:'実施中',end:'終了'}[state]}</span></li>`;
  };
  const evItem={f:id=>FUi[id],d:id=>DISH.find(x=>x.id===id),mo:id=>MO.find(x=>x.id===id)};
  const evCollection=g=>`<section class="picks ev-collection"><h3 class="pk-h">${esc(g.title)}</h3><ul class="guide-picks-list">${g.items.map(r=>{
    const [type,id]=r.ref||[],x=type?evItem[type](id):r;
    const name=x.name.ja||x.name,src=x.img||IMG.item[r.itemId];
    const heading=type==='mo'?`<a href="#/list/motions">${esc(name)}</a>`:type?go(type,id,name,'plain'):esc(name);
    const note=r.trailCost!=null?`${r.trailCost.toLocaleString('ja-JP')}トレイル`:r.sub||x.src?.[0];
    return `<li>${src?`<img src="${src}" alt="" width="48" height="48" loading="lazy">`:''}<span><b>${heading}</b>${note?`<small>${esc(note)}</small>`:''}</span></li>`;
  }).join('')}</ul></section>`;
  const evRow=(e,short)=>{const s=evState(e),lim=CRE.filter(x=>x.limited==='snow').length;
    const left=s==='soon'&&!e.fromNote?`<span class="pill">${leftTxt(e.from-now).replace('あと','はじまるまであと')}</span>`:s==='now'&&e.to&&!e.toTmp?`<span class="pill${e.to-now<3*864e5?' warn':''}">${leftTxt(e.to-now)}</span>`:'';
    const links=short?['<a class="btn" href="#/info/events">詳しく見る</a>']:(e.guideLinks||[]).map(([slug,label],i)=>
      `<a class="btn${i===0?' solid':''}" href="${U('guide/'+slug)}">${esc(label)}</a>`);
    if(e.id==='ev-001'&&lim)links.push(`<a class="btn" href="#/zukan/creatures" data-lim="1">シーズン限定の生き物 ${lim}種を見る</a>`);
    return `<li class="panel rv ev ev-${s}${!short&&e.img?' has-img':''}">${!short&&e.img?`<figure class="ev-img"><img src="${IMG.event[e.img]}" alt="${esc(e.name.ja)}の画像" width="1000" height="440" loading="lazy"></figure>`:''}<div class="c-top"><span class="pill s-${s}">${{now:'開催中',soon:'開催予定',end:'終了'}[s]}</span><span class="note">${esc(e.type)}</span></div>
      <h3>${esc(e.name.ja)}</h3><p class="note">${evFrom(e)} 〜 ${evTo(e)}</p>${left?`<p class="ev-left">${left}</p>`:''}
      <p>${esc(e.note)}</p>${!short&&e.rewards?`<ul class="rewards">${e.rewards.map(r=>`<li>${itemIcon(r.itemId)}<span>${esc(r.item)}</span><b>×${r.qty}</b></li>`).join('')}</ul>`:''}
      ${!short&&e.picks?`<div class="picks"><p class="pk-h">${esc(e.picks.title)}</p><ul>${e.picks.items.map(r=>`<li>${itemIcon(r.itemId)}<span><b>${esc(r.name)}</b><small>${esc(r.sub)}</small></span></li>`).join('')}</ul>${e.picks.note?`<p class="note">${esc(e.picks.note)}</p>`:''}</div>`:''}${!short&&e.where?`<p class="note">受け取り：${esc(e.where)}</p>`:''}
      ${!short&&e.details&&!e.guideLinks?`<details class="ev-more"><summary>イベントの補足</summary><ul class="dots">${e.details.map(d=>`<li>${esc(d)}</li>`).join('')}</ul></details>`:''}
      ${!short&&(e.endNote||e.toNote)?`<p class="note">※ ${esc(e.toNote||e.endNote)}</p>`:''}
      ${links.length?`<div class="ev-actions">${links.join('')}</div>`:''}</li>`;};
  const EVG=[['limited','期間限定のイベント'],['permanent','いつでも参加できるイベント'],['shop','キュリオモール（有料）']];
  const eventsPage=el=>{const live=EVENTS.filter(e=>evState(e)!=='end'),old=EVENTS.filter(e=>evState(e)==='end');
    el.innerHTML=head('Events','イベント情報','今やっているイベント、これからはじまるイベントと、キュリオモールの商品です。')+`<main class="wrap">${EVG.map(([g,t])=>{const xs=live.filter(e=>(e.group||'limited')===g);return xs.length?`<h2 class="sec">${t}</h2><ul class="stack one">${xs.map(e=>evRow(e)).join('')}</ul>`:'';}).join('')}${old.length?`<h2 class="sec">終わったイベント</h2><ul class="stack one">${old.map(e=>evRow(e)).join('')}</ul>`:''}</main>`;
    el.addEventListener('click',e=>{if(e.target.closest('[data-lim]'))sessionStorage&&(()=>{try{sessionStorage.setItem('petitpla-lim','1')}catch(_){}})();});reveal(el);};
  const gachaRow=g=>{const end=g.to.at?new Date(g.to.at):null;
    return `<li class="panel rv gacha"><div class="g-banners${g.banners.length>1?' multi':''}">${g.banners.map((b,i)=>`<figure><img src="${IMG.banner[b]}" alt="${esc(g.banners.length>1?(g.sets[i]||g.sets[0]).name:g.title)}のバナー" loading="lazy"></figure>`).join('')}</div>
      <div class="g-body"><p class="note">${esc(g.pool)}</p><h3>${esc(g.title)}</h3>
      <ul class="g-sets">${g.sets.map(s=>`<li><span class="pill">${s.type}</span>${esc(s.name)}</li>`).join('')}</ul>
      <dl class="d-grid"><div><dt>開始</dt><dd>${g.from.date.replace(/-/g,'/')}<small>${g.from.note}</small></dd></div><div><dt>終了</dt><dd>${end?`${fmtJ(end,true)}<small>日本時間${g.to.server?'・'+esc(g.to.server):''}</small>`:fmtLocal(g.to.local)+'<small>サーバー時間</small>'}</dd></div></dl>
      ${end?`<p class="pill ${end-now<7*864e5?'warn':''}">${leftTxt(end-now)}</p>`:`<p class="note">※ サーバー時間で発表されています。日本時間での残り時間は、サーバーとの時差がわかったら出します。</p>`}${g.rules?`<ul class="dots">${g.rules.map(r=>`<li>${esc(r)}</li>`).join('')}</ul>`:''}</div></li>`;};
  const gachaPage=el=>{el.innerHTML=head('Gacha','星海の呼び舟','「星海の呼び舟」に今出ているものと、これから出るものです。')+`<main class="wrap"><ul class="stack one">${D.gacha.map(gachaRow).join('')}</ul></main>`;reveal(el);};
  /* Q&A：新しく足すものは、いちばん下に足す（ページでは新しい順に上から出る） */
  const FAQ=[
    ['質問','記録はどこに保存されますか？','このスマホやパソコンのブラウザの中にだけ保存されます。ほかの場所には送られません。スマホを買いかえる前などは、「記録」ページからバックアップをファイルに書き出してください。'],
    ['質問','サイズ3（前の「MAX」）とレインボーは何がちがいますか？','「サイズ3」はサイズがいちばん大きい（マークが3つ）ときで、「レインボー」は虹色に光る個体です。図鑑ではそれぞれ記録できます。前に「MAX」として記録したものは、そのまま「サイズ3」の記録として残っています。レインボーの記録が入った古いバックアップがあれば、読み込んで復元できます。'],
    ['不具合報告','「いまとれる生き物」の時間帯が自動で変わりません','「いまとれる生き物」は生物図鑑に移りました。ゲームの中の様子を見て、生物図鑑の「絞り込み」で時間帯・季節・天気をえらべます。'],
    ['質問','のっている情報は、いつ新しくなりますか？','ゲームでたしかめたものから、じゅんばんに直していきます。'],
    ['その他','公式のサイトですか？','いいえ、ファンが個人で作った非公式のサイトです。お金をもうけるためのサイトではありません。画像や名前などの権利は、HoYoverseにあります（© All rights reserved by miHoYo. Other properties belong to their respective owners.）。'],
    ['質問','ホーム画面に追加するには？','スマホのホーム画面に追加すると、アプリのようにすぐに開けます。ホーム画面から開いたときと、ブラウザで開いたときでは、記録が別々になることがあります。追加したあとは、ホーム画面から開いて使ってください。<br><button type="button" class="btn a2-open" data-a2hs>追加のしかたを見る</button>'],
    ['不具合報告','雪見シーズンの「交差する道の島」が、ゲームの中に見つかりません','ゲームと同じ「道路の島」に名前を直しました。島の一覧や、生き物のとれる場所も、この名前になっています。お知らせありがとうございました。'],
    ['要望','ハーベスト・憩いのふわもこ・スノーライト・雪中寒梅・桃林義侠・ふわふわ雪山・陽の香・マンゴーシャワー・フラワーパッチワーク・バリディ・街頭・ハスの葉などの家具を入れてほしい','入れました。ゲームとちがう名前でのっていた家具は、ゲームと同じ名前とシリーズに直しました。足りなかった家具も足しています。<a href="#/zukan/furniture">家具図鑑</a>の検索に、シリーズの名前を入れると、まとめて見られます。前の名前で検索しても出てきます。お知らせありがとうございました。'],
    ['不具合報告','「朝明かり」シリーズは、ゲームの「陽の香」シリーズのことですか？','はい。ゲームと同じ「陽の香」に直しました。家具の名前も、ゲームと同じにしています。お知らせありがとうございました。'],
    ['不具合報告','「童心のウォールランプ」と「温室の壁掛けプランター・1」がのっていません','「童心のウォールランプ」は、ちがう名前でのっていたので、ゲームと同じ名前に直しました。「温室の壁掛けプランター・1」と「温室の壁掛けプランター・2」は、新しく足しました。お知らせありがとうございました。'],
    ['要望','植物図鑑で、花の色や、作物の小さな・変わった・夢幻・レインボーも、1つずつ入手チェックしたい','できるようにしました。<a href="#/zukan/plants">植物図鑑</a>で植物をえらぶと、色・形・レインボーの画像が出ます。画像をおすと、1つずつ記録できます。1つでも記録すると、その植物の「入手」も記録されます。一覧の「色・形がそろっていない」で、まだのものがある植物だけを出せます。記録ページにも、色・形の数が出ます。お知らせありがとうございました。'],
    ['要望','「いまとれる生き物」にブラウンタイガーを入れてほしい','入れました。前は「ウシエビ」という名前でのっていましたが、ゲームと同じ「ブラウンタイガー」に名前を直しました。生物図鑑でも、この名前で出てきます。お知らせありがとうございました。'],
    ['要望','植物図鑑にマンゴーとスモモがありません','どちらも追加しました。植物図鑑の「木の実」から見られます。マンゴーの木・スモモの木の画面からも、その木になる実へ進めます。お知らせありがとうございました。'],
    ['不具合報告','「ショウジョウガイ」は、ゲームの中では「ウミギクガイ」という名前です','ゲームと同じ「ウミギクガイ」に名前を直しました。記録はそのまま残っています。お知らせありがとうございました。'],
    ['要望','ハンバーグのせ蒸し卵、フルーツとシーフードのラクサ、フローラルフルーツミルクを追加してほしい','どれも<a href="#/zukan/dishes">料理図鑑</a>にのっています。料理名で検索すると、画像や作り方を見られます。お知らせありがとうございました。'],
    ['要望','エノキを植物図鑑に追加してほしい','<a href="#/zukan/plants">植物図鑑</a>の「素材採集」にエノキを画像つきで追加しました。採集で手に入るキノコです。お知らせありがとうございました。'],
    ['要望','おすすめの金策や、売らずに残しておきたいものを知りたい','攻略ガイドに、<a href="#/guide/earn-coins">おすすめの金策方法</a>と、<a href="#/guide/items-to-keep">売らずに残しておきたいもの</a>をまとめました。'],
    ['不具合報告','サクサクフルーツ焼き魚に使う海魚の品質を知りたい','紫の海魚で作れて、灰色の海魚では作れなかったと教えていただきました。材料の海魚に「紫以上」の目じるしを付けました。川魚でも作れるかは、まだしらべています。お知らせありがとうございました。'],
    ['不具合報告','ライスプディングの材料がちがいます','オーブンで使う材料を「イネ」と「ミルク」に直しました。どちらも品質の指定はありません。お知らせありがとうございました。'],
    ['要望','「入手」を押すと図鑑の一覧がちらつきます','「入手」などの記録ボタンを押したとき、一覧が出直すアニメーションを省くようにしました。記録や絞り込みの結果はすぐに更新されます。お知らせありがとうございました。'],
    ['不具合報告','料理図鑑に「タファのフルーツドリンク」がありません','材料と体力の回復量が一致したため、<a href="#/zukan/dishes">料理図鑑</a>の「タファフルーツ1杯」を「タファのフルーツドリンク」に変え、画像も更新しました。作成の記録は引き継がれ、前の名前でも探せます。お知らせありがとうございました。'],
    ['不具合報告','「フローラルメロンティー」の名前と材料がちがいます','ゲームと同じ「鮮やかなフローラルメロンティー」に名前を直し、材料を「メロン・メロン・紫以上の花」にしました。作成の記録はそのまま残っていて、前の名前でも探せます。お知らせありがとうございました。'],
    ['要望','生物図鑑で「いまとれる、まだ持っていない魚」をしぼりこみたい','<a href="#/zukan/creatures">生物図鑑</a>の「水生生物」タブを開き、「絞り込み」で「入手まだ」と、いまいる地域・季節・天気をえらびます。通常の魚をさがすときは「シーズン限定を除く」も使えます。いまの時間帯にとれる魚は、「昼」または「夜」と「終日」をそれぞれえらんで確認してください。'],
    ['要望','ヴィネットや服（コーデ）も、生き物のように手に入れたかを記録したい','「図鑑」に<a href="#/zukan/clothes">服とコーデ</a>のページを、「一覧」に<a href="#/list/vignettes">ヴィネット</a>のページを作りました。どちらも、カードの右のボタンをおすと「持ってる」「できた」を記録できます。お知らせありがとうございました。'],
    ['要望','料理「具だくさん煮込み」と「彩り野菜のピザ」を図鑑に入れてほしい','どちらも<a href="#/zukan/dishes">料理図鑑</a>に追加しました。料理名で検索すると、材料や食べたときの効果が見られます。お知らせありがとうございました。'],
    ['要望','ページを新しいタブで開きたい','ホームのボタンや、上と下にあるメニュー、図鑑の上にあるタブは、どれもリンクになっています。パソコンでは右クリックして「新しいタブで開く」を、スマホではおしたままにして「新しいタブで開く」をえらぶと、別のタブで開けます。生き物などのカードと、「水生生物」のような小さいタブは、同じページの中で切りかえるボタンなので、新しいタブでは開けません。お知らせありがとうございました。'],
    ['不具合報告','「シンプルな魚のグリル」は、紫の魚と灰色の魚でも作れました','材料を「紫以上の魚類」と「魚類（品質の決まりなし）」に直しました。料理のレア度は紫のままです。お知らせありがとうございました。'],
    ['要望','ご近所さん一覧で、いま住んでいるご近所さんだけを見たい','<a href="#/list/neighbors">ご近所さん一覧</a>の「絞り込み」に「入居中」を足しました。カードの「入居」ボタンで記録したご近所さんだけが出るので、好きなものをすぐに見られます。「未入居」をえらぶと、まだ住んでいないご近所さんだけが出ます。'],
    ['その他','「フルーツと野菜のサラダ」の材料がちがいます','材料を「果実類・ニンジン・キュウリ」に直しました。果実類は、どの果物でも使えます。お知らせありがとうございました。'],
    ['不具合報告','ユリとデイジーの花の色は「水色」です','お知らせありがとうございます。<a href="#/zukan/plants">植物図鑑</a>のユリとデイジーは、どちらも「水色」と表示しています。<a href="#/guide/flower-breeding">花の交配ガイド</a>に残っていた「青いユリ」の例文も「水色のユリ」に直しました。'],
    ['要望','生物図鑑で、ふだんの星とスターランドを分けてさがしたい','<a href="#/zukan/creatures">生物図鑑</a>の「絞り込み」から「地域」をえらびます。ふだんの星は「ヘシャの星」「タファの星」、スターランドは「ヘシャのスターランド」「タファのスターランド」でさがせます。「スターランド特産すべて」では、シーズン限定も含め、スターランド特産をまとめて見られます。'],
    ['要望','生物図鑑で、昼だけ・夜だけ出る生き物をさがしたい','<a href="#/zukan/creatures">生物図鑑</a>の「絞り込み」の「時間帯」で、「昼」は昼にだけ出る生き物、「夜」は夜にだけ出る生き物が表示されます。いつでも出る生き物は「終日」でさがせます。時間帯の条件を外すと、すべての時間帯が表示されます。'],
    ['不具合報告','ホーユイの好きなものは「スイーツ」です','<a href="#/list/neighbors">ご近所さん一覧</a>で、ホーユイの好きなものを「デザート」からゲームと同じ「スイーツ」に直しました。表記を教えていただき、「入居中」の絞り込みも使っていただいて、ありがとうございます。'],
    ['要望','料理図鑑の組み合わせで作っても、できない料理があります','<a href="#/zukan/dishes">料理図鑑</a>の作り方を、いまのゲームに合わせて見直しました。「潮汐ヨーグルト」は果物を紫以上に、「幻のイチゴクリームケーキ」はミルク2つを卵とミルクに、「おばあちゃんの特製炊き込みご飯」は穀物を紫以上に直しました。「エビとロブスターのフルーツ焼き」は「幻の果物とエビのグリルプレート」（金以上の果物とエビ2つ）に、「潮風ピザ」は「潮風のピザ」に名前を直しました。前の名前でも探せます。いまのゲームにない「焚き火の焼き魚」は外しました。なお、看板料理や饗宴料理は、料理レベルが上がるまで作れません。それぞれの料理の「覚えられるレベル」も見てみてください。お知らせありがとうございました。'],
    ['質問','料理を作ったときに「完璧な仕上がり！」になる上位版の料理は、のせる予定はありますか？','のせました。「完璧な仕上がり！」と出たときは、同じ調理器具で作る、もっといい料理（より高級な料理）に変わります。<a href="#/zukan/dishes">料理図鑑</a>の料理の画面に「ときどき変わる料理」としてのせています。また、料理レベル4になると、ときどき「ミラクルの宴！」と出て、見た目のちがう「至高の宴」の料理ができることもあります。至高の宴は8種類で、主食・スイーツ・飲み物・焼き物・煮込み料理・スープ・炒め物・揚げ物のどれを作ったかで決まります。<a href="#/zukan/dishes">料理図鑑</a>のそれぞれの料理の画面に、どの至高の宴に変わるかを書きました。至高の宴の画面からは、もとになる料理を見られます。2つのちがいは<a href="#/guide/lucky-dishes">料理が変わる「より高級な料理」と「至高の宴」</a>にまとめました。お知らせありがとうございました。'],
    ['その他','料理を作ったとき、至高の宴のほかにも、べつの料理に変わることがあります（例：キラキラジュースがフルーツ香る小麦ミルクに変わる）','お知らせありがとうございます。<a href="#/zukan/dishes">料理図鑑</a>の料理のくわしい画面に「ときどき変わる料理」と「ほかの料理から変わってできる」をのせました。たとえば、キラキラジュースを作ると、ときどき「完璧な仕上がり！」になって、フルーツ香る小麦ミルクに変わってできることがあります。この変わり方がある料理は43品です。料理レベル2から変わることがあり、料理レベル6で変わりやすくなります。しくみと、ためしやすい料理は<a href="#/guide/lucky-dishes">料理が変わる「より高級な料理」と「至高の宴」</a>にまとめました。どれくらいの確率で変わるかは、ゲームには書かれていません。'],
    ['その他','別の料理に変わることがある料理や、ほかの料理から変わってできる料理を、絞り込みで探せるようにしてほしい','<a href="#/zukan/dishes">料理図鑑</a>の「絞り込み」に「料理が変わる」を足しました。「ほかの料理に変わる」をえらぶと、作ったときにときどき「完璧な仕上がり！」になって、より高級な料理に変わることがある料理だけが出ます。「ほかの料理から変わる」をえらぶと、ほかの料理から変わってできる、より高級な料理だけが出ます。「至高の宴に変わる」では、「ミラクルの宴！」で至高の宴に変わることがある料理が出ます。どの料理に変わるかは、料理のくわしい画面で見られます。お知らせありがとうございました。'],
    ['その他','ペチュニアの種は、ティカのイベント「卒論の新たな進展」を終えても、白い種が1袋もらえるだけで、グレンマートには出てきませんでした','お知らせありがとうございます。<a href="#/zukan/plants">植物図鑑</a>のペチュニアに、「白は、ティカのご近所さんイベント「ティカパタタ」を最後の「卒論の新たな進展」まで進めると、種が1袋もらえる」「グレンマートでは売られていない」と書きました。赤と紫の種の手に入れ方は、まだしらべ中です。'],
    ['その他','夢幻の王様作物は、4マス全部に植えなくても、3マスでできました','ほかにも、3マスでできたという話がいくつもあったので、<a href="#/guide/farming">栽培のページ</a>と、植物図鑑の作物のページに書きました。種が1つだけでも、大きな作物・変わった作物・種の3マスを「L」の形にならべると、できることがあります。4マス目は空けておき、花や雑草が生えないようにしておきましょう。3マスでできるのが、もとからそう作られているのか、ゲームの不具合なのかは分かっていません。3マスと4マスのどちらができやすいかも、まだ分かっていません。お知らせありがとうございました。'],
    ['要望','図鑑埋めをしているので、図鑑の検索で、のぞきたいものを外して検索したい（たとえば、フリーモードから作れない秘伝レシピをのぞく）','できるようにしました。図鑑の検索らんで、ことばの前に「-」をつけると、そのことばをふくむものを、のぞけます。たとえば<a href="#/zukan/dishes">料理</a>で「-秘伝」と入れると、秘伝レシピをのぞいた料理が出ます。スマホでは「ー」でも大丈夫です。スペースで区切ると、いくつかのことばを合わせて使えます（例：「トマト -看板」）。お知らせありがとうございました。'],
    ['不具合報告','ペチュニアのペールパープルは、紫と紫ではなく、白と紫のかけあわせで生まれます','お知らせありがとうございます。<a href="#/zukan/plants">植物図鑑</a>のペチュニアを、「白＋紫→ペールパープル」に直しました。白＋赤でドーンピンク、ペールパープル＋ペールパープルでライトブルーが生まれます。お知らせありがとうございました。'],
    ['不具合報告','ペチュニアの種（白・赤・紫）は、グレンマートで売られています','お知らせありがとうございます。「卒論の新たな進展」を終えてもグレンマートに出なかったのは、ゲームの不具合で、いまは直っているそうです。<a href="#/zukan/plants">植物図鑑</a>のペチュニアを、「白・赤・紫の種は、グレンマートで1こ2コイン、1色につき1日20こまで買える」「ティカのご近所さんイベントの「卒論の新たな進展」を終えたあと、ゲームの中で日付が変わると、グレンマートに出るようになる」「まだ終えていないときは、種を売っているほかの人の星で買える」に直しました。お知らせありがとうございました。'],
    ['不具合報告','ペチュニアのライトブルーは、ドーンピンクとペールパープルではなく、ペールパープルとペールパープルのかけあわせで生まれます','お知らせありがとうございます。<a href="#/zukan/plants">植物図鑑</a>のペチュニアと、<a href="#/guide/flower-breeding">花の交配のページ</a>を、「ペールパープル＋ペールパープル→ライトブルー」に直しました。お知らせありがとうございました。'],
  ];
  const FAQK=['質問','要望','不具合報告','その他'];
  const faqPage=el=>{let cur=ls.get('faqcat','all');if(cur!=='all'&&!FAQK.includes(cur))cur='all';
    el.innerHTML=head('Q&A','よくある質問','サイトの使い方や、いただいたお問い合わせへの答えをのせています。')+`<div class="wrap"><div class="subcats" role="tablist" aria-label="Q&Aの種類">${[['all','すべて'],...FAQK.map(k=>[k,k])].map(([k,l])=>`<button type="button" role="tab" data-fq="${k}" class="${cur===k?'on':''}" aria-selected="${cur===k}">${l}<small class="fqn">${k==='all'?FAQ.length:FAQ.filter(x=>x[0]===k).length}</small></button>`).join('')}</div></div><main class="wrap">${window.SITE&&SITE.formUrl?`<a class="panel rv qa-form" href="${SITE.formUrl}" target="_blank" rel="noopener noreferrer"><b>質問・まちがいの連絡はこちら</b><span class="note">ここにない質問や、要望、まちがい・不具合の連絡は、お問い合わせフォーム（Google フォーム）から送れます。いただいたお問い合わせは、名前や連絡先をのせずに、ここで答えることがあります。</span><span class="go" aria-hidden="true">→</span></a>`:''}<ul class="stack one qa-list"></ul></main>`;
    const L=el.querySelector('.qa-list');
    const draw=()=>{const xs=FAQ.filter(x=>cur==='all'||x[0]===cur).reverse();L.innerHTML=xs.length?xs.map(([k,q,a],i)=>`<li class="panel qa"><details${i===0?' open':''}><summary><span class="qm" aria-hidden="true">Q</span><span>${cur==='all'?`<small class="qk">${k}</small>`:''}${q}</span></summary><p>${a}</p></details></li>`).join(''):`<li class="empty">まだありません</li>`;};
    el.querySelector('.subcats').addEventListener('click',e=>{const b=e.target.closest('[data-fq]');if(!b)return;cur=b.dataset.fq;ls.set('faqcat',cur);el.querySelectorAll('[data-fq]').forEach(x=>{const on=x===b;x.classList.toggle('on',on);x.setAttribute('aria-selected',on);});draw();});
    draw();reveal(el);};

  /* ================= home & record ================= */
  function totals(){const trTot=TR.reduce((s,x)=>s+x.stages.length,0),trDone=TR.reduce((s,x)=>s+trailDone(x),0);
    return [['生物（入手）',R.c.size,CRE.length,'#/zukan/creatures'],[`生物（${rank(3)}サイズ3）`,R.cmax.size,CRE.length,'#/zukan/creatures','gold'],[`生物（${ic('rainbow')}レインボー）`,R.rainbow.size,CRE.length,'#/zukan/creatures','rainbow'],['植物',R.p.size,PL.length,'#/zukan/plants'],['植物（色・形）',PL.reduce((n,x)=>n+pvCount(x)[0],0),PL.reduce((n,x)=>n+pvCount(x)[1],0),'#/zukan/plants'],['料理',R.d.size,DISH.length,'#/zukan/dishes'],['家具',R.f.size,FU.length,'#/zukan/furniture'],['服とコーデ',R.w.size,WE.length,'#/zukan/clothes'],['住民',R.n.size,NB.length,'#/list/neighbors'],['ヴィネット',R.v.size,VG.length,'#/list/vignettes'],['モーション',R.m.size,MO.length,'#/list/motions'],['ルミートレイル',trDone,trTot,'#/list/trail']];}
  /* ================= daily checklist ================= */
  const DAILY=[
    {id:'login',t:'ログインの報酬を受け取る',s:'イベントセンターの「樹の下でお茶を7杯」など',i:'ui/app-event'},
    {id:'trail',t:'ルミートレイルのデイリーを1周する',s:'さいしょの1周で、ルカの芽がもらえる',i:'ui/app-trail'},
    {id:'season',t:'雪見シーズンのデイリートレイルを進める',s:'「スノースプリングのアーキボ」を集める',i:'season/s-archibo',ev:'ev-001'},
    {id:'memo',t:'メインメモのストーリーを進める',s:'新しいお話が出ていたら、進めておこう',i:'ui/daily-memo'},
    {id:'farm',t:'作物と花に水やりをする',s:'花の交配や、大きな作物・夢幻の王様作物づくりも進めよう',i:'ui/bond-water'},
    {id:'nb',t:'ご近所さんと話す・プレゼントをわたす',s:'1人1日1回。顔をおすと、その人の分をチェックできる',i:'ui/app-friend'},
    {id:'quiz',t:'モルスの知識クイズに答える',s:'1日1回。正解すると、万象チケットが1枚もらえる',i:'neighbor/103'},
    {id:'shop',t:'グレンマートの日がわり商品を見る',s:'作物の種も、ここで買える',i:'ui/bond-farm'},
    {id:'anchor',t:'ルミーテレショップでスターアンカーを買う',s:'日がわり商品の「旅行用グッズ」で、毎日3つまで',i:'ui/daily-anchor'},
    {id:'coord',t:'ルミーテレショップのデイリーコーデを見る',s:'日がわり商品の服が、毎日入れかわる',i:'ui/daily-coord'},
    {id:'jelly',t:'スターマーケットでマーケットゼリーを集める',s:'1日80こまで手に入る',i:'ui/jelly'},
    {id:'hat',t:'マジカルハットチケットの無料分を交換する',s:'スターマーケットの交換所で。マジカルハット・ルーレットを回せる',i:'ui/daily-ticket'},
    {id:'market',t:'青果市で作物を売る',s:'買ってくれる値段は、日によって変わる',i:'item/1'},
    {id:'order',t:'スターオーダーで料理をとどける',s:'1日に受けられる数は決まっている',i:'ui/app-order'},
    {id:'cook',t:'料理を作って、上達度を上げる',s:'同じ料理をくり返し作ると上達度が上がり、売値もアップ',i:'ui/daily-cook'},
    {id:'gather',t:'木を切る・石をほる',s:'木材や石は、家具づくりなどに使う',i:'material/m10'},
    {id:'star',t:'飛流星と漂流星を集める',s:'飛流星は空から1日3〜5こ（虫捕り網で）、漂流星は海岸に1日1〜3こ',i:'ui/daily-meteor'},
    {id:'snowman',t:'雪だるまを作る',s:'マイ星に雪がつもった日だけ・1日3体まで',i:'ui/wx-snow'},
    {id:'hoyolab',t:'HoYoLABでログインボーナスを受け取る',s:'ゲームの外（HoYoLABのアプリやサイト）で',i:'ui/app-gram'}];
  /* アジアサーバーは、日本時間の毎朝7時に新しい日になる */
  const dayKey=()=>new Date(Date.now()+2*36e5).toISOString().slice(0,10);
  const dayLeft=()=>{const n=Date.now(),t=new Date(n+2*36e5);t.setUTCHours(0,0,0,0);const r=t.getTime()-2*36e5+864e5-n;const h=Math.floor(r/36e5),m=Math.floor(r%36e5/6e4);return h?`${h}時間${m}分`:`${m}分`;};
  const dailyItems=()=>DAILY.filter(x=>{if(!x.ev)return true;const e=EVENTS.find(v=>v.id===x.ev);return e&&evState(e)==='now';});
  const dailyDone=()=>{const v=ls.get('daily',null);return new Set(v&&v.d===dayKey()&&Array.isArray(v.done)?v.done:[]);};
  /* ご近所さん：1人ずつ1日1回 */
  const DAILY_NB_SKIP=[];
  const dailyNbList=()=>{const all=NB.filter(x=>x.type==='招待'&&!DAILY_NB_SKIP.includes(x.id)),mine=all.filter(x=>R.n.has(x.id));return mine.length?mine:all;};
  const dailyNbDone=()=>{const v=ls.get('dailyNb',null);return new Set(v&&v.d===dayKey()&&Array.isArray(v.done)?v.done:[]);};
  const dailyNbHtml=()=>{const dn=dailyNbDone();return `<div class="dl-nb" role="group" aria-label="ご近所さんごとのチェック">${dailyNbList().map(x=>`<button type="button" class="dl-nbi${dn.has(x.id)?' on':''}" data-dlnb="${x.id}" aria-pressed="${dn.has(x.id)}" title="${esc(x.name)}"><img src="${AS}img/neighbor/${x.id}.webp" alt="${esc(x.name)}" width="30" height="30" loading="lazy"><i aria-hidden="true">${ic('check')}</i></button>`).join('')}</div>`;};
  const dailyHtml=()=>{const it=dailyItems(),dn=dailyDone(),c=it.filter(x=>dn.has(x.id)).length;
    const fold=ls.get('dailyFold',false);
    return `<section class="panel rv daily${fold?' fold':''}" id="daily" aria-labelledby="daily-h"><div class="dl-top"><h2 class="dl-h" id="daily-h">${ic('check')}今日やること</h2><span class="dl-c${c===it.length?' all':''}"><b>${c}</b>/${it.length}</span><button type="button" class="dl-fold" aria-expanded="${!fold}" aria-controls="daily-body">${fold?'ひらく':'たたむ'}</button></div><div class="dl-body" id="daily-body">
      <p class="note">全部やらなくても大丈夫。できるものから進めよう。毎朝7時（日本時間）に新しい日になり、チェックが外れます（のこり ${dayLeft()}）。</p>
      <ul class="dl-list">${it.map(x=>`<li><label class="dl-i${dn.has(x.id)?' on':''}"><input type="checkbox" data-dl="${x.id}"${dn.has(x.id)?' checked':''}><img src="${AS}img/${x.i}.webp" alt="" width="36" height="36" loading="lazy"><span><b>${esc(x.t)}</b><small>${esc(x.s)}</small></span><i class="dl-box" aria-hidden="true">${ic('check')}</i></label>${x.id==='nb'?dailyNbHtml():''}</li>`).join('')}</ul>
      <div class="dl-foot"><a href="#/guide/daily-routine">毎日やることのくわしいガイド →</a><button type="button" class="dl-clear">チェックを全部はずす</button></div></div></section>`;};
  const bindDaily=el=>{const box=el.querySelector('#daily');if(!box)return;
    const save=()=>{const done=[...box.querySelectorAll('[data-dl]:checked')].map(i=>i.dataset.dl);ls.set('daily',{d:dayKey(),done});
      box.querySelectorAll('[data-dl]').forEach(i=>i.closest('.dl-i').classList.toggle('on',i.checked));
      const c=box.querySelector('.dl-c');c.querySelector('b').textContent=done.length;c.classList.toggle('all',done.length===box.querySelectorAll('[data-dl]').length);};
    box.addEventListener('change',e=>{if(e.target.matches('[data-dl]'))save();});
    const saveNb=()=>{const btn=[...box.querySelectorAll('[data-dlnb]')],done=btn.filter(b=>b.classList.contains('on')).map(b=>+b.dataset.dlnb);ls.set('dailyNb',{d:dayKey(),done});
      const main=box.querySelector('[data-dl="nb"]');if(main&&btn.length&&done.length===btn.length&&!main.checked){main.checked=true;save();}};
    box.addEventListener('click',e=>{const b=e.target.closest('[data-dlnb]');if(!b)return;const on=b.classList.toggle('on');b.setAttribute('aria-pressed',String(on));saveNb();});
    box.querySelector('.dl-clear').addEventListener('click',()=>{box.querySelectorAll('[data-dl]').forEach(i=>i.checked=false);box.querySelectorAll('[data-dlnb]').forEach(b=>{b.classList.remove('on');b.setAttribute('aria-pressed','false');});saveNb();save();});
    box.querySelector('.dl-fold').addEventListener('click',e=>{const f=box.classList.toggle('fold');ls.set('dailyFold',f);e.currentTarget.textContent=f?'ひらく':'たたむ';e.currentTarget.setAttribute('aria-expanded',String(!f));});};
  const homePage=(el,animate)=>{const t=totals(),all=t.reduce((s,x)=>s+x[1],0),den=t.reduce((s,x)=>s+x[2],0);
    const code=CODES.filter(c=>codeLive(c)&&!R.code.has(c.code)).sort((a,b)=>codeT(a)-codeT(b))[0];
    el.innerHTML=$('#heroTpl').innerHTML+`<main class="wrap home">
      ${dailyHtml()}
      <a class="panel rv guidecard" href="#/guide/beginner"><span class="gc-en">攻略ガイド</span><b>初心者ガイド</b><span class="note">星での暮らしをはじめたら、最初にやっておきたいこと</span><span class="go" aria-hidden="true">→</span></a>
      <section class="panel rv prog"><h2 class="sec">記録の進み具合</h2><div class="ring" style="--p:${pct(all,den)}"><b>${pct(all,den)}<small>%</small></b><span>全体</span></div><div class="meters">${t.map(x=>`<a href="${x[3]}">${meter(x[1],x[2],x[0],x[4]||'')}</a>`).join('')}</div></section>
      <section class="rv"><h2 class="sec">${appIc('app-event',24)}お知らせ</h2><ul class="stack">${EVENTS.filter(e=>evState(e)!=='end'&&(e.group||'limited')==='limited').map(e=>evRow(e,true)).join('')}${code?codeRow(code):''}</ul></section>
      <section class="rv"><h2 class="sec">図鑑と一覧</h2><div class="tiles">${[['#/zukan/creatures','生物',`${CRE.length}種`,'creatures'],['#/zukan/plants','植物',`${PL.length}種類`,'plants'],['#/zukan/dishes','料理',`${DISH.length}品`,'dishes'],['#/zukan/furniture','家具',`${FU.length}こ`,'furniture'],['#/zukan/clothes','服とコーデ',`${WE.length}こ`,'app-coord'],['#/list/neighbors','ご近所さん',`${NB.length}人`,'app-friend'],['#/list/islets','スターランド',`${IS.length}か所`,'app-compass'],['#/list/vignettes','ヴィネット',`${VG.length}こ`,'app-vignette'],['#/calc','材料計算','家具の素材'],['#/list/motions','モーション',`${MO.length}種`],['#/list/trail','ルミー<wbr>トレイル',`${TR.length}項目`,'app-trail'],['#/info/gacha','星海の呼び舟',`${D.gacha.length}件`,'app-wish'],['#/info/codes','交換コード',`${CODES.filter(codeLive).length}件`]].map(([h,a,b,k])=>`<a class="tile${k?' tci':''}" href="${h}">${k?(k.startsWith('app-')?`<span class="tic app">${appIc(k)}</span>`:`<span class="tic">${catIc(k)}</span>`):''}<b>${a}</b><small>${b}</small></a>`).join('')}</div></section></main>`;
    bindDaily(el);reveal(el,animate);};
  const recordMap=x=>x!=null&&typeof x==='object'&&!Array.isArray(x);
  const countMap=(x,id)=>recordMap(x)&&Object.entries(x).every(([k,n])=>id.test(k)&&Number.isSafeInteger(n)&&n>=0);
  const recordPage=(el,animate)=>{const t=totals();
    el.innerHTML=head('Records & Backup','記録とバックアップ','種類ごとに、どれだけ集めたかを見られます。記録のバックアップもできます。')+`<main class="wrap"><section class="panel rv"><div class="meters">${t.map(x=>`<a href="${x[3]}">${meter(x[1],x[2],x[0],x[4]||'')}</a>`).join('')}</div></section>
      <section class="panel rv bk"><h2 class="sec">バックアップ</h2><p>収集記録と、材料計算の「作りたい家具」「持っている数」を書き出せます。スマホを買いかえる前や、ブラウザを変える前に、ファイルを残しておいてください。</p>
      <div class="bk-btns"><button type="button" class="btn solid" id="exp">書き出す</button><label class="btn">読み込む<input type="file" id="imp" accept="application/json" hidden></label></div><p class="note">読みこむと、収集記録がファイルの内容に入れかわります。材料計算の記録があるファイルでは、材料計算も入れかわります。レインボーの記録が入っていない古いファイルを読み込んでも、今のレインボーの記録は残ります。</p></section></main>`;
    el.querySelector('#exp').onclick=()=>{const data={v:2,at:new Date().toISOString(),tr:R.tr,calc:CALC.list,have:CALC.have};SETS.forEach(k=>data[k]=[...R[k]]);const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,1)],{type:'application/json'}));a.download='petitpla-dex-backup.json';a.click();toast('書き出しました');};
    el.querySelector('#imp').onchange=e=>{const f=e.target.files[0];e.target.value='';if(!f)return;f.text().then(t=>{const d=JSON.parse(t);
      const ok=recordMap(d)&&SETS.some(k=>Array.isArray(d[k]))&&SETS.every(k=>d[k]==null||Array.isArray(d[k]))&&
        (d.tr==null||recordMap(d.tr))&&(d.crb==null||Array.isArray(d.crb))&&
        (!Object.hasOwn(d,'calc')||countMap(d.calc,/^f\d+$/))&&(!Object.hasOwn(d,'have')||countMap(d.have,/^m\d+$/));
      if(!ok){toast('ぷちぷら図鑑のバックアップファイルではないようです');return;}
      const hasCalc=Object.hasOwn(d,'calc')||Object.hasOwn(d,'have');
      if(!confirm(`収集記録${hasCalc?'と、ファイルに入っている材料計算の記録':''}が、このファイルの内容に入れかわります。いいですか？`))return;
      const rainbow=d.rainbow??d.crb??R.rainbow;
      SETS.forEach(k=>R[k]=new Set(d[k]||[]));restoreRainbow(rainbow);R.tr=d.tr||{};
      if(hasCalc){CALC.list=d.calc??CALC.list;CALC.have=d.have??CALC.have;calcSave();}
      const y=scrollY;
      save();toast('読み込みました');route(false);scrollTo(0,y);}).catch(()=>toast('読み込めませんでした'));};reveal(el,animate);};

  /* ================= about: privacy / terms / contact ================= */
  const ext=(u,t)=>`<a href="${u}" target="_blank" rel="noopener noreferrer">${t}</a>`;
  const L_DATE='2026年12月4日',L_OWNER='らみ',L_FORM=(window.SITE&&SITE.formUrl)?ext(SITE.formUrl,'お問い合わせフォームを開く'):'<span class="note">フォームは準備中です。できるまでは X の DM で連絡してください。</span>';
  const L_X=ext('https://x.com/_Ram1x','@_Ram1x'),L_TT=ext('https://www.tiktok.com/@_ram1x','@_ram1x');
  const docHead=(upd)=>`<p class="doc-date">はじめに作った日：${L_DATE}${upd?`　さいごに変えた日：${L_DATE}`:''}</p>`;
  const sec=(n,t,body)=>`<section class="doc-sec"><h2><span class="doc-n">${n}</span>${t}</h2>${body}</section>`;
  const sendCard=(name,co,info,why,links)=>`<div class="send"><h3>${name}</h3><dl>
    <div><dt>送り先</dt><dd>${co}</dd></div><div><dt>送られる情報</dt><dd>${info}</dd></div>
    <div><dt>使う目的</dt><dd>${why}</dd></div><div><dt>送り先の決まり</dt><dd>${links}</dd></div></dl></div>`;

  const privacyPage=el=>{
    const off=!(window.PPAnalytics&&PPAnalytics.enabled());
    el.innerHTML=head('Privacy','プライバシーポリシー','ぷちぷら図鑑が、みなさんの情報をどうあつかうかについて。')+`<main class="wrap"><article class="panel doc rv">
    ${docHead(false)}
    <p>ぷちぷら図鑑（このページでは「このサイト」と書きます）を作っている人（「運営者」と書きます）は、このサイトを使う人（「利用者」と書きます）の情報を、個人情報保護法などの法律を守って、次のようにあつかいます。</p>

    ${sec(1,'集める情報',`<h3>(1) 利用者のスマホやパソコンの中にだけ保存する情報</h3>
      <p>生き物・植物・料理・住民・モーション・ルミートレイルの記録、交換コードを受け取ったかどうかの記録、表示の設定（ライト／ダーク、「いま」ページでえらんだ条件など）は、利用者のブラウザの中（ローカルストレージ）にだけ保存します。これらの情報は、運営者やほかの会社などへは送られません。運営者が見ることもできません。</p>
      <h3>(2) アクセス解析（サイトがどれくらい見られているかを調べるしくみ）で集める情報</h3>
      <p>このサイトは、Google LLC のアクセス解析サービス「Google アナリティクス」を使っています。Google アナリティクスは Cookie（クッキー）を使って、見たページ、見た日時、どこから来たか、スマホ・パソコンやブラウザの種類、だいたいの地域（国や都道府県くらい）などの情報を集めます。これらは、全体の数（統計）として使います。</p>
      <p class="doc-key"><b>アクセス解析で、個人情報（だれなのかがわかる情報）を集めることはありません。</b>このサイトは、名前・メールアドレス・電話番号・住所・ゲームのアカウントなど、だれなのかがわかる情報を Google アナリティクスに送りません。Cookie に保存される番号は、ブラウザごとにでたらめに作られるもので、運営者がこれを名前などと結びつけることはありません。運営者が、見た人がだれなのかを知ることはできません。また、このサイトの記録（入手したかどうかなど）も送りません。</p>
      <h3>(3) お問い合わせで受け取る情報</h3>
      <p>お問い合わせフォーム（Google フォーム）に書かれた内容（名前またはハンドルネーム、返信先、お問い合わせの内容など、本人が書いた情報）と、X（旧Twitter）のダイレクトメッセージで送られた内容と、送った人のアカウントの情報を受け取ります。</p>
      <h3>(4) サイトをとどけるサーバーが記録する情報</h3>
      <p>このサイトは、GitHub, Inc. の「GitHub Pages」を使ってとどけています。GitHub は、安全を守るために、アクセスした人の IP アドレスなどを記録します。運営者は、この記録を手に入れたり見たりすることはできません。</p>`)}

    ${sec(2,'利用目的',`<p>集めた情報は、次のことのためだけに使います。</p><ul class="doc-list">
      <li>記録の機能や表示の設定を使えるようにするため（スマホやパソコンの中だけで使われます）</li>
      <li>このサイトがどのように使われているかを知り、内容や使いやすさをよくするため</li>
      <li>お問い合わせに答えたり、のっている内容のまちがいや不具合を直したりするため</li>
      <li>いただいたお問い合わせとその答えを、「Q&amp;A」のページにのせるため（名前・ハンドルネーム・連絡先など、だれなのかがわかる情報はのせません。言葉を少し変えてのせることがあります）</li>
      <li>ずるいアクセスや、めいわくな行いに対応するため</li></ul>`)}

    ${sec(3,'利用者の情報が外へ送られること',`<p>このサイトを見ると、次の会社へ利用者の情報が送られます。</p>
      ${sendCard('Google アナリティクス','Google LLC（米国）','見たページの URL、どこから来たか、見た日時、スマホ・パソコンやブラウザの情報、Cookie に保存された番号、IP アドレス（だいたいの地域を知るために使われ、Google アナリティクスには保存されません）','アクセス解析',`${ext('https://policies.google.com/privacy?hl=ja','Google プライバシーポリシー')}<br>${ext('https://policies.google.com/technologies/partner-sites?hl=ja','Google のサービスを使用するサイトやアプリから収集した情報の Google による使用')}`)}
      ${sendCard('GitHub Pages','GitHub, Inc.（米国）','IP アドレス、見たページの URL、ブラウザの情報など、通信に必要な情報','このサイトをとどけること、安全を守ること',ext('https://docs.github.com/ja/site-policy/privacy-policies/github-general-privacy-statement','GitHub 一般プライバシーステートメント'))}
      <p>次のサービスへは、利用者がこのサイトのリンクを開いたときだけ、情報が送られます。リンク先では、それぞれのサービスの決まりにしたがって、情報があつかわれます。</p>
      ${sendCard('お問い合わせフォーム（Google フォーム）','Google LLC（米国）','フォームに書いた内容、通信に必要な情報','お問い合わせの受け付け',ext('https://policies.google.com/privacy?hl=ja','Google プライバシーポリシー'))}
      ${sendCard('X（旧Twitter）','X Corp.（米国）','X を使うときの情報（X の決まりによります）','お問い合わせの受け付け、運営者からのお知らせ',ext('https://x.com/ja/privacy','X プライバシーポリシー'))}
      ${sendCard('TikTok','TikTok の運営会社','TikTok を使うときの情報（TikTok の決まりによります）','運営者からのお知らせ',ext('https://www.tiktok.com/legal/privacy-policy-row?lang=ja','TikTok プライバシーポリシー'))}
      <p class="note">このサイトでは、文字のフォントや画像をすべてこのサイトからとどけているので、上の会社のほかには情報を送っていません。</p>`)}

    ${sec(4,'Cookie と、アクセス解析を止める方法',`<p>Google アナリティクスは、利用者を見分けるために Cookie（_ga、_ga_ ではじまるもの。使える期間はいちばん長くて2年）を使います。Google アナリティクスに記録された、見たページなどのデータは、運営者の設定で <b>14か月</b> だけ保存されます。保存されるのは、上の 1-(2) の、全体の数（統計）にするための情報だけで、<b>個人情報（だれなのかがわかる情報）は入っていません</b>。14か月をすぎたくわしいデータは、自動で消されます（1日ごとに見られた数などの合計は残ります）。広告のための機能（Google シグナル、一人ひとりに合わせた広告など）は使いません。</p>
      <p>アクセス解析は、次のどれかの方法で止められます。</p><ul class="doc-list">
      <li>下の「このスマホ・パソコンでアクセス解析を止める」をオンにする（このスマホやパソコンの、このブラウザだけで使えます）</li>
      <li>${ext('https://tools.google.com/dlpage/gaoptout?hl=ja','Google アナリティクス オプトアウト アドオン')}を使う</li>
      <li>ブラウザの設定で Cookie を受け取らないようにする</li></ul>
      <div class="optout"><div><b>このスマホ・パソコンでアクセス解析を止める</b><small>オンにすると、このサイトは Google アナリティクスを読みこみません。</small></div>
      <button type="button" class="switch" role="switch" aria-checked="${off}" id="gaOff" aria-label="このスマホ・パソコンでアクセス解析を止める"><span></span></button></div>`)}

    ${sec(5,'ほかの人や会社にわたすこと',`<p>運営者は、次のときをのぞいて、集めた情報を、本人が「いいよ」と言わないまま、ほかの人や会社（第三者）にわたしません。</p><ul class="doc-list">
      <li>法律で決められているとき</li><li>人の命や体、お金や持ち物を守るために必要で、本人に「いいよ」と言ってもらうのがむずかしいとき</li>
      <li>国や役所などが法律で決められた仕事をするのに協力する必要があり、本人に聞くと、その仕事のじゃまになるおそれがあるとき</li></ul>
      <p>お問い合わせフォームの内容は、Google LLC（米国）のサービスの中に保存されます。アメリカの、個人情報を守るしくみについては、個人情報保護委員会のウェブサイトにのっている情報を見てください。</p>`)}

    ${sec(6,'保存する期間と、情報を守るためにしていること',`<p>お問い合わせで受け取った情報のうち、保存するのは「お問い合わせの内容」と「受け付けた日時」だけです。これは、のっている内容を直したり、サイトをよくしたりしたときの記録として残します。</p>
      <p>名前・ハンドルネーム、返信先、X のアカウント名など、ほかの情報は、対応が終わったらすぐに消します。お問い合わせの内容に、だれなのかがわかる情報（名前や連絡先など）が書かれていたときは、その部分も消します。</p>
      <p>ただし、法律で保存しなければならないときや、権利をおかされたこと・めいわくな行いに対応するために必要なときは、そのために必要な間だけ、ほかの情報も保存することがあります。</p>
      <p>受け取った情報は、運営者だけがあつかいます。使っているアカウントには2段階認証を設定するなどして、情報がもれたり、なくなったりしないようにしています。</p>`)}

    ${sec(7,'自分の情報を見たい・直したい・消したいとき',`<p>本人から、運営者が持っているその人の情報について、「何に使っているか教えてほしい」「見せてほしい」「直してほしい・付け足してほしい・消してほしい」「使うのをやめてほしい」「ほかの人や会社にわたすのをやめてほしい」と言われたときは、本人であることをたしかめてから、法律にしたがって、すぐに対応します。お問い合わせページの窓口から送ってください。本人かどうかは、お問い合わせのときと同じ方法（同じフォームの返信先や、同じ X のアカウント）でのやりとりでたしかめます。</p>
      <p>スマホやパソコンの中に保存された記録は、運営者は持っていません。ブラウザのサイトデータを消せば、自分で消すことができます。</p>`)}

    ${sec(8,'18さい未満の人へ',`<p>18さい未満の人がお問い合わせをするときは、おうちの人に「いいよ」と言ってもらってから連絡してください。</p>`)}

    ${sec(9,'このポリシーを変えるとき',`<p>運営者は、法律が変わったときや、このサイトの内容が変わったときに、このポリシーを変えることがあります。変えたときは、このページにのせて、「さいごに変えた日」を新しくします。利用者に大きく関係する変更は、このサイトのトップページでもお知らせします。</p>`)}

    ${sec(10,'お問い合わせ窓口',`<dl class="doc-dl"><div><dt>サイト名</dt><dd>ぷちぷら図鑑（Petitpla Dex）</dd></div><div><dt>運営者</dt><dd>${L_OWNER}</dd></div><div><dt>窓口</dt><dd><a href="#/about/contact">お問い合わせページ</a></dd></div></dl>`)}
    </article></main>`;
    el.querySelector('#gaOff').onclick=e=>{const b=e.currentTarget;const v=b.getAttribute('aria-checked')!=='true';b.setAttribute('aria-checked',v);window.PPAnalytics&&PPAnalytics.setEnabled(!v);toast(v?'このスマホ・パソコンでアクセス解析を止めました':'アクセス解析を再開しました');};
    reveal(el);};

  const termsPage=el=>{el.innerHTML=head('Terms','利用規約・免責事項','ぷちぷら図鑑を使うときの約束です。')+`<main class="wrap"><article class="panel doc rv">
    ${docHead(false)}
    <p>この利用規約（このページでは「この規約」と書きます）は、ぷちぷら図鑑（「このサイト」と書きます）を使うときの決まりです。このサイトを使った人は、この規約に「いいよ」と言ったものとします。</p>

    ${sec(1,'このサイトについて',`<p>このサイトは、ゲーム『プチプラネット』のファンが作った、非公式のサイトです。ゲームを作っている会社・運営している会社（HoYoverse／COGNOSPHERE）とは関係がなく、公式にみとめられたものではありません。このサイトのことは、ゲームの会社に問い合わせないでください。</p><p>このサイトは、お金をもうけるためではなく、個人で作っています。広告はのせていません。ゲームの画像や名前などは、権利元が出しているきまりにしたがって使っています。まだ正式に公開されていない内容はのせません。</p>`)}

    ${sec(2,'のせている情報',`<ul class="doc-list"><li>のせている内容が正しく、新しくなるようにがんばっていますが、正しいこと・全部そろっていること・役に立つことを約束するものではありません。</li>
      <li>ゲームのアップデートなどで、ゲームの本当の内容とちがうことがあります。</li>
      <li>のせている内容を、知らせずに変えたり消したりすることがあります。</li></ul>`)}

    ${sec(3,'記録の機能について',`<p>記録は、使っているスマホやパソコンのブラウザにだけ保存されます。次のようなときは記録が消えることがあり、もとにはもどせません。</p><ul class="doc-list">
      <li>ブラウザの履歴やサイトデータを消したとき</li><li>プライベートブラウズ（シークレットモード）で使ったとき</li>
      <li>スマホ・パソコンやブラウザを変えたとき、またはこわれたとき</li><li>ブラウザが、保存したデータを自動で整理したとき</li></ul>
      <p>大切な記録は、「記録」ページからバックアップを書き出して、とっておいてください。</p>`)}

    ${sec(4,'責任について（免責事項）',`<ul class="doc-list"><li>このサイトを使ったことで起きた損（記録が消えた、のっている内容を信じて決めたことで困った、ゲームの中で損をした、などもふくみます）について、運営者は、わざとしたときや、とても大きな不注意があったときをのぞいて、責任をおいません。</li>
      <li>このサイトからリンクしている、ほかのサイトの内容について、運営者は責任をおいません。</li>
      <li>このサイトは、すべてのスマホ・パソコンやブラウザで動くことを約束するものではありません。</li></ul>`)}

    ${sec(5,'してはいけないこと',`<p>このサイトを使うときに、次のことをしてはいけません。</p><ul class="doc-list">
      <li>法律や、社会のルール・マナーに反すること</li>
      <li>このサイトのサーバーやネットワークに、大きな負担をかけること（プログラムを使って、とてもたくさんアクセスすることなど）</li>
      <li>このサイトの運営のじゃまをすること、または、ずるい方法でアクセスすること</li>
      <li>このサイトを、公式のサイトだとかんちがいさせること</li>
      <li>このサイトの文章・デザイン・プログラムを、引用（出どころを書いて少しだけ使うこと）のはんいをこえて、ゆるしなくコピーしたり、ほかの場所にのせたりすること</li>
      <li>ゲームを作っている会社・運営している会社や、ほかの人の権利をおかすこと</li></ul>`)}

    ${sec(6,'権利表記',`<dl class="doc-dl"><div><dt>ゲームの中の画像・名前など</dt><dd>著作権・商標権は HoYoverse にあります。</dd></div>
      <div><dt>公式アートワーク（トップページの月・惑星の画像、サイトアイコン、SNS で共有したときの画像、ガチャのバナー画像、イベント情報の画像）</dt><dd>©COGNOSPHERE</dd></div>
      <div><dt>権利元のコピーライト</dt><dd lang="en">© All rights reserved by miHoYo. Other properties belong to their respective owners.</dd></div>
      <div><dt>このサイトが自分で作った文章・デザイン・プログラム</dt><dd>運営者にあります。</dd></div></dl>
      <p>権利を持っている人や会社から、のせている内容を変えてほしい・消してほしいと連絡があったときは、すぐに対応します。</p>`)}

    ${sec(7,'リンクについて',`<p>このサイトへのリンクは自由です。連絡はいりません。トップページではないページに、直接リンクしてもかまいません。ただし、このサイトのページを、ほかのサイトのわくの中に出すことや、このサイトを公式のサイトのように紹介することは、やめてください。</p>`)}

    ${sec(8,'サイトを変えたり止めたりすること',`<p>運営者は、知らせずにこのサイトの内容を変えたり、しばらく止めたり、やめたりすることがあります。そのために起きた損について、運営者は、わざとしたときや、とても大きな不注意があったときをのぞいて、責任をおいません。</p>`)}

    ${sec(9,'この規約を変えるとき',`<p>運営者は、必要なときに、この規約を変えることがあります。変えた規約は、このページにのせたときから使われます。</p>`)}

    ${sec(10,'準拠法',`<p>この規約は、日本の法律にもとづいて考えます。</p>`)}
    </article></main>`;reveal(el);};

  const contactPage=el=>{el.innerHTML=head('Contact','お問い合わせ','まちがいや不具合を見つけたら、ここから教えてください。')+`<main class="wrap"><div class="stack one">
    <article class="panel doc rv"><h2 class="sec">受け付けていること</h2><ul class="doc-list">
      <li>のっている内容のまちがい・足りないところ</li><li>表示や記録の不具合</li><li>権利を持っている人や会社からの連絡（先に対応します）</li><li>そのほか、このサイトについての意見</li></ul>
      <p class="note">ゲームそのもののしくみや不具合、ゲームへのお願いには答えられません。ゲームの公式の窓口に問い合わせてください。</p></article>
    <article class="panel doc rv"><h2 class="sec">連絡方法</h2>
      <dl class="doc-dl"><div><dt>お問い合わせフォーム（おすすめ）</dt><dd>${L_FORM}<small>Google フォームを使っています。返事がほしいときは、返信先を書いてください。</small></dd></div>
      <div><dt>X（旧Twitter）のダイレクトメッセージ</dt><dd>${L_X}<small>DM を受け取れるようにしています。</small></dd></div></dl>
      <p class="note">お問い合わせは「質問・要望・不具合報告・その他」に分けて受け付けています。いただいたお問い合わせは、名前や連絡先をのせずに、<a href="#/info/faq">Q&amp;A</a>で答えることがあります。</p>
      <p class="note">すべてのお問い合わせに返事ができるとはかぎりません。返信先など、連絡のための情報は、対応が終わったら消して、内容と日時だけを記録として残します。受け取った情報のあつかいは<a href="#/about/privacy">プライバシーポリシー</a>をご覧ください。</p></article>
    <article class="panel doc rv"><h2 class="sec">運営者</h2>
      <dl class="doc-dl"><div><dt>運営者</dt><dd>${L_OWNER}</dd></div><div><dt>X</dt><dd>${L_X}</dd></div><div><dt>TikTok</dt><dd>${L_TT}<small>お問い合わせは X の DM またはフォームでお願いします。</small></dd></div></dl></article>
    </div></main>`;reveal(el);};

  /* ================= furniture / materials / islets / calc ================= */
  const CR=window.DEX_CRAFT||{furn:[],mats:[],islets:[]}, FU=CR.furn, MA=CR.mats, IS=CR.islets;
  const FUi={},MAi={};FU.forEach(x=>FUi[x.id]=x);MA.forEach(x=>MAi[x.id]=x);
  const PLi={};PL.forEach(x=>PLi[x.id]=x);const CREi={};CRE.forEach(x=>CREi[x.id]=x);const NBi={};NB.forEach(x=>NBi[x.id]=x);
  const USE={};FU.forEach(f=>(f.rec||[]).forEach(([m,q])=>(USE[m]=USE[m]||[]).push([f.id,q])));
  const matImg=m=>m.img?m.img:m.cre?CREi[m.cre]?.img:m.plant?(m.color?(IMG.plant[m.plant]?.colors||[]).find(c=>c.label===m.color||c.c===m.color)?.src:null)||pImg(PLi[m.plant]):null;
  const giftImages=new Map([
    ...CRE.map(x=>[x.name.ja,x.img]),
    ...DISH.map(x=>[x.name.ja,x.img]),
    ...PL.map(x=>[x.name,pImg(x)]),
    ...FU.map(x=>[x.name,x.img]),
    ...MA.map(x=>[x.name,matImg(x)]),
    ...MO.map(x=>[x.name,x.img]),
    ...((window.DEX_WEAR||{}).wear||[]).map(x=>[x.name,x.img]),
    ...Object.entries(IMG.gift||{})
  ].filter(([,src])=>src));
  const go=(t,id,label,cls='')=>`<button type="button" class="ptag go ${cls}" data-go="${t}:${id}">${esc(label)}</button>`;
  const spName=s=>s.m?MAi[s.m]?.name:`${s.pre||''}${PLi[s.p]?.name||''}${s.c?`（${s.c}）`:''}`;
  const spImg=s=>{if(s.m){const m=MAi[s.m];return m?matImg(m):null;}const m=IMG.plant[s.p];if(!m)return null;
    if(s.c){const c=(m.colors||[]).find(y=>y.label===s.c);if(c)return c.src;}
    if(s.pre){const f=(m.forms||[]).find(y=>y.label===s.pre+(PLi[s.p]?.name||''));if(f)return f.src;}
    return PLi[s.p]?pImg(PLi[s.p]):null;};
  const spIc=(s,w)=>{const src=spImg(s);return src?`<img class="spi" src="${src}" alt="" width="${w}" height="${w}" loading="lazy">`:'';};
  const goI=(t,id,label,cls,src)=>`<button type="button" class="ptag go ${cls||''}" data-go="${t}:${id}">${src?`<img class="spi" src="${src}" alt="" width="22" height="22" loading="lazy">`:''}${esc(label)}</button>`;
  const spTag=s=>`<button type="button" class="ptag go" data-go="${s.m?'m':'p'}:${s.m||s.p}">${spIc(s,22)}${esc(spName(s))}</button>`;
  /* 詳細の中のリンク（ほかの詳細を開く） */
  const GO={w:id=>weDetail(WEi[id]),v:id=>vgDetail(VG.find(x=>x.id===id)),c:id=>creDetail(CREi[id]),p:id=>plDetail(PLi[id]),f:id=>fuDetail(FUi[id]),m:id=>maDetail(MAi[id]),i:id=>isDetail(IS.find(x=>x.id===id)),n:id=>nbDetail(NBi[id]),d:id=>diDetail(evItem.d(id))};
  document.addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(!b)return;e.preventDefault();const [t,raw]=b.dataset.go.split(':');const id=/^\d+$/.test(raw)?+raw:raw;
    if(!GO[t])return;const fn=()=>GO[t](id);if(openFn){openFn=fn;$('#detailBody').innerHTML=fn();$('#detail').scrollTop=0;}else openDetail(fn);});

  /* 家具 */
  const FGRP=[['all','すべて'],['家具','家具'],['かざり','かざり'],['キッチン・家電','キッチン・家電'],['床・壁・窓','床・壁・窓'],['外','外'],['そのほか','そのほか']];
  const FSC=['グレンマート','クリエイトカード','自分で作る','万象館','住民','小島・漂流星','そのほか'];
  function fuCard(x,i){const g=R.f.has(x.id);
    return `<li class="card rv${g?' got':''}" style="--i:${i%12}"><button type="button" class="hit" data-open="${x.id}" aria-label="${esc(x.name)}の詳細を見る"></button>
      ${thumbOr(x.img,x.name,'fu')}<div class="body"><div class="meta"><span class="no">${esc(x.type)}</span>${x.ser?`<span class="hp">${esc(x.ser)}</span>`:''}</div><h2 class="name">${esc(x.name)}</h2>
      <p class="tags">${x.rec?'<span>作れる</span>':''}${x.price!=null?`<span>売ると ${x.price}</span>`:''}${x.src?`<span>${esc(x.src[0])}</span>`:''}</p></div>
      <div class="recs">${rec('f',x.id,g,'持ってる')}</div></li>`;}
  const recList=x=>`<ul class="mats">${x.rec.map(([m,q])=>`<li>${thumbOr(matImg(MAi[m]),MAi[m].name)}${go('m',m,MAi[m].name,'plain')}<b>×${q??'?'}</b></li>`).join('')}</ul>`;
  function fuDetail(x){const g=R.f.has(x.id),same=x.ser?FU.filter(y=>y.ser===x.ser&&y.id!==x.id):[];const inCalc=!!CALC.list[x.id];
    return `<div class="d-hero fu">${x.img?`<img src="${x.img}" alt="" width="112" height="112">`:noImg(112)}</div><p class="d-no">家具 ・ ${esc(x.type)}</p><h2 class="d-name">${esc(x.name)}</h2><div class="d-recs">${rec('f',x.id,g,'持ってる','lg')}</div>
      <dl class="d-grid"><div><dt>シリーズ</dt><dd>${x.ser?esc(x.ser):'なし'}</dd></div><div><dt>大きさ</dt><dd>${x.size||'しらべ中'}</dd></div><div><dt>売ったときの値段</dt><dd>${x.price??'しらべ中'}</dd></div><div><dt>色</dt><dd>${x.col?x.col.join('・'):'しらべ中'}</dd></div><div class="w"><dt>素材</dt><dd>${x.mat?x.mat.join('・'):'しらべ中'}</dd></div></dl>
      <h3 class="d-h">手に入れ方 ${x.event?'':tmpTag}</h3>${x.src?`<ul class="dots">${x.src.map(s=>`<li>${esc(s)}</li>`).join('')}</ul>`:'<p class="note">しらべ中</p>'}${x.event?`<p class="note">${eventLink(x.event)}</p>`:''}
      ${x.rec?`<h3 class="d-h">作るのに使う材料 ${tmpTag}</h3>${recList(x)}<p class="note">工作台で1回に何こできるかなどは、しらべ中です。</p><button type="button" class="btn solid calc-add" data-calc="${x.id}">${inCalc?'材料計算のリストに入っています':'材料計算のリストに入れる'}</button> <a class="btn" href="#/calc">材料計算を開く</a>`:''}
      ${same.length?`<h3 class="d-h">同じシリーズの家具（${same.length}こ）</h3><div class="pref">${same.map(y=>go('f',y.id,y.name,R.f.has(y.id)?'gift':'')).join('')}</div>`:''}${TMP}`;}
  document.addEventListener('click',e=>{const b=e.target.closest('[data-calc]');if(!b)return;const id=b.dataset.calc;CALC.list[id]=(CALC.list[id]||0)+1;calcSave();toast('材料計算のリストに入れました');b.textContent='材料計算のリストに入っています';});
  const furniturePage=el=>{el.innerHTML=head('Furniture','家具',`${FU.length}こ の家具の手に入れ方と、作るのに使う材料が見られます。`);
    return listView(el,{items:FU,cats:FGRP,catOf:x=>x.grp,text:x=>x.name+(x.oldName||'')+x.type+(x.ser||'')+(x.col||[]).join('')+(x.src||[]).join(''),ph:'名前・シリーズ・色で検索',
      sorts:[['type','種類の順'],['name','名前の順'],['price','高く売れる順']],sorter:{type:(a,b)=>a.id.localeCompare(b.id),name:(a,b)=>a.name.localeCompare(b.name,'ja'),price:(a,b)=>(b.price??-1)-(a.price??-1)},
      chips:[['記録',[['un','','持ってない']]],['作れる',[['rec','','自分で作れる']]],['手に入れ方',FSC.map(s=>['sc',s,s])],['シリーズ',[['ser','','シリーズの家具']]]],
      pass:(x,f)=>(!f.un||!R.f.has(x.id))&&(!f.rec||x.rec)&&(!f.sc||(x.sc||[]).includes(f.sc))&&(!f.ser||x.ser),card:fuCard,detail:fuDetail,top:`<p class="note tmp">※ 家具の名前や手に入れ方には、正式版でしらべ中のものがあります。</p>`});};

  /* 服とコーデ */
  const WD=window.DEX_WEAR||{wear:[],vign:[]}, WE=WD.wear, VG=WD.vign; const WEi={};WE.forEach(x=>WEi[x.id]=x);
  const WQ={'普通':'r-w','上質':'r-b','こだわり':'r-p','ステラ':'r-g','ミラクル':'r-r'}, WQO={'普通':1,'上質':2,'こだわり':3,'ステラ':4,'ミラクル':5};
  const WTAB=['ジャンプスーツ','トップス','ボトムス','靴下','靴','ヘッドアクセ','フェイスアクセ','イヤーアクセ','ハンドアクセ','手持ちアクセ','バックアクセ','髪型','目','眉の形','肌の色','道具'];
  const WSC=['グレンマート','テレビショッピング','星海の呼び舟','スターマーケット','キュリオモール','ご近所さん','ごほうび','イベント','はじめから'];
  const WSTY=['青春','ロマンチック','スポーツ','クール','ファンシー','クラシック','職業','芸術'];
  const qBadge=q=>`<span class="rar ${WQ[q]}">${esc(q)}</span>`;
  function weCard(x,i){const g=R.w.has(x.id);
    return `<li class="card n2 rv${g?' got':''}" style="--i:${i%12}"><button type="button" class="hit" data-open="${x.id}" aria-label="${esc(x.name)}の詳細を見る"></button>
      ${thumbOr(x.img,x.name,'we '+WQ[x.q])}<div class="body"><div class="meta"><span class="no">${esc(x.tab)}</span>${qBadge(x.q)}</div><h2 class="name">${esc(x.name)}</h2>
      <p class="tags">${x.sc.map(s=>`<span>${esc(s)}</span>`).join('')}${x.set?`<span>${esc(x.set)}</span>`:''}${x.nb?'<span>ご近所さんも着られる</span>':''}</p></div>
      <div class="recs">${rec('w',x.id,g,'持ってる')}</div></li>`;}
  const joinOr=v=>v&&v.length?v.map(esc).join('・'):'なし';
  function weDetail(x){const g=R.w.has(x.id),same=x.set?WE.filter(y=>y.set===x.set&&y.id!==x.id):[];
    return `<div class="d-hero we ${WQ[x.q]}"><img src="${x.img}" alt="" width="112" height="112"></div><p class="d-no">服とコーデ ・ ${esc(x.tab)}${x.kind?' ・ '+esc(x.kind):''}</p><h2 class="d-name">${esc(x.name)}</h2><div class="d-badges">${qBadge(x.q)}</div><div class="d-recs">${rec('w',x.id,g,'持ってる','lg')}</div>
      <dl class="d-grid"><div><dt>スタイル</dt><dd>${joinOr(x.sty)}</dd></div><div><dt>色</dt><dd>${joinOr(x.col)}</dd></div><div><dt>素材</dt><dd>${joinOr(x.mat)}</dd></div><div class="w"><dt>着られる人</dt><dd>${x.nb?'自分と、ご近所さん':'自分だけ'}</dd></div>${x.set?`<div class="w"><dt>コーデセット</dt><dd>${esc(x.set)}（${same.length+1}こ）</dd></div>`:''}</dl>
      <h3 class="d-h">手に入れ方</h3>${x.how.length?`<ul class="dots">${x.how.map(s=>`<li>${esc(s)}</li>`).join('')}</ul>`:'<p class="note">しらべ中</p>'}${x.card?'<p class="note">「スタイルカード」として手に入ります。</p>':''}${x.nbc?`<p class="note">ご近所さん用のサイズは、ご近所クローゼットで ${x.nbc}ご近所コーデコインで買えます。</p>`:''}
      ${same.length?`<h3 class="d-h">同じコーデセットの服（${same.length}こ）</h3><div class="pref">${same.map(y=>goI('w',y.id,y.name,R.w.has(y.id)?'gift':'',y.img)).join('')}</div>`:''}`;}
  const wearPage=el=>{el.innerHTML=head('Outfits','服とコーデ',`${WE.length}こ の服やアクセの、品質と手に入れ方が見られます。`);
    return listView(el,{items:WE,cats:[['all','すべて'],...WTAB.filter(t=>WE.some(x=>x.tab===t)).map(t=>[t,t])],catOf:x=>x.tab,text:x=>x.name+(x.set||'')+(x.kind||'')+(x.col||[]).join('')+(x.sty||[]).join('')+(x.mat||[]).join('')+x.how.join(''),ph:'名前・セット・色で検索',
      sorts:[['no','クローゼットの順'],['q','品質の高い順'],['name','名前の順']],sorter:{no:(a,b)=>a.id.localeCompare(b.id),q:(a,b)=>WQO[b.q]-WQO[a.q]||a.id.localeCompare(b.id),name:(a,b)=>a.name.localeCompare(b.name,'ja')},
      chips:[['記録',[['un','','持ってない']]],['品質',Object.keys(WQ).map(q=>['q',q,q])],['手に入れ方',WSC.map(s=>['sc',s,s])],['スタイル',WSTY.map(s=>['sty',s,s])],['着られる人',[['nb','','ご近所さんも着られる']]],['コーデセット',[['set','','コーデセットの服']]]],
      pass:(x,f)=>(!f.un||!R.w.has(x.id))&&(!f.q||x.q===f.q)&&(!f.sc||x.sc.includes(f.sc))&&(!f.sty||(x.sty||[]).includes(f.sty))&&(!f.nb||x.nb)&&(!f.set||x.set),card:weCard,detail:weDetail});};

  /* ヴィネット */
  const FUn={};FU.forEach(f=>{if(!FUn[f.name])FUn[f.name]=f;});
  const stars=n=>`<span class="vstar" role="img" aria-label="星${n}">${rank(n)}</span>`;
  const vgKind=n=>/食べ物|料理|スイーツ|飲み物|焼き物|ケーキ/.test(n)?'dish':/株$|^木$|低木|植物|花木|木に成る実|農作物|王様作物|^花$|ヨシ原/.test(n)?'plant':'furn';
  const vgNeed=([n,q,im])=>{const f=FUn[n];return `<li>${f||im?thumbOr(f?.img||im,n,'fu'):`<div class="thumb vgx"><i class="sgi ic-${vgKind(n)}" aria-hidden="true"></i></div>`}${f?go('f',f.id,n,'plain'):`<span class="vn">${esc(n)}</span>`}<b>×${q}</b></li>`;};
  const vgCre=n=>CRE.find(c=>c.name.ja===n);
  function vgCard(x,i){const g=R.v.has(x.id);
    return `<li class="card n2 rv${g?' got':''}" style="--i:${i%12}"><button type="button" class="hit" data-open="${x.id}" aria-label="${esc(x.name)}の詳細を見る"></button>
      <div class="thumb vg"><img src="${x.img}" alt="" loading="lazy" width="96" height="48"></div><div class="body"><div class="meta">${stars(x.stars)}<span class="hp vrw">${TRI}×${x.reward}</span></div><h2 class="name">${esc(x.name)}</h2>
      <p class="tags"><span>${x.size}マスまで</span>${x.cre?`<span>${esc(x.cre)}が来る</span>`:''}${x.nb?`<span>${esc(x.nb)}と仲よし</span>`:''}</p></div><div class="recs">${rec('v',x.id,g,'できた')}</div></li>`;}
  function vgDetail(x){const g=R.v.has(x.id),c=x.cre&&vgCre(x.cre);
    return `<div class="d-hero vg"><img src="${x.img}" alt="" width="224" height="112"></div><p class="d-no">ヴィネット ・ ${stars(x.stars)}</p><h2 class="d-name">${esc(x.name)}</h2><div class="d-recs">${rec('v',x.id,g,'できた','lg')}</div>
      <dl class="d-grid"><div><dt>広さ ${tmpTag}</dt><dd>${x.size}マスまで</dd></div><div><dt>ごほうび</dt><dd class="vrw">${TRI}トレイル ×${x.reward}</dd></div>${x.nb?`<div class="w"><dt>出てくる条件</dt><dd>${(()=>{const n=NB.find(y=>y.name===x.nb);return n?goI('n',n.id,x.nb,'',IMG.nb[n.id]?.icon):esc(x.nb);})()} との親密度がLv.3になると、出てきます</dd></div>`:''}${x.cre?`<div class="w"><dt>できると星にやってくる生き物</dt><dd>${c?goI('c',c.id,x.cre,'',c.img):esc(x.cre)}</dd></div>`:''}</dl>
      <h3 class="d-h">置くもの</h3><ul class="mats">${x.need.map(vgNeed).join('')}</ul><p class="note">「テーブル」「イス・チェア」「木」のように、種類の名前で書いてあるものは、その種類ならどれを置いてもだいじょうぶです。</p>
      <h3 class="d-h">置き方の決まり</h3><ul class="dots">${x.cond.map(s=>`<li>${esc(s)}</li>`).join('')}</ul><p class="note tmp">※ 広さ（何マスまでか）は、まだゲームでたしかめられていません。</p>`;}
  const vignettesPage=el=>{el.innerHTML=head('Vignettes','ヴィネット',`${VG.length}こ のヴィネットの、置くものと置き方の決まりが見られます。`);
    return listView(el,{items:VG,cats:[['all','すべて'],['1',stars(1)],['2',stars(2)],['3',stars(3)]],catOf:x=>String(x.stars),text:x=>x.name+x.need.map(n=>n[0]).join('')+(x.cre||'')+(x.nb||''),ph:'名前・置くもので検索',
      sorts:[['no','番号順'],['star','星の多い順']],sorter:{no:(a,b)=>a.id.localeCompare(b.id),star:(a,b)=>b.stars-a.stars||a.id.localeCompare(b.id)},
      chips:[['記録',[['un','','まだできていない']]],['生き物',[['cre','','生き物がやってくる']]],['ご近所さん',[['nb','','ご近所さんと仲よくなると出てくる']]]],pass:(x,f)=>(!f.un||!R.v.has(x.id))&&(!f.cre||x.cre)&&(!f.nb||x.nb),card:vgCard,detail:vgDetail});};

  /* 素材 */
  const MK=[['all','すべて'],['木材','木材'],['鉱石','鉱石'],['浜で拾うもの','浜で拾うもの'],['花','花'],['作物','作物'],['生き物','生き物'],['草','草'],['そのほか','そのほか']];
  const mIslets=m=>IS.filter(i=>i.sp.some(s=>s.m===m.id||(m.plant&&s.p===m.plant&&(!m.color||s.c===m.color))));
  function maCard(x,i){const u=USE[x.id]||[];
    return `<li class="card rv" style="--i:${i%12}"><button type="button" class="hit" data-open="${x.id}" aria-label="${esc(x.name)}の詳細を見る"></button>${thumbOr(matImg(x),x.name)}
      <div class="body"><div class="meta"><span class="no">${esc(x.kind)}</span></div><h2 class="name">${esc(x.name)}</h2><p class="tags"><span>${u.length?`家具 ${u.length}こ に使う`:'家具には使わない'}</span>${mIslets(x).length?`<span>小島 ${mIslets(x).length}か所</span>`:''}</p></div></li>`;}
  function maDetail(x){const u=USE[x.id]||[],is=mIslets(x);
    return `<div class="d-hero">${matImg(x)?`<img src="${matImg(x)}" alt="" width="128" height="128">`:noImg()}</div><p class="d-no">素材 ・ ${esc(x.kind)}</p><h2 class="d-name">${esc(x.name)}</h2>${x.how?`<dl class="d-grid"><div class="w"><dt>入手方法</dt><dd>${esc(x.how)}</dd></div></dl>`:''}
      ${x.plant?`<p class="pref">${go('p',x.plant,'植物図鑑で見る')}</p>`:x.cre?`<p class="pref">${go('c',x.cre,'生物図鑑で見る')}</p>`:''}
      <h3 class="d-h">この素材を使う家具（${u.length}こ）</h3>${u.length?`<ul class="mats">${u.map(([f,q])=>`<li>${thumbOr(FUi[f].img,FUi[f].name)}${go('f',f,FUi[f].name,'plain')}<b>×${q??'?'}</b></li>`).join('')}</ul>`:'<p class="note">しらべ中</p>'}
      ${is.length?`<h3 class="d-h">たくさんとれる小島（星の海の旅）</h3><div class="pref">${is.map(i=>go('i',i.id,i.name)).join('')}</div>`:''}${TMP}`;}
  const materialsPage=el=>{el.innerHTML=head('Others','その他','家具を作るのに使う素材など、ほかの図鑑に入らないものです。使い道も見られます。');
    return listView(el,{items:MA,cats:MK,catOf:x=>x.kind,text:x=>x.name+(x.oldName||'')+x.kind,ph:'素材の名前で検索',sorts:[['use','使う家具が多い順'],['name','名前の順']],sorter:{use:(a,b)=>(USE[b.id]||[]).length-(USE[a.id]||[]).length,name:(a,b)=>a.name.localeCompare(b.name,'ja')},pass:()=>true,card:maCard,detail:maDetail,top:`<p class="note"><a href="#/calc">材料計算</a>を使うと、作りたい家具に必要な素材の数をまとめて計算できます。</p>`});};

  /* 小島 */
  const IK=['鉱石','植物','作物','海の魚','川や湖の魚','水辺の生き物','沿岸生物','虫','陸の生き物','パズル','住民に会える'];
  const DRIFT=`<img class="dsi" src="${AS}img/item/drift-star.webp" alt="旅する漂流星" width="20" height="20">`;
  const isleIc=x=>`<i class="sgi" aria-hidden="true" style="-webkit-mask-image:url(${AS}img/ui/isle-${x.ic}.webp);mask-image:url(${AS}img/ui/isle-${x.ic}.webp)"></i>`;
  function isCard(x,i){
    return `<li class="card rv" style="--i:${i%12}"><button type="button" class="hit" data-open="${x.id}" aria-label="${esc(x.name)}の詳細を見る"></button>${x.photo?`<div class="thumb isle isph"><img src="${x.photo}" alt="" loading="lazy" width="540" height="96">${x.ic?isleIc(x):''}</div>`:x.ic?`<div class="thumb isle">${isleIc(x)}</div>`:thumbOr(null,'')}
      <div class="body"><div class="meta"><span class="no">${x.gal} ${x.sea}</span><span class="hp">${esc(x.kind)}</span></div><h2 class="name">${esc(x.name)}${x.named?'':' '+tmpTag}</h2>
      <p class="tags"><span>${x.time}</span>${x.weather==='雪'?'<span>雪</span>':''}${x.sp.slice(0,2).map(s=>`<span>${spIc(s,18)}${esc(spName(s))}</span>`).join('')}${x.cre.length?`<span>生き物 ${x.cre.length}種</span>`:''}${x.drift?`<span>${DRIFT}×${x.drift}</span>`:''}${x.nb.map(n=>`<span>${esc(NBi[n].name)}</span>`).join('')}</p></div></li>`;}
  function isDetail(x){
    return `<div class="d-hero${x.photo?' isle-ph':''}">${x.photo?`<img class="isle-photo" src="${x.photo}" alt="${esc(x.name)}のようす" width="540" height="96">${x.ic?`<span class="isle-badge">${isleIc(x)}</span>`:''}`:x.ic?`<div class="isle-hero">${isleIc(x)}</div>`:noImg()}</div><p class="d-no">小島 ・ ${x.gal} ${x.sea}</p><h2 class="d-name">${esc(x.name)}${x.named?'':' '+tmpTag}</h2>
      <dl class="d-grid"><div><dt>どんな小島</dt><dd>${esc(x.kind)}</dd></div><div><dt>場所</dt><dd>${x.gal}（${x.sea}）</dd></div><div><dt>時間帯</dt><dd>${tIc(x.time)}</dd></div><div><dt>天気</dt><dd>${x.weather==='雪'?wIc('雪'):wxImg('晴れ')+'晴れ'}</dd></div>${x.drift?`<div class="w"><dt>旅する漂流星</dt><dd>${DRIFT}この小島で ${x.drift}こ もらえる</dd></div>`:''}</dl>
      ${x.pz?`<h3 class="d-h">さ迷い案内板（なぞとき）</h3>${x.pzImg?`<figure class="pz-fig"><img src="${x.pzImg}" alt="${esc(x.name)}のなぞときの盤面" loading="lazy" width="960" height="524">${x.pzCap?`<figcaption>${esc(x.pzCap)}</figcaption>`:''}</figure>`:''}<p class="note">${esc(x.pz)}</p>`:''}
      <h3 class="d-h">たくさんとれるもの</h3>${x.sp.length?`<div class="pref">${x.sp.map(spTag).join('')}</div>`:'<p class="note">しらべ中</p>'}
      ${x.visits?`<p class="note">この小島は、星の海の旅で、ちがう星に${x.visits}回行ったあとに、行けるようになります。</p>`:''}
      ${x.help&&x.help.length?`<h3 class="d-h">いっしょに行くと役に立つ住民</h3><div class="pref">${x.help.filter(h=>NBi[h[0]]).map(([n,r])=>goI('n',n,NBi[n].name+(r>1?'（とても得意）':'（得意）'),r>1?'gift':'like',IMG.nb[n]?.icon)).join('')}</div><p class="note">この小島でやることが得意な住民です。いっしょに連れて行くと、旅が楽になります。</p>`:''}
      ${x.nb.length?`<h3 class="d-h">会える住民</h3><div class="pref">${x.nb.map(n=>goI('n',n,NBi[n].name,'gift',IMG.nb[n]?.icon)).join('')}</div>${x.kind==='住民に会える'?'<p class="note">出会いの島は、地図の決まった場所にはありません。星の海の旅で小島に行ったときに、たまに出てきます。</p>':''}`:''}
      <h3 class="d-h">出てくる生き物（${x.cre.length}種）</h3>${x.cre.length?`<div class="pref">${x.cre.map(c=>goI('c',c,CREi[c].name.ja,R.c.has(c)?'gift':'',CREi[c].img)).join('')}</div><p class="note">色がついているのは、もう入手した生き物です。季節や時間で出てこないものもあります。</p>`:'<p class="note">この小島では、生き物はとれません。</p>'}${TMP}`;}
  const isletsPage=el=>{el.innerHTML=head('Islets','スターランド一覧',`星の海の旅で行ける ${IS.length}か所 のスターランドです。とれるものや、出てくる生き物が見られます。`);
    return listView(el,{items:IS,cats:[['all','すべて'],['H83','ヘシャH83区'],['H84','ヘシャH84区'],['T31','タファT31区']],catOf:x=>x.sea,
      text:x=>x.name+(x.oldName||'')+x.kind+x.sp.map(spName).join('')+x.cre.map(c=>CREi[c].name.ja).join('')+x.nb.map(n=>NBi[n].name).join(''),ph:'小島・とれるもの・生き物で検索',
      chips:[['どんな小島',IK.map(k=>['k',k,k])],['時間帯',[['t','昼',tIc('昼')],['t','夜',tIc('夜')]]],['天気',[['w','雪',wIc('雪')]]]],
      pass:(x,f)=>(!f.k||x.kind===f.k)&&(!f.t||x.time===f.t)&&(!f.w||x.weather===f.w),card:isCard,detail:isDetail,top:`<details class="panel isle-map"><summary>ヘシャH83区の地図を見る</summary><img src="${AS}img/isle/map-h83.webp" alt="ヘシャH83区の島の場所の地図" width="1200" height="1100" loading="lazy"><p class="note">黄色の丸が、それぞれの小島の場所です。</p></details><details class="panel isle-map"><summary>雪見シーズン・ヘシャH84区の地図を見る</summary><img src="${AS}img/season/s-h84-map.webp" alt="ヘシャH84区の島の場所の地図" width="1200" height="943" loading="lazy"><p class="note">黄色の丸は、はじめから行ける島です。紫の点線は、ちがう星に8回行ったあとに行ける島で、場所は目安です。</p></details><details class="panel isle-map"><summary>タファT31区の地図を見る</summary><img src="${AS}img/isle/map-t31.webp" alt="タファT31区の島の場所の地図" width="1200" height="1150" loading="lazy"><p class="note">黄色の丸は、はじめから行ける島です。紫の点線は、ちがう星に8回行ったあとに行ける島です。</p></details>${IS.some(x=>!x.named)?'<p class="note tmp">※ 「仮」とついている小島の名前は、正式な名前がわかるまでの仮の名前です。</p>':''}`});};

  /* 材料計算 */
  const CALC={list:ls.get('calc',{}),have:ls.get('have',{})};
  function calcSave(){ls.set('calc',CALC.list);ls.set('have',CALC.have);}
  function calcPage(el){
    el.innerHTML=head('Calculator','材料計算','作りたい家具と数をえらぶと、必要な素材の数をまとめて出します。')+`<main class="wrap calc">
      <section class="panel"><h2 class="sec">作りたい家具</h2><label class="search"><span class="sr">家具をさがす</span><input class="q" id="calcQ" type="search" placeholder="作れる家具の名前で検索" autocomplete="off"></label><ul class="calc-hits"></ul><ul class="calc-list"></ul></section>
      <section class="panel"><h2 class="sec">必要な素材</h2><p class="note">「持っている数」を入れると、足りない数がわかります。入れた数は、このスマホ・パソコンに保存されます。</p><div class="calc-sum"></div></section>
      <p class="note tmp">※ 材料の数は仮の情報です。1回で何こできるかがわかったら、計算に入れます。</p></main>`;
    const H=el.querySelector('.calc-hits'),Ls=el.querySelector('.calc-list'),S=el.querySelector('.calc-sum'),CAN=FU.filter(x=>x.rec);
    function draw(){const ids=Object.keys(CALC.list).filter(id=>FUi[id]);
      Ls.innerHTML=ids.length?ids.map(id=>`<li>${thumbOr(FUi[id].img,FUi[id].name)}${go('f',id,FUi[id].name,'plain')}<span class="stepper"><button type="button" class="btn" data-q="${id}:-1" aria-label="へらす">−</button><b>${CALC.list[id]}</b><button type="button" class="btn" data-q="${id}:1" aria-label="ふやす">＋</button></span></li>`).join('')+'<li class="calc-clear"><button type="button" class="btn" data-qclear>ぜんぶ外す</button></li>':'<li class="empty">まだ何も入っていません。上で家具をさがすか、家具の詳しい画面の「材料計算のリストに入れる」をおしてください。</li>';
      const need={};let unk=false;ids.forEach(id=>FUi[id].rec.forEach(([m,q])=>{if(q==null)unk=true;need[m]=(need[m]||0)+(q||0)*CALC.list[id];}));
      const ms=Object.keys(need).sort((a,b)=>need[b]-need[a]);
      S.innerHTML=ms.length?`<table class="ctab"><thead><tr><th>素材</th><th>必要</th><th>持っている</th><th>足りない</th></tr></thead><tbody>${ms.map(m=>{const h=+CALC.have[m]||0,lack=Math.max(0,need[m]-h);return `<tr class="${lack?'':'ok'}"><td>${go('m',m,MAi[m].name,'plain')}</td><td>${need[m]}</td><td><input type="number" inputmode="numeric" min="0" value="${CALC.have[m]??''}" data-have="${m}" aria-label="${esc(MAi[m].name)}を持っている数"></td><td><b>${lack||'OK'}</b></td></tr>`;}).join('')}</tbody></table>${unk?'<p class="note">数がわからない材料があります（? のもの）。</p>':''}`:'<p class="note">家具をえらぶと、ここに出ます。</p>';}
    el.querySelector('#calcQ').oninput=e=>{const q=e.target.value.trim();H.innerHTML=q?CAN.filter(x=>x.name.includes(q)||(x.ser||'').includes(q)).slice(0,8).map(x=>`<li><button type="button" class="btn" data-add="${x.id}">＋ ${esc(x.name)}</button></li>`).join('')||'<li class="empty">見つかりません</li>':'';};
    el.addEventListener('click',e=>{const a=e.target.closest('[data-add]'),q=e.target.closest('[data-q]');
      if(a){CALC.list[a.dataset.add]=(CALC.list[a.dataset.add]||0)+1;calcSave();el.querySelector('#calcQ').value='';H.innerHTML='';draw();toast('リストに入れました');}
      else if(q){const [id,d]=q.dataset.q.split(':');CALC.list[id]=(CALC.list[id]||0)+(+d);if(CALC.list[id]<=0)delete CALC.list[id];calcSave();draw();}
      else if(e.target.closest('[data-qclear]')){CALC.list={};calcSave();draw();}});
    el.addEventListener('change',e=>{const i=e.target.closest('[data-have]');if(!i)return;const v=Math.max(0,parseInt(i.value,10)||0);if(v)CALC.have[i.dataset.have]=v;else delete CALC.have[i.dataset.have];calcSave();draw();});
    draw();return draw;}


  /* ================= guide ================= */
  const GUIDE=window.DEX_GUIDE;
  let guideSearch={},guideSearchRequest=null;
  const GIC={'daily-routine':'app-order','visit-friends':'app-friend','farming':'app-farm','flower-breeding':'app-farm','creature-collection':'app-folio','starsea-travel':'app-compass','starsea-wishes':'app-wish','discord-quest':'app-coord','season-of-snowfall':'app-event','snowview-story':'daily-memo','snowview-story-2':'daily-memo','snowview-story-3':'daily-memo','new-year-fireworks':'app-event','star-gift-festival':'app-event','creative-fest':'app-gram','collaborations':'app-event','furniture-and-building':'app-vignette','star-friends-market':'app-farm','lucky-dishes':'daily-cook'};
  const guidePage=el=>{
    el.innerHTML=head('Guide','攻略ガイド','星での暮らしや、図鑑を集めるときのヒントをまとめました。');
    const draw=listView(el,{
      items:GUIDE.articles, cats:[['all','すべて'],...Object.entries(GUIDE.categories)],
      catOf:a=>a.cat, text:a=>[a.title,GUIDE.categories[a.cat],a.summary,...a.headings,guideSearch[a.slug]].join(' '),
      ph:'記事名・キーワードで検索', cls:'guide-list', pass:()=>true,
      card:a=>`<li><a class="panel guide-tile${GIC[a.slug]?' gic':''}" href="${U('guide/'+a.slug)}">${GIC[a.slug]?appIc(GIC[a.slug],48):''}
        <span class="note">${esc(GUIDE.categories[a.cat])}</span>
        <h2>${esc(a.title)}</h2>${a.summary?`<p>${esc(a.summary)}</p>`:''}
      </a></li>`
    });
    if(!guideSearchRequest){
      guideSearchRequest=fetch(AS+'js/guide-search.json'+scriptURL.search)
        .then(r=>{if(!r.ok)throw Error(r.status);return r.json();})
        .then(index=>{guideSearch=index;})
        .catch(()=>{guideSearchRequest=null;});
    }
    guideSearchRequest.then(()=>{if(el.isConnected&&el.querySelector('input.q').value)draw();});
    return draw;
  };
  // 記事の本文と見出しは、ページ生成時に入れておく。
  const guideArticle=$('#page > .pg-guide-article');
  const guideArticleKey=guideArticle?curKey():null;
  const guideArticleTitle=guideArticle?document.title:null;
  const guideArticlePage=el=>{
    el.innerHTML=guideArticle.innerHTML;
    const list=el.querySelector('[data-guide-breeds]');
    if(list)list.innerHTML=PL.filter(x=>x.breed?.length||x.breedPending?.length).map(x=>`<details class="panel guide-flower"><summary>${esc(x.name)}</summary>
      <p>${go('p',x.id,'植物図鑑で見る')}</p>${x.breed.length?breedRows(x):''}${breedPending(x)}</details>`).join('');
    for(const block of el.querySelectorAll('[data-guide-event]')){
      const event=EVENTS.find(e=>e.id===block.dataset.guideEvent);
      if(block.dataset.guidePart==='schedule'&&event?.schedule){
        block.innerHTML=`<div class="picks ev-schedule"><ul class="guide-picks-list">${event.schedule.map(evPeriod).join('')}</ul></div>`;
      }else if(block.dataset.guidePart==='collections'&&event?.collections){
        block.innerHTML=event.collections.map(evCollection).join('');
      }
    }
  };
  /* ================= router ================= */
  const ROUTES={'home':homePage,'guide':guidePage,'zukan/creatures':creaturesPage,'zukan/plants':plantsPage,'zukan/dishes':dishesPage,'list/neighbors':neighborsPage,'list/motions':motionsPage,'list/trail':trailPage,'list/islets':isletsPage,'zukan/furniture':furniturePage,'zukan/clothes':wearPage,'list/vignettes':vignettesPage,'zukan/materials':materialsPage,'calc':calcPage,'info/codes':codesPage,'info/events':eventsPage,'info/gacha':gachaPage,'info/faq':faqPage,'record':recordPage,'about/privacy':privacyPage,'about/terms':termsPage,'about/contact':contactPage};
  const SEG={zukan:[['creatures','生物'],['plants','植物'],['dishes','料理'],['furniture','家具'],['clothes','服'],['materials','その他']],list:[['neighbors','ご近所さん'],['islets','スターランド'],['vignettes','ヴィネット'],['motions','モーション'],['trail','ルミートレイル']],info:[['events','イベント'],['gacha','星海の呼び舟'],['codes','交換コード'],['faq','Q&A']],about:[['privacy','プライバシー'],['terms','利用規約'],['contact','お問い合わせ']]};
  let redraw=null,INIT_F=null,shownKey=null;
  function route(animate=true){let k=curKey();if(k==='now'){k='zukan/creatures';history.replaceState(null,'',U(k));}
    if(SEG[k]){k=k+'/'+SEG[k][0][0];history.replaceState(null,'',U(k));}
    const render=k===guideArticleKey?guideArticlePage:ROUTES[k]||homePage;if(render===homePage)k='home';shownKey=k;
    const top=k.split('/')[0];closeDetail(true);const el=$('#page');el.innerHTML='';
    const wrap=document.createElement('div');wrap.className='pg pg-'+top+(render===guideArticlePage?' pg-article':'');
    let lim=false;try{lim=sessionStorage.getItem('petitpla-lim')==='1';sessionStorage.removeItem('petitpla-lim');}catch(_){}
    INIT_F=lim&&k==='zukan/creatures'?{lim:true}:null;
    redraw=render(wrap,animate)||null;el.appendChild(wrap);INIT_F=null;
    if(SEG[top])wrap.querySelector('.ph')?.insertAdjacentHTML('afterend',seg(SEG[top],k.split('/')[1],top));
    {const sg=wrap.querySelector('.seg'),on=sg?.querySelector('a.on');if(sg&&on&&sg.scrollWidth>sg.clientWidth)requestAnimationFrame(()=>{const r=on.getBoundingClientRect(),q=sg.getBoundingClientRect();sg.scrollLeft+=r.left-q.left-(q.width-r.width)/2;});}
    document.querySelectorAll('[data-nav]').forEach(a=>{const on=a.dataset.nav===top;a.classList.toggle('on',on);on?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current');});
    document.body.dataset.page=top;
    document.title=k===guideArticleKey?guideArticleTitle:k==='home'?'ぷちぷら図鑑 | プチプラネット非公式図鑑':(wrap.querySelector('.ph-ja')?.textContent||'')+'（プチプラネット）| ぷちぷら図鑑';
    window.PPAnalytics&&PPAnalytics.page(document.title);scrollTo(0,0);
    if(k===guideArticleKey&&location.hash)document.getElementById(location.hash.slice(1))?.scrollIntoView();
    document.dispatchEvent(new CustomEvent('zukan:route'));}
  /* ページの切りかえ：本当のURL（例：/petitplalist/info/codes/）を使う。サイトの中のリンクは読み込み直さずに切りかえる */
  document.querySelectorAll('link[rel="icon"],link[rel="apple-touch-icon"]').forEach(link=>{link.href=link.href;});
  if(location.hash.startsWith('#/'))history.replaceState(null,'',U(location.hash.slice(2)));
  addEventListener('popstate',()=>{if(curKey()!==guideArticleKey||shownKey!==guideArticleKey)route();});
  const fixLinks=r=>r.querySelectorAll&&r.querySelectorAll('a[href^="#/"]').forEach(a=>a.setAttribute('href',U(a.getAttribute('href').slice(2))));
  fixLinks(document);document.querySelectorAll('a[href]').forEach(a=>{const h=a.getAttribute('href');if(h&&!h.startsWith('#')&&!/^[a-z]+:/i.test(h)&&!h.startsWith('/'))a.setAttribute('href',a.pathname+a.search);});
  new MutationObserver(ms=>ms.forEach(m=>m.addedNodes.forEach(n=>{if(n.nodeType===1){if(n.matches('a[href^="#/"]'))fixLinks(n.parentNode);else fixLinks(n);}}))).observe(document.body,{childList:true,subtree:true});
  document.addEventListener('click',e=>{if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    const a=e.target.closest('a[href]');if(!a||a.target||a.hasAttribute('download'))return;const h=a.getAttribute('href');if(h.startsWith('#')&&!h.startsWith('#/'))return;
    const u=new URL(a.href,location.href);if(u.origin!==location.origin||!u.pathname.startsWith(ROOT)||/\.[a-z0-9]+$/i.test(u.pathname))return;
    if(u.pathname.startsWith(U('guide'))&&u.pathname!==U('guide'))return;
    e.preventDefault();if(u.pathname!==location.pathname)history.pushState(null,'',u.pathname);route();});

  /* ================= record clicks ================= */
  function fx(b){if(reduce||!b)return;b.classList.remove('fx');void b.offsetWidth;b.classList.add('fx');}
  document.addEventListener('click',e=>{const b=e.target.closest('[data-rec]');if(!b)return;e.preventDefault();
    const [k,raw]=b.dataset.rec.split(':');const id=(k==='code'||k==='f'||k==='w'||k==='v'||k==='pv')?raw:+raw;const was=b.classList.contains('on');toggle(k,id);
    const focus=document.activeElement===b,scope=b.closest('#detailBody')||$('#page'),selector=`[data-rec="${CSS.escape(b.dataset.rec)}"]`;
    const y=scrollY; if(redraw)redraw(false); else if(shownKey!==guideArticleKey)route(false); scrollTo(0,y);
    if(openFn) $('#detailBody').innerHTML=openFn();
    if(focus)scope.querySelector(selector)?.focus({preventScroll:true});
    if(!was){document.querySelectorAll(selector).forEach(fx);document.dispatchEvent(new CustomEvent('zukan:got'));}
    toast(was?'記録を外しました':({c:'入手を記録しました',cmax:'サイズ3を記録しました（入手も記録）',rainbow:'レインボーを記録しました（入手も記録）',n:'入居を記録しました',code:'受け取ったことにしました',pv:'入手を記録しました（植物の入手も記録）'}[k]||'記録しました'));});

  /* ================= detail ================= */
  const sheet=$('#detail'),scrim=$('#scrim');let openFn=null,lastFocus=null;
  function openDetail(fn,label){openFn=fn;lastFocus=document.activeElement;const B=$('#detailBody');B.onclick=null;delete B.dataset.filter;sheet.setAttribute('aria-label',label||'詳細');B.innerHTML=fn();sheet.hidden=false;requestAnimationFrame(()=>{sheet.classList.add('open');scrim.classList.add('open');});sheet.scrollTop=0;document.body.classList.add('lock');requestAnimationFrame(()=>requestAnimationFrame(()=>$('#detailClose').focus({preventScroll:true})));}
  function closeDetail(silent){if(!openFn)return;openFn=null;delete $('#detailBody').dataset.filter;sheet.classList.remove('open');scrim.classList.remove('open');document.body.classList.remove('lock');if(!silent&&lastFocus&&lastFocus.focus)lastFocus.focus();}
  scrim.onclick=()=>closeDetail();$('#detailClose').onclick=()=>closeDetail();addEventListener('keydown',e=>{if(e.key==='Escape')closeDetail();});
  let y0=null;sheet.addEventListener('touchstart',e=>{if(sheet.scrollTop<=0)y0=e.touches[0].clientY;},{passive:true});sheet.addEventListener('touchend',e=>{if(y0!=null&&e.changedTouches[0].clientY-y0>90)closeDetail();y0=null;});
  let tt;function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('show'),1800);}
  /* ホーム画面に追加のおすすめ */
  const A2UA=navigator.userAgent,A2IOS=/iPhone|iPad|iPod/.test(A2UA)||(/Macintosh/.test(A2UA)&&navigator.maxTouchPoints>1),A2AND=/Android/.test(A2UA);
  const a2Stand=()=>navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
  function a2Open(){if($('.a2'))return;const prev=document.activeElement;
    const SH='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5"/><path d="M8 10H6v11h12V10h-2"/></svg>',MO='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>';
    const st=A2IOS||!A2AND?[`画面の下にある <span class="a2-k">${SH}共有</span> をおします<small>見つからないときは、右下の「…」をおしてから「共有」をえらびます</small>`,'「<b>ホーム画面に追加</b>」をえらびます<small>見つからないときは、下へずらすか「もっと見る」をおします</small>','右上の「<b>追加</b>」をおします']
      :[`右上の <span class="a2-k">${MO}<span class="sr">メニュー</span></span> をおします`,'「<b>ホーム画面に追加</b>」をえらびます<small>「アプリをインストール」と出たときは、そちらでもだいじょうぶです</small>','「<b>追加</b>」または「<b>インストール</b>」をおします'];
    const w=document.createElement('div');w.className='a2-wrap';w.innerHTML=`<div class="a2-scrim"></div><section class="a2" role="dialog" aria-modal="true" aria-labelledby="a2t">
      <div class="a2-top"><img src="${AS}img/icon/icon-192.png" alt="" width="52" height="52"><h2 id="a2t">ホーム画面に追加して<br>使うのがおすすめです</h2></div>
      <p class="a2-why">アプリのように、ホーム画面からすぐに開けます。画面も広くつかえます。</p>
      <ol class="a2-steps">${st.map(x=>`<li><span>${x}</span></li>`).join('')}</ol>
      <p class="a2-warn">ホーム画面から開いたときと、ブラウザで開いたときでは、<b>記録が別々</b>になることがあります。追加したあとは、ホーム画面から開いて使ってください。</p>
      <div class="a2-btns"><button type="button" class="btn" data-a2="later">あとで</button><button type="button" class="btn solid" data-a2="ok">わかった</button></div></section>`;
    document.body.appendChild(w);document.body.classList.add('lock');
    const close=ok=>{if(ok)ls.set('a2hs',1);w.remove();removeEventListener('keydown',esc2);if(!openFn)document.body.classList.remove('lock');if(prev&&prev.focus)prev.focus({preventScroll:true});};
    const esc2=e=>{if(e.key==='Escape')close(false);};addEventListener('keydown',esc2);
    w.addEventListener('click',e=>{const b=e.target.closest('[data-a2]');if(b)close(b.dataset.a2==='ok');else if(e.target.classList.contains('a2-scrim'))close(false);});
    requestAnimationFrame(()=>{w.classList.add('open');w.querySelector('[data-a2="ok"]').focus({preventScroll:true});});}
  document.addEventListener('click',e=>{if(e.target.closest('[data-a2hs]'))a2Open();});
  if((A2IOS||A2AND)&&!a2Stand()&&!ls.get('a2hs',0))setTimeout(()=>{if(!openFn)a2Open();},1200);
  route();
})();

/* トップの惑星のまわりを回る生き物 */
(function(){const RM=matchMedia('(prefers-reduced-motion: reduce)').matches,RX=165,RY=40,TH=-12*Math.PI/180,c=Math.cos(TH),s=Math.sin(TH);let t0=performance.now();
function place(now){const xs=document.querySelectorAll('.sat');const n=xs.length;xs.forEach((e,i)=>{const a=(RM?0:(now-t0)/9000)*Math.PI*2+i*2*Math.PI/n;const x=RX*Math.cos(a),y=RY*Math.sin(a);const front=Math.sin(a)>0;
e.style.transform=`translate(${(x*c-y*s).toFixed(1)}px,${(x*s+y*c).toFixed(1)}px) scale(${front?1:.78})`;e.style.zIndex=front?4:1;e.style.opacity=front?1:.85;});if(!RM)requestAnimationFrame(place);}
if(RM){document.addEventListener('zukan:route',()=>place(0));place(0);}else requestAnimationFrame(place);})();
/* 画像の保存・文字のコピーを防ぐ（入力欄と交換コードは除く） */
(function(){const ok=t=>t&&t.closest&&t.closest('input,textarea,select,.code code');
  document.addEventListener('contextmenu',e=>{const t=e.target;if(!ok(t)&&!(t.tagName!=='IMG'&&t.closest?.('a[href]')))e.preventDefault();});
  document.addEventListener('dragstart',e=>{if(e.target.tagName==='IMG'||e.target.closest?.('a,img'))e.preventDefault();});
  ['copy','cut'].forEach(t=>document.addEventListener(t,e=>{const s=document.getSelection(),n=s&&s.anchorNode;const el=n&&(n.nodeType===1?n:n.parentElement);if(!ok(el)&&!ok(document.activeElement))e.preventDefault();}));
})();
