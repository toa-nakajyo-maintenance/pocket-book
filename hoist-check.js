// ホイスト点検 判定
(function(){
const $ = id => document.getElementById(id);
const num = id => parseFloat(($(id).value||'').replace(/[^\d.\-]/g,''));
const f = (v, n=1) => isFinite(v) ? (Math.round(v*10**n)/10**n).toFixed(n) : '－';

// 各項目：入力欄と判定
const ITEMS = [
  { id:'girder', title:'① ガーター　たわみ', rule:'たわみがスパンの 1/800 以下',
    inputs:[['span','スパン','mm'],['defl','たわみ量','mm']],
    judge(){ const L=num('hc-span'), d=num('hc-defl'); if(!(L>0)||!(d>=0)) return null;
      const lim=L/800; return {ok:d<=lim+1e-9, main:`許容 ${f(lim,2)} mm`, sub:`たわみ ${f(d,2)} mm ＝ スパンの 1/${d>0?Math.round(L/d):'∞'}`}; } },
  { id:'brake', title:'② ブレーキ　滑り', rule:'滑りが巻上げ速度（1分間に巻き上げる長さ）の 1% 以下',
    inputs:[['spd','巻上げ速度',null],['slip','滑り量','mm']],
    judge(){ let v=num('hc-spd'), s=num('hc-slip'); if(!(v>0)||!(s>=0)) return null;
      const vmin = $('hc-unit').value==='s' ? v*60 : v;       // m/min に換算
      const lim = vmin*1000*0.01;                               // 1分間の巻上げ長さ(mm)の1%
      return {ok:s<=lim+1e-9, main:`許容 ${f(lim,1)} mm`, sub:`巻上げ速度 ${f(vmin,2)} m/min → 1分間 ${f(vmin*1000,0)} mm の1%　滑り ${f(s/(vmin*1000)*100,2)} %`}; } },
  { id:'rope', title:'③ ワイヤーロープ　径の減少', rule:'直径の減少が公称径の 7% 以下',
    inputs:[['rnom','公称径','mm'],['rmeas','実測径','mm']],
    judge(){ const n=num('hc-rnom'), m=num('hc-rmeas'); if(!(n>0)||!(m>0)) return null;
      const r=(n-m)/n*100, lim=n*0.93; return {ok:r<=7+1e-9, main:`減少 ${f(r,1)} %`, sub:`使用限度 ${f(lim,2)} mm 以上（公称 ${n} mm × 93%）`}; } },
  { id:'celong', title:'④ ロードチェーン　伸び', rule:'製造されたときの長さの 5% を超えないこと',
    inputs:[['clinks','測定したリンク数','リンク'],['cpitch','基準値（5リンクのピッチ）','mm'],['clen','測定値（リンク数分の長さ）','mm']],
    judge(){ const n=num('hc-clinks'), p5=num('hc-cpitch'), m=num('hc-clen'); if(!(n>0)||!(p5>0)||!(m>0)) return null;
      const base=p5/5*n, r=(m-base)/base*100, lim=base*1.05;
      const how = n===5 ? `基準長さ ${f(base,1)} mm（5リンク）` : `基準長さ ${f(base,1)} mm（5リンク ${p5} ÷ 5 × ${n}リンク）`;
      return {ok:r<=5+1e-9, main:`伸び ${f(r,2)} %`, sub:`${how}　使用限度 ${f(lim,1)} mm 以下`}; } },
  { id:'cdia', title:'⑤ ロードチェーン　径の減少', rule:'リンク断面の直径の減少が製造時の 10% を超えないこと',
    inputs:[['dnom','基準値（線径）','mm'],['dmeas','測定値','mm']],
    judge(){ const n=num('hc-dnom'), m=num('hc-dmeas'); if(!(n>0)||!(m>0)) return null;
      const r=(n-m)/n*100; return {ok:r<=10+1e-9, main:`減少 ${f(r,1)} %`, sub:`使用限度 ${f(n*0.9,2)} mm 以上（基準 ${n} mm × 90%）`}; } },
  { id:'hook', title:'⑥ フックブロック　口の開き', rule:'口の開きが基準の 5% 以下',
    inputs:[['hnom','基準','mm'],['hmeas','測定値','mm']],
    judge(){ const n=num('hc-hnom'), m=num('hc-hmeas'); if(!(n>0)||!(m>0)) return null;
      const r=(m-n)/n*100; return {ok:r<=5+1e-9, main:`開き ${f(r,1)} %`, sub:`使用限度 ${f(n*1.05,2)} mm 以下（基準 ${n} mm × 105%）`}; } }
];

function render(){
  let ok=0, ng=0, todo=0;
  ITEMS.forEach(it=>{
    const r = it.judge(), el = $('hc-r-'+it.id), card = $('hc-c-'+it.id);
    if(!r){ todo++; card.style.borderLeftColor='#cbd5e1'; el.innerHTML='<span style="font-size:12px;color:var(--muted);">入力待ち</span>'; return; }
    r.ok ? ok++ : ng++;
    card.style.borderLeftColor = r.ok ? '#15803d' : '#dc2626';
    el.innerHTML = `<div style="display:flex;align-items:center;gap:10px;">
      <span style="flex:0 0 auto;font-size:20px;font-weight:800;color:#fff;background:${r.ok?'#15803d':'#dc2626'};border-radius:8px;padding:4px 14px;">${r.ok?'合格':'不合格'}</span>
      <div><div style="font-size:16px;font-weight:800;color:${r.ok?'#15803d':'#dc2626'};">${r.main}</div><div style="font-size:11px;color:var(--muted);">${r.sub}</div></div></div>`;
  });
  const s = $('hc-sum');
  s.style.background = ng ? '#dc2626' : (ok ? '#15803d' : 'var(--primary)');
  s.innerHTML = `<div style="font-size:13px;font-weight:700;">点検結果</div>
    <div style="font-size:26px;font-weight:800;">${ng ? '不合格あり' : ok ? (todo ? '入力した項目はすべて合格' : 'すべて合格') : '入力してください'}</div>
    <div style="font-size:12px;opacity:.95;">合格 ${ok}　不合格 ${ng}　未入力 ${todo}</div>`;
}

function init(){
  const pg = $('page-hoist'); if(!pg) return;
  const inp='width:100%;font-size:16px;padding:8px;border:1px solid var(--border);border-radius:6px;margin-top:4px;', lab='font-size:11px;color:var(--muted);';
  const field = (k, name, unit) => k==='spd'
    ? `<label style="${lab}">${name}<span style="display:flex;gap:4px;"><input id="hc-spd" type="number" inputmode="decimal" style="${inp}"><select id="hc-unit" style="${inp};width:auto;"><option value="m">m/min</option><option value="s">m/sec</option></select></span></label>`
    : `<label style="${lab}">${name}（${unit}）<input id="hc-${k}" type="number" inputmode="decimal" style="${inp}"></label>`;
  pg.innerHTML = `
   <div class="page-title">🏗 ホイスト点検</div>
   <div id="hc-sum" style="color:#fff;border-radius:10px;padding:12px;margin-bottom:12px;text-align:center;"></div>
   ${ITEMS.map(it=>`
   <div class="content-card" id="hc-c-${it.id}" style="border-left:6px solid #cbd5e1;">
     <div class="card-header">${it.title}</div>
     <div class="card-body">
       <div style="font-size:12px;margin-bottom:6px;"><b>判定基準：</b>${it.rule}</div>
       <div style="display:grid;grid-template-columns:repeat(${it.inputs.length===3?3:2},1fr);gap:8px;">${it.inputs.map(i=>field(...i)).join('')}</div>
       <div id="hc-r-${it.id}" style="margin-top:10px;"></div>
     </div>
   </div>`).join('')}
   <button type="button" id="hc-clear" class="btn" style="padding:8px 16px;border:1px solid var(--border);border-radius:8px;background:#fff;font-size:14px;cursor:pointer;">入力をクリア</button>
   <p style="font-size:11px;color:var(--muted);margin-top:8px;">判定基準は入力いただいた社内基準のとおり。ブレーキの滑りは「定格速度で1分間に巻き上げる長さの1%」として計算しています。基準値（製造時の寸法）はメーカーの取扱説明書で確認してください。</p>`;
  pg.querySelectorAll('input').forEach(e=>e.addEventListener('input', render));
  $('hc-unit').addEventListener('change', render);
  $('hc-clinks').value = 5;   // 通常は5リンクで測定
  $('hc-clear').onclick = ()=>{ pg.querySelectorAll('input').forEach(e=>e.value=''); $('hc-clinks').value = 5; render(); };
  render();
}
init();
})();
