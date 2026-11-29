/* Arbeidsmodus og PDF-import. Bruker R, FORKORTELSER, app, find og owned fra de andre skriptene. */
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
/* Lagrede verdier med feil form forkastes, så de ikke kan stoppe siden */
const obj=v=>v&&typeof v==="object"&&!Array.isArray(v);
const readProgress=()=>Object.fromEntries(Object.entries(Object(read("fm-fremdrift",{}))).filter(([,s])=>obj(s)&&obj(s.parts)&&Array.isArray(s.hist)&&Object.values(s.parts).every(p=>obj(p)&&obj(p.notat)&&obj(p.flagg)&&Array.isArray(p.ledd))));
const okRows=x=>x.fra===undefined?x.til===undefined:Number.isInteger(x.fra)&&Number.isInteger(x.til)&&x.til>=x.fra&&x.til-x.fra<500;
const okText=v=>v===undefined||Array.isArray(v)&&v.every(t=>typeof t==="string");
const readImports=()=>{const v=read("fm-import",[]);return Array.isArray(v)?v.filter(r=>/^egen\d+$/.test(r?.id)&&typeof r.navn==="string"&&okText(r.etter)&&r.deler?.length===1&&["Rad","Omg"].includes(r.deler[0]?.enhet)&&r.deler[0].steg?.every?.(x=>typeof x?.tekst==="string"&&okRows(x)&&okText(x.over))):[]};
let progress=readProgress(), imports=readImports(), prefs={stor:0,venstre:false,...Object(read("fm-valg",{}))};
prefs.stor=[0,1,2].includes(prefs.stor)?prefs.stor:0;
addEventListener("storage",()=>{progress=readProgress();imports=readImports()});
let W=null, wake=null, wakeWanted=false, draft=null, toast="";

const recipe=id=>find(id)||imports.find(r=>r.id===id);
const state=id=>progress[id]||(progress[id]={del:0,parts:{},hist:[],sek:0});
const partState=(s,d,k)=>s.parts[`${d}.${k}`]||(s.parts[`${d}.${k}`]={antall:[],steg:0,rep:0,st:0,ledd:[],notat:{},flagg:{}});
const kopi=(s,d)=>(s.kopi||(s.kopi={}))[d]||0;
let persisted=false;
/* Merker når det sist ble jobbet, og ber nettleseren beholde dataene */
function touched(s){s.sist=Date.now();if(!persisted){persisted=true;navigator.storage?.persist?.().catch(()=>{})}}
/* Første uferdige del og nummer, med det brukeren sist jobbet på først */
function nesteRad(r){
  const s=progress[r.id]; if(!s) return "";
  const order=r.deler.flatMap((p,d)=>Array.from({length:p.kopier},(_,k)=>[d,k]));
  order.sort((a,b)=>((b[0]===s.del&&b[1]===kopi(s,b[0]))?1:0)-((a[0]===s.del&&a[1]===kopi(s,a[0]))?1:0));
  for(const [d,k] of order){
    const p=r.deler[d], a=s.parts[`${d}.${k}`]?.antall||[], i=p.steg.findIndex((x,j)=>(a[j]||0)<rows(x));
    if(i>=0){const st=p.steg[i];return `${p.navn}${p.kopier>1?" nr. "+(k+1):""}, ${st.fra?p.enhet.toLowerCase()+" "+(st.fra+(a[i]||0)):"trinn "+(i+1)}`}
  }
  return "ferdig";
}
const rows=st=>st.til?st.til-st.fra+1:1;
const label=(p,st)=>st.fra?`${p.enhet} ${st.fra}${st.til>st.fra?"–"+st.til:""}`:"Trinn";
const target=(st,rad)=>typeof st.m==="function"?st.m((st.fra||1)+rad):st.m;
const total=p=>p.steg.reduce((a,s)=>a+rows(s),0);
const done=(p,ps)=>p.steg.reduce((a,s,i)=>a+Math.min(rows(s),ps.antall?.[i]||0),0);
/* Antall avkryssede rader per trinn er fasiten for begge visningene. «Her er jeg» er første trinn som ikke er ferdig. */
function sync(p,ps){
  ps.antall||(ps.antall=[]);
  const i=p.steg.findIndex((s,j)=>(ps.antall[j]||0)<rows(s));
  if(i!==ps.steg) {ps.rep=0;ps.st=0;ps.ledd=[]}
  ps.steg=i<0?p.steg.length:i; ps.rad=i<0?0:ps.antall[i]||0; return ps;
}

