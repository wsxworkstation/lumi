/* Generates dist/dark.css from the light stylesheets.
   Every rule that sets a colour is re-emitted under html[data-theme=dark] with the colour remapped in OKLCH:
   surfaces and tints flip from light to dark, text lifts to a readable light tone, saturated accents keep their hue,
   shadows stay dark. Cascade order, selectors and @media wrappers are preserved, so dark mode follows the light design.
   Run after changing any stylesheet:  node tools/build-dark.cjs */
const fs=require('fs'),path=require('path');
const dist=path.join(__dirname,'../dist');
const SOURCES=['styles.css','minimal.css','login.css','fonts.css'];
const PREFIX='html[data-theme=dark]';

/* ---------- colour maths (sRGB <-> OKLCH) ---------- */
const toLin=c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4, toGam=c=>c<=.0031308?12.92*c:1.055*c**(1/2.4)-.055;
function hexToRgba(h){h=h.slice(1);if(h.length<=4)h=[...h].map(c=>c+c).join('');const n=i=>parseInt(h.slice(i,i+2),16)/255;return [n(0),n(2),n(4),h.length===8?n(6):1];}
function rgbToOklch([r,g,b]){[r,g,b]=[r,g,b].map(toLin);
  const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);
  const L=.2104542553*l+.793617785*m-.0040720468*s,A=1.9779984951*l-2.428592205*m+.4505937099*s,B=.0259040371*l+.7827717662*m-.808675766*s;
  return [L,Math.hypot(A,B),Math.atan2(B,A)];}
function oklchToHex(L,C,H,alpha=1){
  for(let k=0;k<30;k++){const A=C*Math.cos(H),B=C*Math.sin(H);
    const l=(L+.3963377774*A+.2158037573*B)**3,m=(L-.1055613458*A-.0638541728*B)**3,s=(L-.0894841775*A-1.291485548*B)**3;
    const rgb=[4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s];
    if(rgb.every(v=>v>=-1e-4&&v<=1+1e-4)||C<1e-3){const hx=v=>Math.round(Math.min(1,Math.max(0,toGam(Math.min(1,Math.max(0,v)))))*255).toString(16).padStart(2,'0');
      return '#'+rgb.map(hx).join('')+(alpha<1?Math.round(alpha*255).toString(16).padStart(2,'0'):'');}
    C*=.9;}
}
function mapColor(hex,role){
  const [r,g,b,a]=hexToRgba(hex),[L,C,H]=rgbToOklch([r,g,b]);
  if(role==='shadow')return '#000000'+Math.round(Math.min(1,a*2.2+.04)*255).toString(16).padStart(2,'0');
  if(role==='text'){
    if(L>=.8)return hex;                                   // already light (white text on accents)
    return oklchToHex(Math.max(.72,.93-L*.38),Math.min(C,.16),H,a);
  }
  const saturated=C>=.075&&L>.32&&L<.82;
  if(saturated)return oklchToHex(Math.min(Math.max(L,.5),.68),C,H,a);   // accents, bars, dots: keep hue, comfortable lightness
  if(L<.5)return hex;                                      // intentionally dark element (toast etc.)
  let nl=L>=.99?.25:.175+(1-L)*.6;                        // surfaces & tints flip light→dark; white panels sit above page
  if(role==='border')nl+=.09;
  return oklchToHex(Math.min(nl,.42),C*.65,H,a);
}
function roleFor(prop){
  if(/shadow|filter/.test(prop))return 'shadow';
  if(prop==='color'||prop==='caret-color'||prop==='-webkit-text-fill-color'||/^--(ink|muted|red|amber|lime)$/.test(prop))return 'text';
  if(/^border|^outline|^--line$/.test(prop))return 'border';
  return 'surface';
}

