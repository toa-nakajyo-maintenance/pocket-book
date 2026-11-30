// Vベルト張力計算（バンドー化学「伝動ベルトの張力の計算方法・管理方法」の簡易式）
(function(){
// 定数X：[新品, 張り直し1回目, 2回目以降]　定数Y：形番ごと
const BELT = {
  pa:{name:'パワーエース・パワーエースコグ（アラミドコンポ・省エネパワーエース）', X:[1.5,1.3,1.0], Y:{'3V・3VX':20,'5V・5VX':49,'8V':98,'5VK':170,'8VK':400}},
  vb:{name:'Vベルト（レッド・スタンダード・省エネVベルト）', X:[1.5,1.3,1.3], Y:{'M':10,'A':15,'B':20,'C':29,'D':59,'E':108}},
  bf:{name:'バンフレックス・バンフレスクラム', X:[1.5,1.3,1.0], Y:{'3M':4,'5M':8,'7M':19,'11M':42,'5MS':8,'7MS':19,'11MS':42}},
  rb:{name:'リブエース（Vリブドベルト）', X:[1.5,1.3,1.3], Y:{'PJ':0.8,'PK':2.5,'PL':4.2}}
};
const $ = id => document.getElementById(id);
const f1 = v => isFinite(v) ? (Math.round(v*10)/10).toLocaleString() : '－';
const f2 = v => isFinite(v) ? (Math.round(v*100)/100).toFixed(2) : '－';
const f0 = v => isFinite(v) ? Math.round(v).toLocaleString() : '－';
const big = (lab,v,u) => `<div style="background:#eef3fb;border-radius:8px;padding:8px;text-align:center;"><div style="font-size:11px;color:var(--muted);">${lab}</div><div style="font-size:24px;font-weight:800;color:var(--primary);line-height:1.2;">${v}<small style="font-size:12px;margin-left:2px;">${u}</small></div></div>`;

function fillSec(){
  const b = BELT[$('vt-type').value], s = $('vt-sec'), prev = s.value;
  s.innerHTML = Object.keys(b.Y).map(k=>`<option>${k}</option>`).join('');
  if (b.Y[prev] !== undefined) s.value = prev;
  $('vt-nlab').textContent = $('vt-type').value==='rb' ? 'リブ数 N' : 'ベルト本数 N';
}
function calc(){
  const num = id => parseFloat($(id).value);
  const P=num('vt-p'), dp=num('vt-dp'), n=num('vt-n'), Dp=num('vt-Dp'), C=num('vt-c'), N=num('vt-N');
  const b = BELT[$('vt-type').value], Y = b.Y[$('vt-sec').value], st = +$('vt-st').value, X = b.X[st];
  const out = $('vt-res');
  if (!(P>0 && dp>0 && n>0 && N>0)) { out.innerHTML='<p style="font-size:12px;color:var(--muted);">出力・プーリ径・回転数・本数を入れてください</p>'; return; }
  const V  = dp*n/19100;            // ベルト速度 m/s
  const Te = 1000*P/V;              // 有効張力 N
  const T0 = Te/2;                  // 初張力（取付張力）N
  const T1 = T0 + Te/2, T2 = T0 - Te/2;
  // スパン長さ：直接入力 > 軸間距離から計算
  let Ls = num('vt-ls'), lsNote = '入力値';
  if (!(Ls>0) && C>0) {
    const D2 = Dp>0 ? Dp : dp;
    Ls = Math.sqrt(C*C - Math.pow((D2-dp)/2,2)); lsNote = '軸間距離から計算';
  }
  const delta = Ls>0 ? 0.016*Ls : NaN;
  const Fd = (X*(T0/N) + Y)/16;
  const warn = V > 30 ? '<div style="margin-top:8px;padding:8px;border-radius:8px;background:#fff3e0;color:#7a3405;font-size:12px;">ベルト速度が30m/sを超えています。条件を確認してください。</div>' : '';
  out.innerHTML = `
    <div style="background:var(--primary);color:#fff;border-radius:10px;padding:12px;text-align:center;margin-bottom:8px;">
      <div style="font-size:13px;font-weight:700;">たわみ荷重（押し付け力）Fδ　1本あたり</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:6px 0 4px;">
        <div style="background:rgba(255,255,255,.12);border-radius:8px;padding:6px 2px;">
          <div style="font-size:38px;font-weight:800;line-height:1.1;">${f1(Fd)}<small style="font-size:18px;margin-left:3px;">N</small></div>
        </div>
        <div style="background:rgba(255,255,255,.12);border-radius:8px;padding:6px 2px;">
          <div style="font-size:38px;font-weight:800;line-height:1.1;">${f2(Fd/9.80665)}<small style="font-size:18px;margin-left:3px;">kgf</small></div>
        </div>
      </div>
      <div style="font-size:12px;opacity:.9;">${['新品','張り直し1回目','張り直し2回目以降'][st]}　X=${X}　（1kgf＝9.807N）</div>
    </div>
    <div style="background:#0f766e;color:#fff;border-radius:10px;padding:12px;text-align:center;margin-bottom:8px;">
      <div style="font-size:13px;font-weight:700;">たわみ量（押し込む深さ）δ</div>
      <div style="background:rgba(255,255,255,.14);border-radius:8px;padding:6px 2px;margin:6px 0 4px;">
        <div style="font-size:38px;font-weight:800;line-height:1.1;">${Ls>0?f1(delta):'－'}<small style="font-size:18px;margin-left:3px;">mm</small></div>
      </div>
      <div style="font-size:12px;opacity:.9;">スパン長さ Ls ＝ ${Ls>0?f0(Ls)+' mm':'－'}（${lsNote}）　δ＝0.016×Ls</div>
    </div>
    <div class="tbl-wrap"><table style="min-width:0;"><tbody>
      <tr><td>ベルト速度 V = dp·n / 19100</td><td style="text-align:right;">${f1(V)} m/s</td></tr>
      <tr><td>有効張力 Te = 1000·P / V</td><td style="text-align:right;">${f0(Te)} N</td></tr>
      <tr><td>初張力 T0 = Te / 2</td><td style="text-align:right;">${f0(T0)} N</td></tr>
      <tr><td>張り側張力 T1 = T0 + Te/2</td><td style="text-align:right;">${f0(T1)} N</td></tr>
      <tr><td>ゆるみ側張力 T2 = T0 − Te/2</td><td style="text-align:right;">${f0(T2)} N</td></tr>
      <tr><td>1本あたり初張力 T0 / N</td><td style="text-align:right;">${f0(T0/N)} N</td></tr>
      <tr><td>定数 X ／ Y</td><td style="text-align:right;">${X} ／ ${Y}</td></tr>
      <tr><td>Fδ = (X·T0/N + Y) / 16</td><td style="text-align:right;">${f1(Fd)} N</td></tr>
      ${Ls>0?`<tr><td>δ = 0.016 × Ls（${lsNote}）</td><td style="text-align:right;">${f1(delta)} mm</td></tr>`:''}
    </tbody></table></div>${warn}
    <div style="margin-top:8px;padding:10px;border-radius:8px;background:#eef3fb;font-size:12px;line-height:1.8;">
      <b>判定のしかた</b>：スパン中央でベルト1本を直角に ${Ls>0?f1(delta)+' mm':'δ'} 押し込み、そのときの押し付け力を読む<br>
      ・${f1(Fd)} N（${f2(Fd/9.80665)} kgf）より<b>小さい</b> → ゆるい（張りを強くする）<br>
      ・${f1(Fd)} N（${f2(Fd/9.80665)} kgf）より<b>大きい</b> → 張りすぎ（張りを弱くする）<br>
      <span style="color:var(--muted);">※押し付け力はベルトの張力そのものではなく、張り具合を確かめるための目安の力です。</span>
    </div>`;
}
function init(){
  const pg = $('page-vbelt'); if (!pg) return;
  const inp='width:100%;font-size:16px;padding:8px;border:1px solid var(--border);border-radius:6px;margin-top:4px;', lab='font-size:11px;color:var(--muted);';
  pg.innerHTML = `
  <div class="page-title">➰ Vベルト張力計算</div>
  <div class="tab-bar">
    <button class="tab-btn active" onclick="switchTab(this,'vt','calc')">計算</button>
    <button class="tab-btn" onclick="switchTab(this,'vt','how')">測り方・張り方</button>
  </div>
  <div class="tab-pane active" id="vt-tab-calc">
    <div class="content-card"><div class="card-header">① ベルト</div><div class="card-body">
      <label style="${lab}">ベルトの種類<select id="vt-type" style="${inp}">${Object.keys(BELT).map(k=>`<option value="${k}"${k==='vb'?' selected':''}>${BELT[k].name}</option>`).join('')}</select></label>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px;">
        <label style="${lab}">形番<select id="vt-sec" style="${inp}"></select></label>
        <label style="${lab}"><span id="vt-nlab">ベルト本数 N</span><input id="vt-N" type="number" inputmode="numeric" value="2" style="${inp}"></label>
      </div>
      <label style="${lab};display:block;margin-top:8px;">張る時期<select id="vt-st" style="${inp}"><option value="0">新しいベルト</option><option value="1">張り直し 1回目</option><option value="2">張り直し 2回目以降</option></select></label>
    </div></div>
    <div class="content-card"><div class="card-header">② 動力とプーリ</div><div class="card-body">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
        <label style="${lab}">動力・負荷 P (kW)<input id="vt-p" type="number" inputmode="decimal" value="3.7" style="${inp}"></label>
        <label style="${lab}">回転数 n (rpm)<input id="vt-n" type="number" inputmode="decimal" value="1450" style="${inp}"></label>
        <label style="${lab}">プーリ径 dp (mm)<br><span style="font-size:10px;">回転数を入れた側</span><input id="vt-dp" type="number" inputmode="decimal" value="125" style="${inp}"></label>
        <label style="${lab}">相手プーリ径 Dp (mm)<br><span style="font-size:10px;">スパン計算用</span><input id="vt-Dp" type="number" inputmode="decimal" value="250" style="${inp}"></label>
      </div>
      <details style="margin-top:10px;background:#fff3e0;border:1px solid #f59e0b;border-radius:8px;padding:8px 10px;font-size:12px;line-height:1.8;color:#7a3405;">
        <summary style="cursor:pointer;font-weight:700;">⚠ インバータ（INV）制御のとき ▼</summary>
        <div style="margin-top:4px;"><b>「定格kW」と「定格回転数（50/60Hz時）」を組み合わせて入力してください。</b></div>
        <div>・<b>最低速の回転数は入れない</b>：定格kWのまま回転数だけ下げると、張力が実際より大きく出て張りすぎになります。</div>
        <div>・<b>コンベヤなど</b>：速度を変えてもベルトにかかる力はほぼ同じなので、定格の値で計算します。</div>
        <div>・<b>ファン・ポンプ</b>：最高速のときが一番きついです。最高速が60Hz以下なら、定格の値で計算すれば安全側です。</div>
        <div>・<b>60Hzを超えて回す場合</b>：ベルトにかかる力は小さくなるので、定格の値で計算します。</div>
      </details>
    </div></div>
    <div class="content-card"><div class="card-header">③ スパン長さ（どちらか）</div><div class="card-body">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
        <label style="${lab}">軸間距離 C (mm)<input id="vt-c" type="number" inputmode="decimal" value="500" style="${inp}"></label>
        <label style="${lab}">スパン長さ Ls (mm)<br><span style="font-size:10px;">実測値があれば優先</span><input id="vt-ls" type="number" inputmode="decimal" style="${inp}"></label>
      </div>
    </div></div>
    <div class="content-card" style="border:2px solid var(--primary);"><div class="card-header">結果</div><div class="card-body" id="vt-res"></div></div>
    <p style="font-size:10px;color:var(--muted);">出典：バンドー化学「伝動ベルトの張力の計算方法・管理方法」の簡易式。詳細設計は同社「伝動ベルト設計マニュアル」の各種係数を使用してください。</p>
  </div>
  <div class="tab-pane" id="vt-tab-how">
    <div class="content-card"><div class="card-header">テンションメータでの測り方</div><div class="card-body" style="font-size:12px;line-height:1.9;">
      <div>① スパン（2つのプーリの共通接線の接点間）の中央に印をつける</div>
      <div>② テンションメータをベルト背面に垂直に当てる</div>
      <div>③ たわみ量 δ（押し込む深さ）まで押し込む（ベルト外周に糸を張ると見やすい）</div>
      <div>④ その時の押し付け力が たわみ荷重 Fδ になるよう、プーリを動かして調整</div>
      <div style="color:var(--muted);">※幅広ベルトは同じ幅の鉄板を当て、鉄板の厚みもたわみ量に含める</div>
    </div></div>
    <div class="content-card"><div class="card-header">初期張り・張り直し（摩擦ベルト）</div><div class="card-body" style="font-size:12px;line-height:1.9;">
      <div>① 初期張り張力になるようベルトを張る</div>
      <div>② 試運転してベルトを走らせる（張力が平均化され低下する）</div>
      <div>③ 再び初期張り張力まで張る</div>
      <div>④ ②〜③を繰り返し、初期張り以上で安定させる</div>
      <div style="margin-top:6px;">摩擦ベルトは摩耗で張力が下がるため<b>定期的な張り増しが必要</b>。張らないとスリップ・異音・ばたつきの原因に。</div>
      <div>ゴムや心線の露出・クラックがあれば交換。測定値は記録に残す。</div>
    </div></div>
    <div class="content-card"><div class="card-header">張力が合っていないと</div><div class="card-body" style="font-size:12px;line-height:1.9;">
      <div><b>高すぎ</b>：心線の露出、部材のはく離、軸受への負担増</div>
      <div><b>低すぎ</b>：スリップ、ゴムの露出（ラップド）、側面ゴムの段差（ローエッジ）</div>
    </div></div>
  </div>`;
  $('vt-type').addEventListener('change', ()=>{ fillSec(); calc(); });
  ['vt-sec','vt-st'].forEach(id=>$(id).addEventListener('change', calc));
  ['vt-N','vt-p','vt-n','vt-dp','vt-Dp','vt-c','vt-ls'].forEach(id=>$(id).addEventListener('input', calc));
  fillSec(); $('vt-sec').value='B'; calc();
}
init();
})();