function percent(r){
  const s=progress[r.id]; if(!s) return 0;
  let a=0,b=0;
  r.deler.forEach((p,d)=>{for(let k=0;k<p.kopier;k++){b+=total(p);const ps=s.parts[`${d}.${k}`];if(ps)a+=done(p,ps)}});
  return Math.round(100*a/b);
}
const forklar=t=>esc(t).replace(/(^|[\s*(])(lm|fm|hst|st|kjm|m|omg|øk|fell)(?=$|[\s*).,:])/g,(_,a,w)=>`${a}<abbr data-ord="${w}">${w}</abbr>`);
/* Deler instruksen i ledd ved komma og punktum, så hvert ledd kan hukes av */
const ledd=t=>(t.match(/.+?(?:[,:](?=\s)|\.(?=\s+[A-ZÆØÅ*])|$)\s*/g)||[t]).map(x=>x.trim()).filter(Boolean);

function current(){
  const r=W, s=state(r.id), d=Math.min(s.del,r.deler.length-1), p=r.deler[d], k=kopi(s,d), ps=sync(p,partState(s,d,k));
  return {r,s,d,p,k,ps,st:p.steg[ps.steg]};
}
function snapshot(s){const {hist,sek,...rest}=s;s.hist.push(JSON.stringify(rest));if(s.hist.length>50)s.hist.shift()}
function clearRow(ps){ps.rep=0;ps.st=0;ps.ledd=[]}

function act(name,arg){
  const {s,d,p,k,ps,st}=current();
  if(name==="angre"){const last=s.hist.pop();if(last){const {hist,sek,...rest}=s,keep={hist,sek};Object.keys(s).forEach(x=>delete s[x]);const now=JSON.parse(JSON.stringify(rest));Object.assign(s,JSON.parse(last),keep);
    /* Angre gjelder tellingen. Notater og merker beholdes. */
    for(const [key,old] of Object.entries(now.parts||{})){const p=s.parts[key]||(s.parts[key]={...old,antall:[],rep:0,st:0,ledd:[]});p.notat=old.notat;p.flagg=old.flagg}}}
  else if(name==="neste"&&st){
    snapshot(s); toast="";
    const m=target(st,ps.rad);
    if(m&&ps.st&&ps.st!==m) toast=`Du telte ${ps.st}, men oppskriften sier ${m}. Trykk Angre hvis du vil telle på nytt.`;
    ps.antall[ps.steg]=ps.rad+1;
    clearRow(ps); touched(s);
  }
  else if(name==="hopp"&&+arg!==ps.steg){snapshot(s);ps.antall=p.steg.map((x,i)=>i<+arg?rows(x):0);clearRow(ps)}
  else if(name==="neste-del"){const [i,c]=arg.split(".").map(Number);s.del=i;(s.kopi||(s.kopi={}))[i]=c;toast=""}
  else if(name==="del"){s.del=+arg;toast=""}
  else if(name==="kopi"){s.kopi[d]=+arg;toast=""}
  else if(name==="rep"){snapshot(s);ps.rep=Math.max(0,Math.min(st.rep,ps.rep+ +arg))}
  else if(name==="st"){snapshot(s);ps.st=Math.max(0,ps.st+ +arg)}
  else if(name==="ledd"){snapshot(s);const i=+arg;ps.ledd=ps.ledd.includes(i)?ps.ledd.filter(x=>x!==i):[...ps.ledd,i]}
  else if(name==="flagg"){ps.flagg[ps.steg]=!ps.flagg[ps.steg]}
  else if(name==="stor"){prefs.stor=(prefs.stor+1)%3;write("fm-valg",prefs)}
  else if(name==="venstre"){prefs.venstre=!prefs.venstre;write("fm-valg",prefs)}
  else if(name==="vaken"){toggleWake();return}
  (s.kopi||(s.kopi={}));
  if(!write("fm-fremdrift",progress)) toast="Kunne ikke lagre fremdriften i denne nettleseren."; work();
}