/* ---------- tiny CSS parser (enough for these hand-written sheets) ---------- */
function parse(css){
  css=css.replace(/\/\*[\s\S]*?\*\//g,'');let i=0;
  function block(){const out=[];
    while(i<css.length){
      const close=css.indexOf('}',i),open=css.indexOf('{',i);
      if(close!==-1&&(open===-1||close<open)){i=close+1;return out;}
      if(open===-1){i=css.length;return out;}
      const sel=css.slice(i,open).trim();i=open+1;
      if(sel.startsWith('@media')||sel.startsWith('@supports'))out.push({at:sel,rules:block()});
      else if(sel.startsWith('@')){block();}             // @keyframes, @font-face: skip contents
      else{const end=css.indexOf('}',i);out.push({sel,body:css.slice(i,end)});i=end+1;}
    }
    return out;}
  return block();
}
const HEX=/#[0-9a-fA-F]{3,8}\b/g;
function convertBody(body){
  const decls=body.split(';').map(d=>d.trim()).filter(Boolean),out=[];
  for(const d of decls){const k=d.indexOf(':');if(k<0)continue;const prop=d.slice(0,k).trim(),val=d.slice(k+1).trim();
    if(!HEX.test(val)&&!/\bwhite\b/.test(val)){HEX.lastIndex=0;continue;}HEX.lastIndex=0;
    const role=roleFor(prop);
    out.push(`${prop}:${val.replace(/\bwhite\b/g,'#ffffff').replace(HEX,h=>mapColor(h,role))}`);}
  return out.join(';');
}
function prefix(sel){
  return sel.split(',').map(s=>{s=s.trim();
    if(s===':root'||s==='html')return PREFIX;
    if(s.startsWith(':root'))return PREFIX+s.slice(5);
    if(s.startsWith('html'))return PREFIX+s.slice(4);
    return `${PREFIX} ${s}`;}).join(',');
}
function emit(rules){
  let out='';
  for(const r of rules){
    if(r.at){const inner=emit(r.rules);if(inner)out+=`${r.at}{\n${inner}}\n`;continue;}
    const body=convertBody(r.body);if(body)out+=`${prefix(r.sel)}{${body}}\n`;
  }
  return out;
}
let css=`/* GENERATED by tools/build-dark.cjs — do not edit by hand. */\n${PREFIX}{color-scheme:dark}\n`;
for(const f of SOURCES){const src=fs.readFileSync(path.join(dist,f),'utf8');css+=`/* ${f} */\n`+emit(parse(src));}
// Intentional dark-mode contrast comes last, after the automatic colour mapping.
// Maintain these rules here, never in the generated dist/dark.css.
css+=`/* Lumi: calm deep-plum surfaces (logo colours) and readable recording states. */
${PREFIX}{--bg:#211925;--paper:#2c2232;--ink:#e5ebf5;--muted:#b9acc2;--line:#4b3c53;--green:#d7a8dc;--pale:#3f2f49;--red:#f0b3bc;--amber:#e2cc9d}
${PREFIX} body{background:var(--bg);color:var(--ink)}
${PREFIX} .sidebar,${PREFIX} .topbar{background:#291f2f;border-color:#48394f}
${PREFIX} .card,${PREFIX} .metric,${PREFIX} dialog{background:#2c2232;border-color:#4b3c53}
${PREFIX} .brand strong,${PREFIX} .name-english{color:#e5ebf5}
${PREFIX} .name-chinese,${PREFIX} .student-name small{color:#c3b7cb}
${PREFIX} .btn{background:#34273a;color:#e0d5e5;border-color:#5a4962}
${PREFIX} .btn.primary,${PREFIX} .login-scene #cloud-login .btn.primary{background:#994ea3;border-color:#ae6ab5;color:#fff}
${PREFIX} .btn.primary:hover,${PREFIX} .login-scene #cloud-login .btn.primary:hover{background:#a157a9;border-color:#bf89c3}
${PREFIX} .btn.soft{background:#412e48;color:#e7c1eb;border-color:#644b70}
${PREFIX} .class-pill{background:#312639;color:#c8bbd0;border-color:#52415b}
${PREFIX} .class-pill.active{background:#46324f;color:#efd6f2;border-color:#b684bf;box-shadow:inset 0 -2px #bb86c4}
${PREFIX} .pill-number{background:#3b2d44;color:#d1c2d8;border-color:#5c4b65}
${PREFIX} th{background:#34273a;color:#d1c2d8}
${PREFIX} td{border-color:#48394f}
${PREFIX} .table-wrap tbody tr:nth-child(even){background:#33273a}
${PREFIX} .table-wrap tbody tr:hover{background:#3d2e46}
${PREFIX} .record-table tr[data-student-row]>td:nth-child(2){background:#2c2232}
${PREFIX} .record-table tr[data-student-row]:nth-child(even)>td:nth-child(2){background:#33273a}
${PREFIX} .record-table tr[data-student-row]:focus-within>td{background:#463250}
${PREFIX} .record-table tr[data-student-row]:focus-within>td:nth-child(2){box-shadow:inset 3px 0 #d19dd6,1px 0 #5e4a68}
${PREFIX} input,${PREFIX} select,${PREFIX} textarea,${PREFIX} .record-table .score,${PREFIX} .login-scene #cloud-login input{background:#34273a;color:#e5ebf5;border-color:#63516e}
${PREFIX} input::placeholder,${PREFIX} textarea::placeholder,${PREFIX} .login-scene #cloud-login input::placeholder{color:#b8a9c1}
${PREFIX} .record-table .score:focus{border-color:#dcaae1;box-shadow:0 0 0 3px #bb86c430}
${PREFIX} .record-table .score.score-error{background:#432b34!important;border-color:#cc8795!important}
${PREFIX} .hw-state{background:#34273a;color:#cdbed4;border-color:#5f4d68}
${PREFIX} .hw-state:hover{background:#4a3855;border-color:#bf91c8}
${PREFIX} .hw-state.submitted[aria-pressed=true]{background:#263d35;color:#b1d3c0;border-color:#597867}
${PREFIX} .hw-state.missing[aria-pressed=true],${PREFIX} .exam-buttons .hw-state.absent[aria-pressed=true],${PREFIX} .badge.red{background:#462d37;color:#f0b3bc;border-color:#996875}
${PREFIX} .hw-state.late[aria-pressed=true],${PREFIX} .hw-state.makeup[aria-pressed=true]{background:#3d3629;color:#e2cc9d;border-color:#8a774d}
${PREFIX} .exam-indicator.recorded{color:#b1d3c0}
${PREFIX} .saved[data-state=error],${PREFIX} .saved[data-state=expired],${PREFIX} .saved[data-state=conflict]{color:#f0b3bc}
${PREFIX} .login-form-panel{background:#2c2232}
${PREFIX} .login-scene .login-form-heading h1{color:#e5ebf5}
${PREFIX} .login-form-heading p,${PREFIX} .login-eyebrow,${PREFIX} .login-sync-note{color:#c3b7cb}
${PREFIX} .login-scene #cloud-login label{color:#e0d5e5}
@media(max-width:640px){
${PREFIX} .record-table tr[data-student-row]{background:#2c2232;border-color:#5a4962}
${PREFIX} .record-table tr[data-student-row]:focus-within{background:#43314f;border-color:#d19dd6}
}
${PREFIX} .brand strong,${PREFIX} .login-brand>span,${PREFIX} .login-mobile-brand>span,${PREFIX} .cloud-brand,${PREFIX} .wm-zh{color:#f0a6d0}
${PREFIX} .brand small,${PREFIX} .login-brand small,${PREFIX} .login-mobile-brand small,${PREFIX} .cloud-brand span,${PREFIX} .wm-en{color:#ff7a59}
${PREFIX} .btn.primary,${PREFIX} .login-scene #cloud-login .btn.primary,${PREFIX} .btn.primary:hover,${PREFIX} .login-scene #cloud-login .btn.primary:hover{background:linear-gradient(100deg,#a0307f,#cf3468 55%,#f2573c);border-color:transparent;color:#fff}
${PREFIX} .topbar{background-image:linear-gradient(90deg,#b0478f,#C39BDD 50%,#2cc4bd);background-size:100% 3px;background-position:bottom;background-repeat:no-repeat;border-bottom-color:transparent}
${PREFIX} .nav-item.active{background:#3a2740;color:#f0c6e4;box-shadow:inset 3px 0 #f2c46d}
${PREFIX} .nav-count{background:#173d3c;color:#74e0d8}
${PREFIX} .class-pill.active{background:#3a2740;border-color:#9d7bb0;color:#f3dcf7;box-shadow:inset 0 -3px #f2c46d}
${PREFIX} .btn.soft{background:#173d3c;color:#7fe3dc;border-color:#2a6563}
${PREFIX} .text-link,${PREFIX} #undo-last,${PREFIX} .row-note[open] summary{color:#74e0d8}
${PREFIX} .legend i.school{background:#2cc4bd}
`;
fs.writeFileSync(process.env.DARK_OUT||path.join(dist,'dark.css'),css);
console.log('dark.css',css.length,'bytes,',(css.match(/\n/g)||[]).length,'lines');
