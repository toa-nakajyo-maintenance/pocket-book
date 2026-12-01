// タップ下穴径計算（メートルねじ）
// ひっかかり率：JIS B 1004　／　めねじ内径の公差：JIS B 0209-1（ISO 965-1）の TD1
(function(){
// めねじ内径の公差 TD1 [μm]：ピッチごとに 5級, 6級, 7級
const TD1 = {0.35:[80,100,125],0.4:[90,112,140],0.45:[100,125,160],0.5:[112,140,180],0.6:[125,160,200],0.7:[140,180,224],0.75:[150,190,236],0.8:[160,200,250],
  1:[190,236,300],1.25:[212,265,335],1.5:[236,300,375],1.75:[265,335,425],2:[300,375,475],2.5:[355,450,560],3:[400,500,630],3.5:[450,560,710],4:[475,600,750]};
// 座金の厚さ（目安）[平座金, ばね座金2号]　呼び径 → mm
const WASHER = {3:[0.5,0.7],4:[0.8,1.0],5:[1.0,1.3],6:[1.6,1.5],8:[1.6,2.0],10:[2.0,2.5],12:[2.5,3.0],14:[2.5,3.5],16:[3.0,4.0],18:[3.0,4.5],20:[3.0,5.0],22:[3.0,5.5],24:[4.0,6.0],27:[4.0,6.8],30:[4.0,7.5]};
// ボルトの標準長さ（よく使う長さ）
const STD_LEN = [6,8,10,12,16,20,25,30,35,40,45,50,55,60,65,70,75,80,90,100,110,120,130,140,150,160,180,200];
const $ = id => document.getElementById(id);
const r3 = v => (Math.round(v*1000)/1000).toFixed(3);
const r1 = v => (Math.round(v*10)/10).toFixed(1);
let mode = 'list', hole = 'blind';

// 呼び径ごとのピッチ（並目＋細目）と標準下穴：既存の下穴表 TAP_MC / TAP_MF を利用
function sizeList(){
  const m = {};
  const add = (row, kind) => { const d = parseFloat(row[0].slice(1)); if (d < 3 || d > 30) return;
    (m[d] = m[d] || []).push({p:row[1], drill:row[2], kind}); };
  TAP_MC.forEach(r=>add(r,'並目')); TAP_MF.forEach(r=>add(r,'細目'));
  return Object.keys(m).map(Number).sort((a,b)=>a-b).map(d=>({d, ps:m[d]}));
}
const SIZES = sizeList();

function cur(){
  if (mode === 'list') {
    const s = SIZES.find(x=>x.d === +$('tc-size').value); const pp = s.ps[+$('tc-pitch').value];
    return {d:s.d, p:pp.p, std:pp.drill, label:`M${s.d}${pp.kind==='並目'?'':'×'+pp.p}`};
  }
  const d = parseFloat($('tc-d').value), p = parseFloat($('tc-p').value);
  return {d, p, std: isFinite(d)&&isFinite(p) ? Math.round((d-p)*10)/10 : NaN, label:`M${d}×${p}`};
}
function fillPitch(){
  const s = SIZES.find(x=>x.d === +$('tc-size').value);
  $('tc-pitch').innerHTML = s.ps.map((x,i)=>`<option value="${i}">${x.p} mm（${x.kind}）</option>`).join('');
}
function judge(dr, D1, mx){
  if (dr < D1 - 1e-9) return ['小さすぎ','#dc2626'];
  if (dr <= mx[0] + 1e-9) return ['5H〜7H','#15803d'];
  if (dr <= mx[1] + 1e-9) return ['6H〜7H','#15803d'];
  if (dr <= mx[2] + 1e-9) return ['7H のみ','#b45309'];
  return ['大きすぎ','#dc2626'];
}
function calc(){
  const {d, p, std, label} = cur(); const out = $('tc-res');
  if (!(d>0 && p>0)) { out.innerHTML = '<p style="font-size:12px;color:var(--muted);">呼び径とピッチを入れてください</p>'; return; }
  let dr = parseFloat($('tc-drill').value); if (!(dr>0)) dr = std;
  const xD = parseFloat($('tc-depth').value) || 1.5;
  const H1 = 0.541266*p, D1 = d - 1.082532*p;
  const t = TD1[p]; const mx = t ? t.map(v=>D1 + v/1000) : null;
  const eng = (d - dr)/(2*H1)*100;
  const [jt, jc] = mx ? judge(dr, D1, mx) : ['公差データなし','#64748b'];
  const L = d*xD;
  // ── ボルト長さ：部品の厚さ＋座金＋ねじ込み深さ → 標準長さに合わせる
  const tp = parseFloat($('tc-tp').value), ws = parseFloat($('tc-wt').value) || 0;
  let bolt = null;
  if (tp > 0) {
    const need = tp + ws + L;
    const manualLen = parseFloat($('tc-blen').value);
    const Lb = manualLen > 0 ? manualLen : (STD_LEN.find(v => v >= need - 1e-9) || Math.ceil(need/10)*10);
    const engA = Lb - tp - ws;   // 実際のねじ込み長さ
    bolt = {need, Lb, engA, manual: manualLen > 0};
  }
  // めねじを切る長さ：ボルトが入る長さ（実ねじ込み）より短いと底付きするので大きい方
  const Lth = bolt ? Math.max(L, bolt.engA) : L;
  // 止まり穴の下穴深さ ＝ めねじ長さ ＋ タップ先端の逃げ（食い付き部 山数×P）＋ 安全マージン（山数×P）
  const chN = parseFloat($('tc-chamfer').value) || 0, mgN = parseFloat($('tc-margin').value) || 0;
  const relief = chN*p, margin = mgN*p, depth = Lth + relief + margin;
  const tip = 0.30*dr;   // ドリル先端（118°）の円すい部の長さ ≒ 0.3×ドリル径
  const box = (a,b,c) => `<div style="background:#f4f7fc;border-radius:8px;padding:8px 10px;"><div style="font-size:11px;color:var(--muted);">${a}</div><div style="font-size:16px;font-weight:800;">${b}</div><div style="font-size:11px;color:var(--muted);">${c}</div></div>`;
  // ドリル径一覧（標準−0.2〜＋0.4、0.1刻み）
  const rows = []; for (let k=-2; k<=4; k++){ const x = Math.round((std + k*0.1)*10)/10; if (x <= 0) continue;
    const e = (d - x)/(2*H1)*100; const [tt, cc] = mx ? judge(x, D1, mx) : ['—','#64748b'];
    rows.push(`<tr onclick="document.getElementById('tc-drill').value='${x.toFixed(1)}';tcCalc();" style="cursor:pointer;${Math.abs(x-dr)<1e-9?'background:#e6edf8;':''}"><td>φ${x.toFixed(1)}${Math.abs(x-std)<1e-9?' <span style="color:var(--primary);font-size:11px;">標準</span>':''}</td><td style="text-align:right;">${e.toFixed(1)}%</td><td style="text-align:right;color:${cc};font-weight:700;">${tt}</td></tr>`); }
  out.innerHTML = `
   <div style="background:var(--primary);color:#fff;border-radius:10px;padding:12px;margin-bottom:8px;">
     <div style="font-size:13px;font-weight:700;">${label}　標準の下穴径</div>
     <div style="display:flex;align-items:baseline;justify-content:space-between;gap:8px;">
       <div style="font-size:40px;font-weight:800;line-height:1.1;">φ${std.toFixed(1)}</div>
       <div style="font-size:13px;">使うドリル φ${dr.toFixed(1)}<br><span style="background:#fff;color:${jc};border-radius:10px;padding:1px 8px;font-weight:800;">${jt}</span></div>
     </div>
   </div>
   <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:10px;">
     ${box('ひっかかり率（JIS B 1004）', eng.toFixed(1)+' %', `H1 = ${r3(H1)} mm`)}
     ${box('めねじ内径の最小', r3(D1)+' mm', 'これより細いと切削量が増える')}
     ${box('めねじ内径の最大（6H）', mx?r3(mx[1])+' mm':'—', mx?`5H ${r3(mx[0])}／7H ${r3(mx[2])}`:'')}
     ${box('めねじを切る長さ', r1(Lth)+' mm', Lth>L ? `ボルトのねじ込み ${r1(bolt.engA)} mm に合わせた` : `${d} × ${xD}D`)}
     ${hole==='blind' ? box('下穴深さ（止まり穴）', r1(depth)+' mm', 'ドリルの肩まで（下の内訳参照）') : box('下穴深さ（通り穴）', '貫通', '板厚いっぱい')}
   </div>
   ${bolt ? `
   <div style="background:#6d28d9;color:#fff;border-radius:10px;padding:12px;margin-bottom:8px;">
     <div style="font-size:13px;font-weight:700;">${bolt.manual?'使うボルトの長さ':'推奨ボルト長さ（標準長さ）'}</div>
     <div style="font-size:38px;font-weight:800;line-height:1.15;">${label} × ${bolt.Lb}<small style="font-size:16px;margin-left:3px;">mm</small></div>
     <div style="font-size:12px;opacity:.95;">必要な長さ ${r1(bolt.need)} mm → 実際のねじ込み ${r1(bolt.engA)} mm（${(bolt.engA/d).toFixed(2)}D）</div>
   </div>
   <div class="tbl-wrap" style="margin-bottom:6px;"><table style="min-width:0;"><tbody>
     <tr><td>締め付ける部品の厚さ</td><td style="text-align:right;">${r1(tp)} mm</td></tr>
     <tr><td>＋ 座金の厚さ</td><td style="text-align:right;">${r1(ws)} mm</td></tr>
     <tr><td>＋ ねじ込み深さ（${d} × ${xD}D）</td><td style="text-align:right;">${r1(L)} mm</td></tr>
     <tr><td><b>＝ 必要なボルト長さ</b></td><td style="text-align:right;"><b>${r1(bolt.need)} mm</b></td></tr>
     <tr><td>${bolt.manual?'使うボルト長さ（入力値）':'→ 標準長さに切り上げ'}</td><td style="text-align:right;"><b>${bolt.Lb} mm</b></td></tr>
   </tbody></table></div>
   ${bolt.engA < L - 1e-9 ? `<div style="margin-bottom:8px;padding:8px;border-radius:8px;background:#fee2e2;color:#991b1b;font-size:12px;font-weight:700;">ねじ込みが ${r1(bolt.engA)} mm（${(bolt.engA/d).toFixed(2)}D）しかありません。必要な ${r1(L)} mm より短いので、長いボルトにしてください。</div>` : ''}
   ${hole==='thru' ? `<div style="margin-bottom:8px;padding:8px;border-radius:8px;background:#fff3e0;color:#7a3405;font-size:12px;">通り穴：めねじ側の板厚が ${r1(bolt.engA)} mm より薄いと、ボルトの先が ${r1(bolt.engA)} − 板厚 だけ突き出します。</div>` : ''}` : ''}
   ${hole==='blind' ? `
   <div style="background:#0f766e;color:#fff;border-radius:10px;padding:12px;margin-bottom:10px;">
     <div style="font-size:13px;font-weight:700;">止まり穴の下穴深さ</div>
     <div style="font-size:38px;font-weight:800;line-height:1.15;">${r1(depth)}<small style="font-size:16px;margin-left:3px;">mm</small><span style="font-size:14px;font-weight:600;margin-left:8px;">（ドリルの肩まで）</span></div>
     <div style="font-size:12px;opacity:.95;">ドリル先端まで含めると 約 ${r1(depth+tip)} mm（先端角118°：+${r1(tip)} mm）</div>
   </div>
   <div style="display:flex;height:26px;border-radius:6px;overflow:hidden;font-size:11px;font-weight:700;color:#fff;margin-bottom:4px;">
     <div style="flex:${Lth};background:var(--primary);display:flex;align-items:center;justify-content:center;">めねじ</div>
     <div style="flex:${Math.max(relief,0.001)};background:#f59e0b;display:flex;align-items:center;justify-content:center;">${relief>0?'逃げ':''}</div>
     <div style="flex:${Math.max(margin,0.001)};background:#64748b;display:flex;align-items:center;justify-content:center;">${margin>0?'余裕':''}</div>
   </div>
   <div class="tbl-wrap" style="margin-bottom:10px;"><table style="min-width:0;"><tbody>
     <tr><td>めねじを切る長さ${Lth>L?'（ボルトのねじ込みに合わせた）':`（${d} × ${xD}D）`}</td><td style="text-align:right;">${r1(Lth)} mm</td></tr>
     <tr><td>＋ タップ先端の逃げ（食い付き ${chN}山 × P${p}）</td><td style="text-align:right;">${r1(relief)} mm</td></tr>
     <tr><td>＋ 安全マージン（${mgN}山 × P${p}）</td><td style="text-align:right;">${r1(margin)} mm</td></tr>
     <tr><td><b>＝ 下穴深さ（ドリルの肩まで）</b></td><td style="text-align:right;"><b>${r1(depth)} mm</b></td></tr>
     <tr><td>（参考）ドリル先端の円すい部 0.3 × φ${dr.toFixed(1)}</td><td style="text-align:right;">+${r1(tip)} mm</td></tr>
   </tbody></table></div>` : ''}
   <div style="font-size:13px;font-weight:700;color:var(--primary);margin-bottom:4px;">ドリル径ごとのひっかかり率（タップで選択）</div>
   <div class="tbl-wrap"><table style="min-width:0;"><thead><tr><th>ドリル径</th><th>ひっかかり率</th><th>めねじ内径</th></tr></thead><tbody>${rows.join('')}</tbody></table></div>
   <p style="font-size:11px;color:var(--muted);margin-top:6px;">切削タップの下穴（JIS B 1004）。転造タップは下穴が大きく、メーカーの値に従う。<br>判定はドリル径＝穴径として、めねじ内径の公差（5H・6H・7H）に入るかを見ています。実際の穴はドリルより少し大きくなります。</p>`;
}
window.tcCalc = calc;

function init(){
  const pane = $('tap-tab-calc'); if (!pane) return;
  const inp='width:100%;font-size:16px;padding:8px;border:1px solid var(--border);border-radius:6px;margin-top:4px;', lab='font-size:11px;color:var(--muted);';
  const seg = (id, a, b) => `<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:4px;" id="${id}"><button type="button" data-v="${a[0]}" class="btn-seg">${a[1]}</button><button type="button" data-v="${b[0]}" class="btn-seg">${b[1]}</button></div>`;
  pane.innerHTML = `
   <style>#tap-tab-calc .btn-seg{padding:10px;border:1px solid var(--border);border-radius:8px;background:#fff;font-size:14px;font-weight:700;color:var(--text);cursor:pointer}#tap-tab-calc .btn-seg.on{background:var(--primary);color:#fff;border-color:var(--primary)}</style>
   <div class="content-card"><div class="card-header">タップ下穴径計算（メートルねじ）</div><div class="card-body">
     <div style="${lab}">ねじの指定</div>
     ${seg('tc-mode',['list','M3〜M30 から選ぶ'],['free','呼び径・ピッチを入力'])}
     <div id="tc-list" style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px;">
       <label style="${lab}">呼び径<select id="tc-size" style="${inp}">${SIZES.map(s=>`<option value="${s.d}"${s.d===6?' selected':''}>M${s.d}</option>`).join('')}</select></label>
       <label style="${lab}">ピッチ<select id="tc-pitch" style="${inp}"></select></label>
     </div>
     <div id="tc-free" style="display:none;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px;">
       <label style="${lab}">呼び径 d (mm)<input id="tc-d" type="number" inputmode="decimal" value="6" style="${inp}"></label>
       <label style="${lab}">ピッチ P (mm)<input id="tc-p" type="number" inputmode="decimal" value="1" style="${inp}"></label>
     </div>
     <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px;">
       <label style="${lab}">使うドリル径 (mm)<input id="tc-drill" type="number" inputmode="decimal" step="0.1" placeholder="空欄＝標準" style="${inp}"></label>
       <label style="${lab}">ねじ込み深さ ×D<input id="tc-depth" type="number" inputmode="decimal" step="0.1" value="1.5" style="${inp}"></label>
     </div>
     <div style="font-size:11px;color:var(--muted);margin-top:4px;">ドリル径が空欄なら標準の下穴径で計算。ねじ込み深さは鋼材1.0D、アルミ1.5D、鋳鉄2.0Dが目安</div>
     <div style="margin-top:10px;padding:10px;border:1px dashed #a78bfa;border-radius:8px;background:#faf5ff;">
       <div style="font-size:12px;font-weight:700;color:#6d28d9;">ボルト長さ（部品の厚さを入れると計算）</div>
       <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:4px;">
         <label style="${lab}">締め付ける部品の厚さ (mm)<input id="tc-tp" type="number" inputmode="decimal" placeholder="例：10" style="${inp}"></label>
         <label style="${lab}">座金<select id="tc-wsel" style="${inp}"><option value="0">なし</option><option value="1" selected>平座金</option><option value="2">平座金＋ばね座金</option><option value="3">手入力</option></select></label>
         <label style="${lab}">座金の厚さ合計 (mm)<input id="tc-wt" type="number" inputmode="decimal" step="0.1" style="${inp}"></label>
         <label style="${lab}">ボルト長さ (mm)<input id="tc-blen" type="number" inputmode="decimal" placeholder="空欄＝自動" style="${inp}"></label>
       </div>
       <div style="font-size:11px;color:var(--muted);margin-top:4px;">ボルト長さ＝部品の厚さ＋座金＋ねじ込み深さ（×D）を標準長さに切り上げ。座金の厚さはJISの目安値（手で直せます）</div>
     </div>
     <div style="${lab};margin-top:8px;">穴の種類</div>
     ${seg('tc-hole',['blind','止まり穴'],['thru','通り穴'])}
     <div id="tc-blind" style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px;">
       <label style="${lab}">タップ先端の逃げ（食い付き部）<select id="tc-chamfer" style="${inp}">
         <option value="1.5">上げタップ 1.5山</option>
         <option value="2.5" selected>スパイラルタップ 2.5山</option>
         <option value="5">中タップ 5山</option>
         <option value="9">先タップ 9山</option>
       </select></label>
       <label style="${lab}">安全マージン<select id="tc-margin" style="${inp}">
         <option value="0">なし</option>
         <option value="2" selected>2山</option>
         <option value="3">3山</option>
       </select></label>
     </div>
     <div id="tc-blind-note" style="font-size:11px;color:var(--muted);margin-top:4px;">下穴深さ＝有効ねじ長さ＋タップ先端の逃げ（食い付き山数×ピッチ）＋安全マージン（山数×ピッチ）。止まり穴は2〜3山の余裕が目安</div>
   </div></div>
   <div class="content-card" style="border:2px solid var(--primary);"><div class="card-header" style="display:flex;justify-content:space-between;align-items:center;">計算結果<button type="button" id="tc-reset" style="background:#fff;color:var(--primary);border:0;border-radius:6px;padding:3px 10px;font-size:12px;font-weight:700;cursor:pointer;">リセット</button></div><div class="card-body" id="tc-res"></div></div>`;
  const setSeg = (id, v) => $(id).querySelectorAll('.btn-seg').forEach(b=>b.classList.toggle('on', b.dataset.v===v));
  $('tc-mode').querySelectorAll('.btn-seg').forEach(b=>b.onclick=()=>{ mode=b.dataset.v; setSeg('tc-mode',mode);
    $('tc-list').style.display = mode==='list'?'grid':'none'; $('tc-free').style.display = mode==='free'?'grid':'none'; $('tc-drill').value=''; window.tcFillWasher(); calc(); });
  const showBlind = ()=>{ $('tc-blind').style.display = hole==='blind'?'grid':'none'; $('tc-blind-note').style.display = hole==='blind'?'block':'none'; };
  $('tc-hole').querySelectorAll('.btn-seg').forEach(b=>b.onclick=()=>{ hole=b.dataset.v; setSeg('tc-hole',hole); showBlind(); calc(); });
  ['tc-chamfer','tc-margin'].forEach(id=>$(id).onchange = calc);
  // 座金の厚さを呼び径と種類から自動入力（「手入力」のときは触らない）
  const fillWasher = ()=>{ const k = +$('tc-wsel').value; if (k===3) return;
    const d = cur().d, w = WASHER[d] || WASHER[Object.keys(WASHER).map(Number).reduce((a,b)=>Math.abs(b-d)<Math.abs(a-d)?b:a)];
    $('tc-wt').value = k===0 ? 0 : k===1 ? w[0] : +(w[0]+w[1]).toFixed(1); };
  window.tcFillWasher = fillWasher;
  $('tc-wsel').onchange = ()=>{ fillWasher(); calc(); };
  $('tc-wt').addEventListener('input', ()=>{ $('tc-wsel').value = '3'; calc(); });
  ['tc-tp','tc-blen'].forEach(id=>$(id).addEventListener('input', calc));
  $('tc-size').onchange = ()=>{ fillPitch(); $('tc-drill').value=''; fillWasher(); calc(); };
  $('tc-pitch').onchange = ()=>{ $('tc-drill').value=''; calc(); };
  ['tc-p','tc-drill','tc-depth'].forEach(id=>$(id).addEventListener('input', calc));
  $('tc-d').addEventListener('input', ()=>{ fillWasher(); calc(); });
  $('tc-reset').onclick = ()=>{ mode='list'; hole='blind'; setSeg('tc-mode','list'); setSeg('tc-hole','blind');
    $('tc-list').style.display='grid'; $('tc-free').style.display='none'; $('tc-size').value='6'; fillPitch(); $('tc-drill').value=''; $('tc-depth').value='1.5'; $('tc-chamfer').value='2.5'; $('tc-margin').value='2';
    $('tc-tp').value=''; $('tc-blen').value=''; $('tc-wsel').value='1'; fillWasher(); showBlind(); calc(); };
  setSeg('tc-mode','list'); setSeg('tc-hole','blind'); fillPitch(); fillWasher(); calc();
}
init();
})();