async function lockScreen(){
  try{const lock=await navigator.wakeLock.request("screen");if(!wakeWanted||!(W||A)||wake){lock.release();return}wake=lock;wake.addEventListener("release",()=>{wake=null;refresh()})}
  catch{wake=null;wakeWanted=false;toast="Nettleseren tillot ikke å holde skjermen våken. Øk tiden for automatisk lås i innstillingene."}
  refresh();
}
const refresh=()=>{if(W)work();else if(A){updateTools();if(toast)say(toast)}};
function toggleWake(){
  wakeWanted=!wakeWanted;
  if(wakeWanted) lockScreen(); else {wake?.release();wake=null;refresh()}
}
document.addEventListener("visibilitychange",()=>{if((W||A)&&wakeWanted&&!wake&&document.visibilityState==="visible")lockScreen()});
setInterval(()=>{if((W||A)&&document.visibilityState==="visible"){const s=state((W||A).id);s.sek+=10;write("fm-fremdrift",progress);const el=document.getElementById("tid");if(el)el.textContent=tid(s.sek)}},10000);
const tid=sek=>sek<3600?`${Math.floor(sek/60)} min`:`${Math.floor(sek/3600)} t ${Math.floor(sek%3600/60)} min`;

let keyboard=false, settingsOpen=false;
document.addEventListener("toggle",e=>{if(e.target.id==="innst")settingsOpen=e.target.open;if(e.target.id==="figur"&&!!prefs.figur!==e.target.open){prefs.figur=e.target.open;write("fm-valg",prefs)}},true);
addEventListener("pointerdown",()=>keyboard=false,true);addEventListener("keydown",()=>keyboard=true,true);
function work(){
  const {r,s,d,p,k,ps,st}=current(), n=total(p), a=done(p,ps);
  const active=document.activeElement?.dataset, again=active?.w?`[data-w="${active.w}"]${active.a!==undefined?`[data-a="${active.a}"]`:""}`:null;
  let now;
  if(!st){
    let open=null;
    r.deler.some((x,i)=>Array.from({length:x.kopier},(_,c)=>c).some(c=>done(x,partState(s,i,c))<total(x)&&(open={i,c,x})));
    now=`<h2>${esc(p.navn)}${p.kopier>1?` ${k+1}`:""} er ferdig</h2>
    ${!open?`<p>Hele oppskriften er ferdig. Godt jobbet!</p>`:`<button class="big" data-w="neste-del" data-a="${open.i}.${open.c}">Gå til ${esc(open.x.navn)}${open.x.kopier>1?` nummer ${open.c+1}`:""}</button>`}
    <div class="tools"><button data-w="angre">Angre</button></div>`;
  }else{
    const m=target(st,ps.rad), nr=st.fra?st.fra+ps.rad:null, many=rows(st)>1, hint=st.p?.[nr];
    now=`<div class="where"><strong>${nr?`${p.enhet} ${nr}`:`Trinn ${ps.steg+1}`}</strong>${many?`<span>${ps.rad+1} av ${rows(st)} like</span>`:""}${st.farge?`<span class="chip">Garn: ${esc(st.farge)}</span>`:""}</div>
    <p class="instr">${ledd(st.tekst).map((t,i)=>`<span class="led${ps.ledd.includes(i)?" on":""}" role="button" tabindex="0" aria-pressed="${ps.ledd.includes(i)}" data-w="ledd" data-a="${i}">${forklar(t)}</span>`).join(" ")}</p>
    <p class="ord" id="ord" aria-live="polite">Trykk på et ledd når det er gjort. Trykk på en understreket forkortelse for forklaring.</p>
    ${hint?`<p class="hint"><strong>Husk:</strong> ${esc(hint)}</p>`:""}
    ${r.id==="grytelapp"&&d===0&&nr?radStripe(nr):""}
    ${r.importert?"":`<details id="figur"${prefs.figur?" open":""}><summary>Vis figur: ${diagram(r,antallFor(r,s))[0]}</summary><figure class="diagram">${diagram(r,antallFor(r,s))[1]}</figure></details>`}
    <div class="counters">
      ${st.rep?`<div class="counter"><span>Gjentakelser</span><output>${ps.rep}<small> av ${st.rep}</small></output><div><button data-w="rep" data-a="-1" aria-label="En gjentakelse mindre">−</button><button data-w="rep" data-a="1" aria-label="En gjentakelse til">+1</button></div></div>`:""}
      <div class="counter${m&&ps.st===m?" ok":m&&ps.st>m?" over":""}"><span>${st.enhetM?"Buer":"Masker"}</span><output>${ps.st}${m?`<small> av ${m}</small>`:""}</output><div><button data-w="st" data-a="-1" aria-label="Trekk fra 1">−</button><button data-w="st" data-a="1">+1</button><button data-w="st" data-a="5">+5</button></div></div>
    </div>
    <button class="big" data-w="neste">${st.fra?`Ferdig med ${p.enhet.toLowerCase()} ${nr}`:"Ferdig med trinnet"}</button>
    <div class="tools"><button data-w="angre"${s.hist.length?"":" disabled"}>Angre</button><button data-w="flagg" aria-pressed="${!!ps.flagg[ps.steg]}">${ps.flagg[ps.steg]?"Merket":"Merk trinnet"}</button></div>
    <label class="notat">Notat til trinnet<textarea id="notat" rows="2">${esc(ps.notat[ps.steg]||"")}</textarea></label>`;
  }
  const valg=(r.deler.length>1?r.deler.map((x,i)=>`<button data-w="del" data-a="${i}" aria-pressed="${i===d}">${esc(x.navn)}</button>`).join(""):"")+(p.kopier>1?Array.from({length:p.kopier},(_,i)=>`<button data-w="kopi" data-a="${i}" aria-pressed="${i===k}">Nr. ${i+1}</button>`).join(""):"");
  app.innerHTML=`<div class="work trinn size${prefs.stor}${prefs.venstre?" lefty":""}">
    <div class="workhead"><a class="switch" href="#${r.importert?"importer":"oppskrift-"+r.id}">← Tilbake</a><div class="tittel">${r.importert?"":`<div class="mini">${art(r)}</div>`}<h1>${esc(r.navn)}</h1></div><a class="switch" href="#hekle-${r.id}">Hele arket</a></div>
    <details id="innst"${settingsOpen?" open":""}><summary><span>Innstillinger · tid brukt <span id="tid">${tid(s.sek)}</span></span></summary><div class="toolbar"><button data-w="vaken" aria-pressed="${!!wake}">${wake?"Skjermen holdes våken":"Hold skjermen våken"}</button><button data-w="stor">Tekststørrelse ${prefs.stor+1}/3</button><button data-w="venstre" aria-pressed="${prefs.venstre}">Venstrehendt oppsett</button></div>
    <p class="ord">Tastatur eller pedal: mellomrom, pil høyre eller Page Down = ferdig rad. Pil venstre eller Page Up = angre. Pil opp = +1 maske.</p></details>
    ${valg?`<div class="toolbar">${valg}</div>`:""}
    <progress max="${n}" value="${a}" aria-label="Fremdrift i denne delen"></progress><p class="ord">${a} av ${n} ${p.steg.some(x=>x.fra)?"rader og trinn":"trinn"} i denne delen</p>
    ${toast?`<p class="hint" role="alert">${esc(toast)}</p>`:""}
    <div class="split"><section class="now">${now}</section>
    <ol class="list">${p.steg.map((x,i)=>`<li><button data-w="hopp" data-a="${i}" class="${i<ps.steg?"done":i===ps.steg?"cur":""}"${i===ps.steg?' aria-current="step"':""}><b>${label(p,x)}${ps.flagg[i]?" · merket":""}${ps.notat[i]?" · notat":""}</b>${esc(x.tekst)}</button></li>`).join("")}</ol></div>
  </div>`;
  if(again&&keyboard) app.querySelector(again)?.focus({preventScroll:true});
  const list=app.querySelector(".list"), cur=list.querySelector(".cur");
  if(cur&&list.scrollHeight>list.clientHeight) list.scrollTop=cur.closest("li").offsetTop-60;
}
function openWork(id){
  const r=recipe(id);
  if(!r||(!r.importert&&!owned.includes(id))) return false;
  if(W?.id!==id) toast="";
  W=r; state(id).kopi||(state(id).kopi={}); state(id).vis="trinn"; work(); return true;
}
function closeWork(){W=null;wakeWanted=false;wake?.release();wake=null}

