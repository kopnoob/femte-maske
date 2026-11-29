/* Arkvisning: hele oppskriften på ett ark, med avkryssing, blyant, markeringstusj og viskelær.
   Arket har fast bredde og skaleres, så linjene brytes likt og strekene blir liggende riktig.
   Hver strek er festet til linjen den startet på. */
/* Bare streker med riktig form tas med, også fra en innhentet kopi */
const readStrokes=()=>Object.fromEntries(Object.entries(Object(read("fm-strok",{}))).map(([id,l])=>[id,(Array.isArray(l)?l:[]).filter(s=>/^[a-z0-9.-]+$/.test(s?.linje)&&["blyant","tusj"].includes(s.t)&&Array.isArray(s.p)&&s.p.length&&s.p.every(q=>Array.isArray(q)&&q.every(Number.isFinite)))]));
let strokes=readStrokes(), pen={mode:"bla",hist:[]}, A=null, drawing=null;
const strokesFor=id=>Array.isArray(strokes[id])?strokes[id]:(strokes[id]=[]);
const saveStrokes=()=>{if(!write("fm-strok",strokes))say("Kunne ikke lagre tegningen i denne nettleseren.")};
let sayTimer;
const say=t=>{const el=document.getElementById("ark-melding");if(!el)return;el.textContent=t;clearTimeout(sayTimer);sayTimer=setTimeout(()=>el.textContent="",6000)};
const erProve=r=>!r.importert&&!owned.includes(r.id);
const antallFor=(r,s)=>d=>{const a=partState(s,d,kopi(s,d)).antall;return Array.from({length:r.deler[d].steg.length},(_,i)=>a[i]||0)};

function sheetView(r){
  const s=state(r.id), prove=erProve(r);
  const line=(key,html)=>`<li data-linje="${key}">${html}<svg class="ink" aria-hidden="true"></svg></li>`;
  const parts=(prove?r.deler.slice(0,1):r.deler).map((p,d)=>{
    const steps=(prove?p.steg.slice(0,r.smak||2):p.steg).map((st,i)=>{
      const boxes=Array.from({length:p.kopier},(_,k)=>{
        const n=partState(s,d,k).antall[i]||0;
        return `<span class="boxes">${p.kopier>1?`<em>Nr. ${k+1}</em>`:""}${Array.from({length:rows(st)},(_,j)=>`<button class="box${j<n?" on":""}" data-box="${d}.${k}.${i}.${j}" aria-pressed="${j<n}" aria-label="${label(p,st)}, ${st.fra?st.fra+j:i+1}">${st.fra?st.fra+j:""}</button>`).join("")}</span>`;
      }).join("");
      const m=typeof st.m==="number"?` (${st.m}${st.enhetM?" "+st.enhetM:""})`:typeof st.m==="function"?` (6 flere for hver rad: rad 10 = ${st.m(10)}, rad 40 = ${st.m(40)})`:"";
      const hints=st.p?Object.entries(st.p).map(([n,t])=>`<small>${p.enhet} ${n}: ${esc(t)}</small>`).join(""):"";
      const notes=Array.from({length:p.kopier},(_,k)=>partState(s,d,k).notat[i]).filter(Boolean).map(t=>`<small class="eget">Mitt notat: ${esc(t)}</small>`).join("");
      const before=st.over?st.over.map(t=>`<p class="mellom">${esc(t)}</p>`).join(""):"";
      return line(`${d}.${i}`,`${before}<p>${st.fra?`<b>${label(p,st)}:</b> `:""}${st.farge&&st.fra?esc(st.farge)+". ":""}${forklar(st.tekst)}${m}</p>${hints}${notes}${boxes}`);
    }).join("");
    return `<h3>${esc(p.navn)}${p.kopier>1?` (hekle ${p.kopier} like)`:""}</h3><ol>${steps}</ol>`;
  }).join("");
  const info=r.importert?"":`<p>Garn: ${esc(r.garn)}<br>Heklenål: ${esc(r.nal)} · Mål: ${esc(r.mal)}<br>Annet: ${esc(r.annet)}</p><p class="ord">${FORK}</p>`;
  const motiv=r.importert?"":`<ol>${line("bilde",`<figure class="motiv">${art(r)}${r.bilde?"":"<figcaption>Illustrasjon. Foto av ferdig arbeid kommer.</figcaption>"}</figure>`)}</ol>`;
  const dia=r.importert||prove?null:diagram(r,antallFor(r,s));
  const nr=dia&&r.deler[0].kopier>1?` Markøren viser nr. ${kopi(s,0)+1}.`:"";
  const tegning=dia?`<h3>${dia[0]}</h3><ol>${line("diagram",`<figure class="diagram">${dia[1]}<figcaption>${dia[2]}${nr}</figcaption></figure>`)}</ol>`:"";
  const after=r.etter?r.etter.map(t=>`<p class="mellom">${esc(t)}</p>`).join(""):"";
  const end=prove?`<div class="lockbox"><strong>Dette er en smakebit. Resten av oppskriften, tegningen og «én rad om gangen» får du når du kjøper. Det du har krysset av og tegnet, følger med.</strong>${buyBtn(r,cart.includes(r.id))}</div>`
    :`${after}<ol>${line("notat",`<p class="ord">Plass til egne notater</p><div class="space"></div>`)}</ol>`;
  return `<div class="paper"><h2>${esc(r.navn)}</h2>${motiv}${info}${tegning}${parts}${end}</div>`;
}

