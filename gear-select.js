// ギヤプーラ 品番選定（スーパーツール G・G-S・GL・GLL・GT・GT-S型）
// 仕様：ミスミ掲載のスーパーツール仕様表。GLL型のみミスミ未掲載のため、従来の表の値（爪の届く長さ）を使用
(function(){
// [品番, 型, 爪数, D最小, D最大, t(Dが最大のとき), H爪の届く長さ, 破断荷重kN]
const P = [
  ['G3','G',2,40,75,30,55,20],['G4','G',2,50,100,45,100,40],['G6','G',2,60,150,60,150,60],['G8','G',2,80,200,100,240,80],
  ['G10','G',2,100,250,120,250,100],['G12','G',2,120,300,125,275,120],['G15','G',2,150,375,130,320,150],['G18','G',2,180,450,140,370,180],['G24','G',2,280,600,175,575,240],
  ['G100S','G-S',2,50,100,45,90,40],['G150S','G-S',2,60,150,60,145,60],['G200S','G-S',2,80,200,100,235,80],
  ['GL4','GL',2,50,100,60,150,40],['GL6','GL',2,60,150,70,190,60],['GL8','GL',2,80,200,100,275,80],['GL10','GL',2,100,250,125,300,100],
  ['GL12','GL',2,120,300,170,350,120],['GL15','GL',2,150,375,185,400,150],['GL18','GL',2,180,450,200,440,180],
  ['GLL4','GLL',2,50,100,60,200,40],['GLL6','GLL',2,60,150,70,250,60],['GLL8','GLL',2,80,200,100,350,80],['GLL10','GLL',2,100,250,125,400,100],['GLL12','GLL',2,120,300,170,450,120],
  ['GT100','GT',3,50,100,45,85,50],['GT150','GT',3,60,150,60,140,75],['GT200','GT',3,80,200,100,230,100],['GT250','GT',3,100,250,120,245,125],
  ['GT12','GT',3,120,300,125,275,125],['GT15','GT',3,150,375,130,320,150],['GT18','GT',3,180,450,140,370,180],
  ['GT100S','GT-S',3,50,100,45,80,50],['GT150S','GT-S',3,60,150,60,135,75],['GT200S','GT-S',3,80,200,100,225,100]
].map(r=>({no:r[0],type:r[1],claw:r[2],dmin:r[3],dmax:r[4],t:r[5],H:r[6],kN:r[7]}));
const TYPE = {'G':'標準（2本爪）','G-S':'オートグリップ式（2本爪）','GL':'長爪（2本爪）','GLL':'超長爪（2本爪）','GT':'3本爪','GT-S':'オートグリップ式（3本爪）'};
const $ = id => document.getElementById(id);

function select(){
  const D = parseFloat($('gs-d').value), H = parseFloat($('gs-h').value), t = parseFloat($('gs-t').value), cl = $('gs-claw').value;
  const out = $('gs-res');
  if (!(D > 0)) { out.innerHTML = '<p style="font-size:12px;color:var(--muted);">引抜物の直径 D を入れてください（爪の届く長さ・幅は任意）</p>'; return; }
  const base = P.filter(p => !cl || String(p.claw) === cl);
  const check = p => {
    const ng = [];
    if (D < p.dmin || D > p.dmax) ng.push(`直径 ${p.dmin}〜${p.dmax}`);
    if (H > 0 && H > p.H) ng.push(`届く長さ ${p.H}`);
    if (t > 0 && t > p.t) ng.push(`幅 ${p.t}`);
    return ng;
  };
  const ok = base.filter(p => check(p).length === 0)
    .sort((a,b) => a.dmax - b.dmax || a.H - b.H || a.claw - b.claw);
  const row = (p, best) => `<tr style="${best?'background:#e6edf8;':''}">
      <td><b>${p.no}</b>${best?' <span style="color:var(--primary);font-size:11px;">おすすめ</span>':''}<br><span style="font-size:11px;color:var(--muted);">${TYPE[p.type]}</span></td>
      <td style="text-align:right;">${p.dmin}〜${p.dmax}</td><td style="text-align:right;">${p.H}${H>0?`<br><span style="font-size:11px;color:#15803d;">余裕 ${p.H-H}</span>`:''}</td>
      <td style="text-align:right;">${p.t}</td><td style="text-align:right;">${p.kN}</td></tr>`;
  const head = '<thead><tr><th>品番</th><th>直径D</th><th>届く長さH</th><th>幅t</th><th>破断荷重kN</th></tr></thead>';
  if (ok.length) {
    const b = ok[0];
    out.innerHTML = `
      <div style="background:var(--primary);color:#fff;border-radius:10px;padding:12px;margin-bottom:8px;">
        <div style="font-size:13px;font-weight:700;">おすすめの品番（条件を満たす一番小さいサイズ）</div>
        <div style="font-size:40px;font-weight:800;line-height:1.15;">${b.no}</div>
        <div style="font-size:12px;opacity:.95;">${TYPE[b.type]}　直径 ${b.dmin}〜${b.dmax}mm／爪の届く長さ ${b.H}mm／幅 ${b.t}mm／破断荷重 ${b.kN}kN</div>
      </div>
      <div style="font-size:13px;font-weight:700;color:var(--primary);margin-bottom:4px;">使える品番 ${ok.length}件</div>
      <div class="tbl-wrap"><table style="min-width:0;">${head}<tbody>${ok.map((p,i)=>row(p,i===0)).join('')}</tbody></table></div>`;
  } else {
    // 何が足りないかを表示（直径が合う品番の中で）
    const near = base.filter(p => D >= p.dmin && D <= p.dmax).sort((a,b)=>b.H-a.H).slice(0,6);
    out.innerHTML = `<div style="padding:10px;border-radius:8px;background:#fee2e2;color:#991b1b;font-size:13px;font-weight:700;margin-bottom:8px;">条件に合う品番がありません。</div>` +
      (near.length ? `<div style="font-size:12px;margin-bottom:4px;">直径が合う品番と、足りない項目：</div>
        <div class="tbl-wrap"><table style="min-width:0;"><thead><tr><th>品番</th><th>足りない項目（最大値）</th></tr></thead><tbody>${near.map(p=>`<tr><td><b>${p.no}</b></td><td style="color:#991b1b;">${check(p).join('、')}</td></tr>`).join('')}</tbody></table></div>
        <p style="font-size:11px;color:var(--muted);margin-top:4px;">爪が届かないときは GL・GLL（長爪）型、またはスライドギヤープーラ（ロングタイプ）も検討してください。</p>`
      : `<div style="font-size:12px;">直径 ${D}mm に合う品番がありません（対応範囲 ${Math.min(...base.map(p=>p.dmin))}〜${Math.max(...base.map(p=>p.dmax))}mm）。</div>`);
  }
}
function specTable(){
  const pane = $('gear-tab-spec'); if (!pane) return;
  pane.innerHTML = `<div class="content-card"><div class="card-header">仕様表（単位：mm）</div><div class="card-body" style="padding:8px;">
    <div class="tbl-wrap"><table><thead><tr><th>品番</th><th>型</th><th>爪</th><th>D 直径</th><th>t 幅<br>(D最大時)</th><th>H 爪の<br>届く長さ</th><th>破断荷重<br>kN</th></tr></thead><tbody>
    ${P.map(p=>`<tr><td>${p.no}</td><td>${p.type}</td><td>${p.claw}本</td><td>${p.dmin}〜${p.dmax}</td><td>${p.t}</td><td>${p.H}</td><td>${p.kN}</td></tr>`).join('')}
    </tbody></table></div>
    <p style="font-size:11px;color:var(--muted);margin-top:6px;">出典：スーパーツール仕様（ミスミ掲載）。GLL型はミスミ未掲載のため従来表の値（直径・幅・荷重はGL型と同じとして表示）。</p>
  </div></div>`;
}
function init(){
  const pane = $('gear-tab-select'); if (!pane) return;
  const inp='width:100%;font-size:16px;padding:8px;border:1px solid var(--border);border-radius:6px;margin-top:4px;', lab='font-size:11px;color:var(--muted);';
  pane.innerHTML = `
   <div class="content-card"><div class="card-header">品番を選ぶ（スーパーツール ギヤプーラ）</div><div class="card-body">
     <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
       <label style="${lab}">引抜物の直径 D (mm)<input id="gs-d" type="number" inputmode="decimal" placeholder="例：120" style="${inp}"></label>
       <label style="${lab}">必要な爪の届く長さ H (mm)<input id="gs-h" type="number" inputmode="decimal" placeholder="任意" style="${inp}"></label>
       <label style="${lab}">引抜物の幅 t (mm)<input id="gs-t" type="number" inputmode="decimal" placeholder="任意" style="${inp}"></label>
       <label style="${lab}">爪の数<select id="gs-claw" style="${inp}"><option value="">どちらでも</option><option value="2">2本爪</option><option value="3">3本爪</option></select></label>
     </div>
     <div style="font-size:11px;color:var(--muted);margin-top:4px;">H：引抜物の端面から爪を掛ける位置までの深さ。t：爪を掛ける部分の幅（厚み）。幅 t の上限は「直径が最大のとき」の値なので、安全側の判定です。</div>
   </div></div>
   <div class="content-card" style="border:2px solid var(--primary);"><div class="card-header">選定結果</div><div class="card-body" id="gs-res"></div></div>`;
  ['gs-d','gs-h','gs-t'].forEach(id=>$(id).addEventListener('input', select));
  $('gs-claw').addEventListener('change', select);
  select(); specTable();
}
init();
})();