/* ---------- PDF-import ---------- */
const PDFJS="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/";
const script=src=>new Promise((ok,no)=>{const el=document.createElement("script");el.src=src;el.onload=ok;el.onerror=()=>{el.remove();no(new Error("Fikk ikke lastet PDF-leseren. Sjekk nettforbindelsen."))};document.head.append(el)});
/* Selve PDF-filene ligger i IndexedDB. De forlater aldri nettleseren. */
function files(mode,run){
  return new Promise((ok,no)=>{
    const open=indexedDB.open("fm-pdf",1);
    open.onupgradeneeded=()=>open.result.createObjectStore("filer");
    open.onerror=()=>no(open.error);
    open.onsuccess=()=>{const db=open.result,tx=db.transaction("filer",mode),req=run(tx.objectStore("filer"));tx.oncomplete=()=>{db.close();ok(req.result)};tx.onerror=tx.onabort=()=>{db.close();no(tx.error)}};
  });
}
async function loadPdf(buffer){
  if(!window.pdfjsLib){await script(PDFJS+"pdf.min.js")}
  if(!window.pdfjsWorker){await script(PDFJS+"pdf.worker.min.js")}
  return pdfjsLib.getDocument({data:buffer.slice(0),isEvalSupported:false}).promise;
}
async function pdfText(buffer){
  const doc=await loadPdf(buffer), lines=[];
  for(let i=1;i<=doc.numPages;i++){
    const items=(await (await doc.getPage(i)).getTextContent()).items.filter(t=>t.str.trim());
    const ys=[];
    items.forEach(t=>{const y=t.transform[5];let row=ys.find(q=>Math.abs(q.y-y)<3);if(!row)ys.push(row={y,i:[]});row.i.push(t)});
    ys.sort((a,b)=>b.y-a.y).forEach(row=>lines.push(row.i.sort((a,b)=>a.transform[4]-b.transform[4]).map(t=>t.str).join(" ").replace(/\s+/g," ").trim()));
  }
  return lines;
}
/* Nytt trinn ved «Rad 3», «Omg 2–4», «Round 5», «1.» osv. Andre linjer henger på trinnet over. */
const START=/^(rad|omg(ang)?|runde|row|rnd|round|r)\.?\s*\d+|^\d+[.)]\s/i;
function suggest(lines){
  const out=[]; let open=false;
  for(const l of lines){
    if(START.test(l)){out.push(l);open=true}
    else if(open&&!/[.!)]$/.test(out[out.length-1])) out[out.length-1]+=" "+l;
    else {out.push(l);open=false}
  }
  return out;
}
/* «Rad 2–10» blir ni ruter. Linjer uten radnummer blir mellomtekst, med mindre ingen linjer har nummer. */
const NUMMER=/^(rad|omg(?:ang)?|runde|row|rnd|round|r)\.?\s*(\d{1,4})(?:\s*[-–]\s*(\d{1,4}))?\s*[:.)]?\s*/i;
function parseLines(lines,all){
  const numbered=lines.some(l=>NUMMER.test(l)), steg=[]; let over=[], omg=0, rad=0;
  for(const l of lines){
    const m=l.match(NUMMER);
    if(m){
      const fra=+m[2], til=+(m[3]||m[2]);
      /^(omg|runde|rnd|round)/i.test(m[1])?omg++:rad++;
      const x=til>=fra&&til-fra<500?{tekst:l.slice(m[0].length)||l,fra,til}:{tekst:l};
      if(over.length)x.over=over; over=[]; steg.push(x);
    }else if(all||!numbered){const x={tekst:l};if(over.length)x.over=over;over=[];steg.push(x)}
    else over.push(l);
  }
  return {steg,etter:over,enhet:omg>rad?"Omg":"Rad"};
}
function importView(){
  if(draft?.valg) return `<div class="narrow"><h2>Hvordan vil du hekle etter «${esc(draft.navn)}»?</h2>
    <div class="choice"><button data-imp="original"><strong>Originalsidene</strong>PDF-en slik den ser ut, med blyant, tusj og viskelær. Ingenting tolkes, så ingenting kan bli feil. Virker også med skannede sider og diagrammer.</button>
    <button data-imp="tolk"><strong>Tolket ark</strong>Teksten gjøres om til trinn med avkryssing og «én rad om gangen». Du må se over tolkningen først. Originalsidene beholdes.</button></div>
    <p id="imp-feil" role="alert"></p><p><button class="link" data-imp="avbryt">Avbryt</button></p></div>`;
  if(draft) return `<div class="import"><h2>Sjekk tolkningen</h2>
    <p class="note">Ett trinn per linje. Rett feil, slett linjer som ikke er trinn, og del opp linjer som har blitt slått sammen.</p>
    <label>Navn<input id="imp-navn" value="${esc(draft.navn)}"></label>
    <div class="two"><label>Trinn<textarea id="imp-steg" rows="18">${esc(draft.steg)}</textarea></label><label>Teksten slik den ble lest<textarea rows="18" readonly>${esc(draft.raw)}</textarea></label></div>
    <label class="check"><input type="checkbox" id="imp-alle"> Gi også linjer uten radnummer en egen avkryssingsrute</label>
    <p id="imp-feil" role="alert"></p>
    <div class="actions"><button class="btn" data-imp="lagre">Lagre og start hekling</button><button class="btn ghost" data-imp="avbryt">Avbryt</button></div></div>`;
  return `<div class="narrow"><h2>Mine egne oppskrifter</h2>
    <p class="note">PDF-en blir i nettleseren og lastes ikke opp. Du velger om du vil tegne på originalsidene eller få teksten tolket til et ark. Egne oppskrifter får ikke fasit og påminnelser slik våre har.</p>
    <label class="file">Velg en PDF<input type="file" id="imp-fil" accept="application/pdf,.pdf"></label>
    <p><button class="link" data-imp="lim">Eller lim inn tekst selv</button></p>
    <p id="imp-feil" role="alert"></p>
    ${imports.map(r=>`<div class="row"><div><strong>${esc(r.navn)}</strong><br>${r.tolket!==false?`<span class="ord">${percent(r)} % ferdig</span> `:""}<button class="link" data-imp="slett" data-a="${r.id}">Slett</button></div><div class="actions">${r.pdf?`<a class="btn ghost" href="#pdf-${r.id}">Originalsider</a>`:""}${r.tolket!==false?`<a class="btn ghost" href="#hekle-${r.id}">Tolket ark</a>`:""}</div></div>`).join("")}</div>`;
}
const redraw=()=>{app.innerHTML=importView()};