const TOOLS=[["bla","Bla"],["blyant","Blyant"],["tusj","Tusj"],["visk","Viskelær"]];
let original=false, pages={};
const fingerDraws=()=>prefs.finger!==false;
function openSheet(id,asPdf=false){
  const r=recipe(id);
  if(!r||(asPdf?!r.pdf:r.tolket===false)) return false;
  const fresh=A?.id!==id||original!==asPdf;
  if(fresh){pen={mode:"bla",hist:[]};toast=""}
  A=r; original=asPdf; state(id).vis=asPdf?"pdf":"hekle"; drawSheet();
  /* Etter at render() har rullet til toppen: gå til neste uavkryssede rute hvis arbeidet er påbegynt */
  if(fresh&&!asPdf&&percent(r)>0) requestAnimationFrame(()=>requestAnimationFrame(()=>gotoNext()));
  return true;
}
function nextBox(){
  const s=state(A.id);
  return app.querySelector(`.box:not(.on)[data-box^="${s.del}.${kopi(s,s.del)}."]`)||app.querySelector(".box:not(.on)");
}
function gotoNext(){
  const b=A&&nextBox();
  if(b) scrollTo(0,b.getBoundingClientRect().top+scrollY-innerHeight*.45);
  else if(A) say("Alle rutene er krysset av.");
}
/* Sidene tegnes én gang og gjenbrukes. Grensen på 20 sider sparer minnet på iPad. */
async function renderPages(id){
  if(pages[id]) return pages[id];
  const data=await files("readonly",s=>s.get(id));
  if(!data) throw new Error("Fant ikke PDF-en i denne nettleseren. Legg den inn på nytt.");
  const doc=await loadPdf(data), out=[];
  for(let i=1;i<=Math.min(doc.numPages,20);i++){
    const page=await doc.getPage(i), view=page.getViewport({scale:1200/page.getViewport({scale:1}).width});
    const canvas=document.createElement("canvas");
    canvas.width=view.width;canvas.height=view.height;
    canvas.setAttribute("role","img");canvas.setAttribute("aria-label",`Side ${i}`);
    await page.render({canvasContext:canvas.getContext("2d"),viewport:view}).promise;
    out.push(canvas);
  }
  out.cut=doc.numPages>20;
  pages={[id]:out}; return out;
}
async function showPages(){
  const id=A.id, list=app.querySelector(".paper.pdf ol");
  try{
    const out=await renderPages(id);
    if(!list.isConnected) return;
    list.textContent="";
    out.forEach((canvas,i)=>{
      const li=document.createElement("li");li.dataset.linje="side-"+(i+1);
      const ink=document.createElementNS(NS,"svg");ink.setAttribute("class","ink");
      li.append(canvas,ink);list.append(li);
    });
    if(out.cut) say("Bare de 20 første sidene vises.");
    fit(); paint();
  }catch(err){if(list.isConnected) list.textContent=err.message||"Kunne ikke vise PDF-en."}
}
function drawSheet(){
  const y=scrollY, prove=erProve(A);
  const views=original
    ?(A.tolket!==false?`<a class="switch" href="#hekle-${A.id}">Tolket ark</a>`:`<button data-pen="lag-ark">Lag tolket ark</button>`)
    :`${A.pdf?`<a class="switch" href="#pdf-${A.id}">Originalsidene</a>`:""}${prove?"":`<a class="switch" href="#trinn-${A.id}">Én rad om gangen</a>`}`;
  app.innerHTML=`<div class="work">
    <div class="workhead"><a class="switch" href="#${A.importert?"importer":"oppskrift-"+A.id}">← Tilbake</a><div class="toolbar">${views}<button data-pen="vaken">Hold skjermen våken</button>${prove?"":`<button data-pen="skriv">Skriv ut rent</button>${original?"":`<button data-pen="skriv-merker">Skriv ut med kryss</button>`}`}<button data-pen="finger">Tegn med finger</button></div></div>
    <div class="pencils"><div class="pens" role="toolbar" aria-label="Tegneverktøy">${TOOLS.map(([k,n])=>`<button data-pen="${k}">${n}</button>`).join("")}<button data-pen="angre">Angre</button>${original?"":`<button data-pen="her">Her er jeg</button>`}</div>
    <p class="ord" id="ark-melding" role="status">${toast?esc(toast):""}</p></div>
    <div class="arkwrap">${original?`<div class="paper pdf"><ol><li>Henter sidene …</li></ol></div>`:sheetView(A)}</div></div>`;
  updateTools(); fit(); paint(); scrollTo(0,y);
  app.querySelector(".motiv img")?.addEventListener("load",fit);
  if(original) showPages().then(()=>scrollTo(0,y));
}
/* Verktøybytte og angring bygger ikke arket på nytt, så rullingen blir stående */
function updateTools(){
  const wrap=app.querySelector(".arkwrap"); if(!wrap) return;
  wrap.className=`arkwrap ${pen.mode}${fingerDraws()?" finger":""}`;
  const pressed={vaken:!!wake,finger:fingerDraws()};
  TOOLS.forEach(([k])=>pressed[k]=pen.mode===k);
  for(const [k,v] of Object.entries(pressed)) app.querySelector(`[data-pen="${k}"]`)?.setAttribute("aria-pressed",v);
  const undo=app.querySelector('[data-pen="angre"]'); if(undo) undo.disabled=!pen.hist.length;
  if(!original) nextBox()?.classList.add("neste");
}
function fit(){
  const wrap=app.querySelector(".arkwrap"); if(!wrap) return;
  /* transform i stedet for zoom: målene fra getBoundingClientRect blir like i alle nettlesere */
  const paper=wrap.firstElementChild, f=Math.min(1.35,wrap.clientWidth/700);
  paper.style.transform=`scale(${f})`;
  paper.style.marginLeft=Math.max(0,(wrap.clientWidth-700*f)/2)+"px";
  wrap.style.height=paper.offsetHeight*f+"px";
}
addEventListener("resize",fit);
document.fonts?.ready.then(fit);
document.fonts?.addEventListener("loadingdone",fit);
addEventListener("storage",()=>strokes=readStrokes());
addEventListener("afterprint",()=>app.querySelector(".paper")?.classList.remove("med-merker"));
const NS="http://www.w3.org/2000/svg";
function paint(){
  const lines={};
  app.querySelectorAll("[data-linje]").forEach(li=>{lines[li.dataset.linje]=li.querySelector(".ink");lines[li.dataset.linje].textContent=""});
  strokesFor(A.id).forEach(s=>lines[s.linje]?.append(path(s)));
}
function path(s){
  const el=document.createElementNS(NS,"polyline");
  el.setAttribute("points",s.p.map(q=>q.join(",")).join(" "));
  el.setAttribute("class",s.t);
  return el;
}
/* Punkt i linjens egne koordinater, uavhengig av skalering */
function local(li,e){const b=li.getBoundingClientRect(),f=li.offsetWidth/b.width;return [Math.round((e.clientX-b.left)*f*10)/10,Math.round((e.clientY-b.top)*f*10)/10]}
function erase(e){
  const list=strokesFor(A.id);
  for(let i=list.length-1;i>=0;i--){
    const s=list[i], li=app.querySelector(`[data-linje="${s.linje}"]`); if(!li) continue;
    const [x,y]=local(li,e);
    const hit=s.p.some((q,j)=>{const a=s.p[j-1]||q,dx=q[0]-a[0],dy=q[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1)));return Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy)<12});
    if(hit){pen.hist.push({visket:s,i});list.splice(i,1);saveStrokes();paint();updateTools()}
  }
}
/* Apple Pencil tegner alltid. Fingeren tegner bare når «Tegn med finger» er på. */
app.addEventListener("pointerdown",e=>{
  if(!A||!e.isPrimary||!e.target.closest(".paper")||e.target.closest("button,a")) return;
  const isPen=e.pointerType==="pen";
  if(isPen&&prefs.finger===undefined){prefs.finger=false;write("fm-valg",prefs);updateTools()}
  if(e.pointerType==="touch"&&!fingerDraws()) return;
  const mode=pen.mode==="bla"?(isPen?"blyant":null):pen.mode;
  if(!mode) return;
  e.preventDefault(); app.setPointerCapture(e.pointerId);
  if(mode==="visk"){drawing={visk:true,id:e.pointerId};erase(e);return}
  const li=e.target.closest("[data-linje]"); if(!li) return;
  const s={linje:li.dataset.linje,t:mode,p:[local(li,e)]}, el=path(s);
  li.querySelector(".ink").append(el); drawing={s,el,li,id:e.pointerId};
});
/* Safari på iPad ruller også med pennen hvis berøringen ikke stoppes her */
for(const type of ["touchstart","touchmove"]) app.addEventListener(type,e=>{
  if(A&&e.touches[0]?.touchType==="stylus"&&e.target.closest?.(".paper")&&!e.target.closest("button,a")) e.preventDefault();
},{passive:false});
app.addEventListener("pointermove",e=>{
  if(!drawing||e.pointerId!==drawing.id) return;
  if(drawing.visk){erase(e);return}
  const events=e.getCoalescedEvents?.();
  for(const ev of events?.length?events:[e]) drawing.s.p.push(local(drawing.li,ev));
  drawing.el.setAttribute("points",drawing.s.p.map(q=>q.join(",")).join(" "));
});
const stop=e=>{
  if(!drawing||e.pointerId!==drawing.id) return;
  const {s,visk}=drawing; drawing=null; if(visk) return;
  if(s.p.length<2) s.p.push([s.p[0][0]+.1,s.p[0][1]]);
  strokesFor(A.id).push(s); pen.hist.push({ny:s}); saveStrokes(); paint(); updateTools();
};
app.addEventListener("pointerup",stop);
app.addEventListener("pointercancel",stop);