document.addEventListener("click",e=>{
  const word=e.target.closest("abbr[data-ord]");
  if(word){e.stopPropagation();(document.getElementById("ord")&&W?document.getElementById("ord"):document.getElementById("ark-melding")).textContent=`${word.dataset.ord} = ${FORKORTELSER[word.dataset.ord]}`;return}
  const w=e.target.closest("[data-w]");
  if(w&&W){act(w.dataset.w,w.dataset.a);return}
  const i=e.target.closest("[data-imp]"); if(!i) return;
  const what=i.dataset.imp;
  if(what==="original"){saveImport([{tekst:"Originalsidene"}],false);return}
  if(what==="tolk"){interpret();return}
  if(what==="lim"){draft={navn:"Min oppskrift",steg:"",raw:""};redraw()}
  else if(what==="avbryt"){draft=null;redraw()}
  else if(what==="slett"){
    if(i.textContent!=="Trykk igjen for å slette"){i.textContent="Trykk igjen for å slette";return}
    imports=imports.filter(r=>r.id!==i.dataset.a);delete progress[i.dataset.a];write("fm-import",imports);write("fm-fremdrift",progress);delete strokes[i.dataset.a];write("fm-strok",strokes);files("readwrite",s=>s.delete(i.dataset.a)).catch(()=>{});redraw();
  }
  else if(what==="lagre"){
    const steg=document.getElementById("imp-steg").value.split("\n").map(x=>x.trim()).filter(Boolean);
    const msg=document.getElementById("imp-feil");
    if(!steg.length){msg.textContent="Skriv minst ett trinn.";return}
    draft.navn=document.getElementById("imp-navn").value.trim()||"Min oppskrift";
    const parsed=parseLines(steg,document.getElementById("imp-alle").checked);
    saveImport(parsed.steg,true,parsed.etter,parsed.enhet);
  }
});
async function saveImport(steg,tolket,etter=[],enhet="Rad"){
  const d=draft; if(!d||d.lagrer) return; d.lagrer=true;
  const old=imports.find(r=>r.id===d.id), id=old?.id||"egen"+Date.now();
  let pdf=!!old?.pdf;
  if(d.buffer&&!pdf){
    try{await files("readwrite",s=>s.put(d.buffer,id));pdf=true}
    catch{
      if(!tolket){d.lagrer=false;document.getElementById("imp-feil").textContent="Kunne ikke lagre PDF-en i denne nettleseren.";return}
      toast="Kunne ikke lagre PDF-en, så originalsidene er ikke tilgjengelige.";
    }
  }
  const r={id,importert:true,pdf,tolket,navn:d.navn,etter,deler:[{navn:"Oppskriften",enhet,kopier:1,steg}]};
  if(old){delete progress[id];write("fm-fremdrift",progress)}
  imports=old?imports.map(x=>x.id===id?r:x):[...imports,r];
  if(!write("fm-import",imports)) toast="Kunne ikke lagre i denne nettleseren. Oppskriften forsvinner når siden lukkes.";
  draft=null;location.hash=(tolket?"hekle-":"pdf-")+id;
}
async function interpret(){
  const d=draft, msg=document.getElementById("imp-feil");
  msg.textContent="Leser PDF …";
  try{
    const lines=await pdfText(d.buffer);
    if(!lines.length) throw new Error("Fant ingen tekst. PDF-en er trolig skannet. Velg originalsidene i stedet.");
    if(draft!==d) return;
    draft={id:d.id,buffer:d.buffer,navn:d.navn,steg:suggest(lines).join("\n"),raw:lines.join("\n")};
    if(location.hash==="#importer") redraw();
  }catch(err){msg.textContent=err.message||"Kunne ikke lese filen."}
}
document.addEventListener("change",async e=>{
  if(e.target.id!=="imp-fil"||!e.target.files[0]) return;
  const file=e.target.files[0], msg=document.getElementById("imp-feil");
  e.target.value="";
  try{
    draft={valg:true,navn:file.name.replace(/\.pdf$/i,""),buffer:await file.arrayBuffer()};
    if(location.hash==="#importer") redraw();
  }catch{msg.textContent="Kunne ikke lese filen."}
});
document.addEventListener("input",e=>{
  if(draft&&e.target.id==="imp-navn") draft.navn=e.target.value;
  if(draft&&e.target.id==="imp-steg") draft.steg=e.target.value;
  if(e.target.id==="notat"&&W){const {ps}=current();ps.notat[ps.steg]=e.target.value;write("fm-fremdrift",progress)}
});
document.addEventListener("keydown",e=>{
  if(!W||e.metaKey||e.ctrlKey||e.altKey||e.target.closest("input,textarea")) return;
  if((e.key===" "||e.key==="Enter")&&e.target.closest(".led")){e.preventDefault();act("ledd",e.target.closest(".led").dataset.a);return}
  if(e.key===" "&&e.target.closest("button,a")) return;
  const map={" ":["neste"],ArrowRight:["neste"],PageDown:["neste"],ArrowLeft:["angre"],PageUp:["angre"],ArrowUp:["st",1]};
  const m=map[e.key]; if(!m||!current().st&&m[0]!=="angre") return;
  e.preventDefault(); if(!e.repeat) act(...m);
});