document.addEventListener("click",e=>{
  if(!A) return;
  const box=e.target.closest("[data-box]");
  if(box){
    const [d,k,i,j]=box.dataset.box.split(".").map(Number), s=state(A.id), ps=partState(s,d,k);
    snapshot(s);
    const check=j>=(ps.antall[i]||0);
    ps.antall[i]=check?j+1:j;
    /* Krysser du av en rad, regnes alt før den i samme del som gjort */
    if(check) A.deler[d].steg.slice(0,i).forEach((x,n)=>ps.antall[n]=rows(x));
    s.del=d; (s.kopi||(s.kopi={}))[d]=k; clearRow(ps); touched(s);
    toast=write("fm-fremdrift",progress)?"":"Kunne ikke lagre fremdriften i denne nettleseren.";
    drawSheet(); app.querySelector(`[data-box="${box.dataset.box}"]`)?.focus({preventScroll:true});
    return;
  }
  const b=e.target.closest("[data-pen]"); if(!b) return;
  const what=b.dataset.pen;
  if(what==="vaken"){toggleWake();return}
  if(what==="her"){gotoNext();return}
  if(what==="finger"){prefs.finger=!fingerDraws();write("fm-valg",prefs);updateTools();say(prefs.finger?"Fingeren tegner når et tegneverktøy er valgt. Velg Bla for å rulle.":"Fingeren ruller og krysser av. Bare pennen tegner.");return}
  if(what==="skriv"||what==="skriv-merker"){
    app.querySelector(".paper").classList.toggle("med-merker",what==="skriv-merker");
    if(window.self!==window.top) say("Utskrift virker ikke i forhåndsvisningen.");
    window.print(); return;
  }
  if(what==="lag-ark"){
    const r=A;
    files("readonly",s=>s.get(r.id)).then(buffer=>{
      if(!buffer){say("Fant ikke PDF-en.");return}
      draft={valg:true,id:r.id,navn:r.navn,buffer};location.hash="importer";
    }).catch(()=>say("Kunne ikke hente PDF-en."));
    return;
  }
  if(what==="angre"){
    const last=pen.hist.pop(), list=strokesFor(A.id);
    if(last?.ny) list.splice(list.indexOf(last.ny),1); else if(last) list.splice(last.i,0,last.visket);
    saveStrokes(); paint();
  } else {pen.mode=what; if(what!=="bla") say(fingerDraws()?"Tegn på arket. Velg Bla for å rulle.":"Tegn med pennen. Fingeren ruller.")}
  updateTools();
});
