/* Arkvisning: hele oppskriften på ett ark, med avkryssing, blyant, markeringstusj og viskelær.
   Arket har fast bredde og skaleres, så linjene brytes likt og strekene blir liggende riktig.
   Hver strek er festet til linjen den startet på. */
let strokes=Object(read("fm-strok",{})), pen={mode:"bla",hist:[]}, A=null, drawing=null;
const strokesFor=id=>Array.isArray(strokes[id])?strokes[id]:(strokes[id]=[]);
const saveStrokes=()=>{if(!write("fm-strok",strokes))say("Kunne ikke lagre tegningen i denne nettleseren.")};
const say=t=>{const el=document.getElementById("ark-melding");if(el)el.textContent=t};

function sheetView(r){
  const s=state(r.id);
  const line=(key,html)=>`<li data-linje="${key}">${html}<svg class="ink" aria-hidden="true"></svg></li>`;
  const parts=r.deler.map((p,d)=>{
    const steps=p.steg.map((st,i)=>{
      const boxes=Array.from({length:p.kopier},(_,k)=>{
        const n=partState(s,d,k).antall[i]||0;
        return `<span class="boxes">${p.kopier>1?`<em>Nr. ${k+1}</em>`:""}${Array.from({length:rows(st)},(_,j)=>`<button class="box${j<n?" on":""}" data-box="${d}.${k}.${i}.${j}" aria-pressed="${j<n}" aria-label="${label(p,st)}, ${st.fra?st.fra+j:i+1}">${st.fra?st.fra+j:""}</button>`).join("")}</span>`;
      }).join("");
      const m=typeof st.m==="number"?` (${st.m}${st.enhetM?" "+st.enhetM:""})`:typeof st.m==="function"?` (6 flere for hver rad: rad 10 = ${st.m(10)}, rad 40 = ${st.m(40)})`:"";
      const hints=st.p?Object.entries(st.p).map(([n,t])=>`<small>${p.enhet} ${n}: ${esc(t)}</small>`).join(""):"";
      return line(`${d}.${i}`,`<p>${st.fra?`<b>${label(p,st)}:</b> `:""}${st.farge&&st.fra?esc(st.farge)+". ":""}${forklar(st.tekst)}${m}</p>${hints}${boxes}`);
    }).join("");
    return `<h3>${esc(p.navn)}${p.kopier>1?` (hekle ${p.kopier} like)`:""}</h3><ol>${steps}</ol>`;
  }).join("");
  const info=r.importert?"":`<p>Garn: ${esc(r.garn)}<br>Heklenål: ${esc(r.nal)} · Mål: ${esc(r.mal)}<br>Annet: ${esc(r.annet)}</p><p class="ord">${FORK}</p>`;
  const motiv=r.importert?"":`<ol>${line("bilde",`<figure class="motiv">${art(r)}${r.bilde?"":"<figcaption>Illustrasjon. Foto av ferdig arbeid kommer.</figcaption>"}</figure>`)}</ol>`;
  const dia=r.importert?null:diagram(r,d=>{const a=partState(s,d,0).antall;return Array.from({length:r.deler[d].steg.length},(_,i)=>a[i]||0)});
  const tegning=dia?`<h3>${dia[0]}</h3><ol>${line("diagram",`<figure class="diagram">${dia[1]}<figcaption>${dia[2]}</figcaption></figure>`)}</ol>`:"";
  return `<div class="paper"><h2>${esc(r.navn)}</h2>${motiv}${info}${tegning}${parts}<ol>${line("notat",`<p class="ord">Plass til egne notater</p><div class="space"></div>`)}</ol></div>`;
}

const TOOLS=[["bla","Bla"],["blyant","Blyant"],["tusj","Tusj"],["visk","Viskelær"]];
let original=false, pages={};
function openSheet(id,asPdf=false){
  const r=recipe(id);
  if(!r||(!r.importert&&!owned.includes(id))||(asPdf?!r.pdf:r.tolket===false)) return false;
  if(A?.id!==id||original!==asPdf) pen.hist=[];
  A=r; original=asPdf; drawSheet(); return true;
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
  const y=scrollY;
  app.innerHTML=`<div class="work">
    <div class="workhead"><a href="#${A.importert?"importer":"oppskrift-"+A.id}">← Tilbake</a><div class="toolbar">${original
      ?(A.tolket!==false?`<a class="switch" href="#hekle-${A.id}">Bytt til tolket ark</a>`:`<button data-pen="lag-ark">Lag tolket ark</button>`)
      :`${A.pdf?`<a class="switch" href="#pdf-${A.id}">Bytt til originalsidene</a>`:""}<a class="switch" href="#trinn-${A.id}">Bytt til én rad om gangen</a>`}</div></div>
    <div class="pencils" role="toolbar" aria-label="Tegneverktøy">${TOOLS.map(([k,n])=>`<button data-pen="${k}" aria-pressed="${pen.mode===k}">${n}</button>`).join("")}<button data-pen="angre"${pen.hist.length?"":" disabled"}>Angre</button><button data-pen="vaken" aria-pressed="${!!wake}">Hold skjermen våken</button><button data-pen="skriv">Skriv ut</button>
    <p class="ord" id="ark-melding" role="status">${toast?esc(toast):original?"Velg tusj eller blyant for å merke på sidene. Velg Bla for å rulle.":"Trykk i en rute for å krysse av eller viske ut. Velg Bla for å rulle."}</p></div>
    <div class="arkwrap ${pen.mode}">${original?`<div class="paper pdf"><ol><li>Henter sidene …</li></ol></div>`:sheetView(A)}</div></div>`;
  fit(); paint(); scrollTo(0,y);
  app.querySelector(".motiv img")?.addEventListener("load",fit);
  if(original) showPages().then(()=>scrollTo(0,y));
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
addEventListener("storage",()=>strokes=Object(read("fm-strok",{})));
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
    if(hit){pen.hist.push({visket:s,i});list.splice(i,1);saveStrokes();paint();app.querySelector('[data-pen="angre"]').disabled=false}
  }
}
app.addEventListener("pointerdown",e=>{
  if(!A||pen.mode==="bla"||!e.isPrimary||!e.target.closest(".paper")) return;
  e.preventDefault(); app.setPointerCapture(e.pointerId);
  if(pen.mode==="visk"){drawing={visk:true,id:e.pointerId};erase(e);return}
  const li=e.target.closest("[data-linje]"); if(!li) return;
  const s={linje:li.dataset.linje,t:pen.mode,p:[local(li,e)]}, el=path(s);
  li.querySelector(".ink").append(el); drawing={s,el,li,id:e.pointerId};
});
app.addEventListener("pointermove",e=>{
  if(!drawing||e.pointerId!==drawing.id) return;
  if(drawing.visk){erase(e);return}
  drawing.s.p.push(local(drawing.li,e)); drawing.el.setAttribute("points",drawing.s.p.map(q=>q.join(",")).join(" "));
});
const stop=e=>{
  if(!drawing||e.pointerId!==drawing.id) return;
  const {s,visk}=drawing; drawing=null; if(visk) return;
  if(s.p.length<2) s.p.push([s.p[0][0]+.1,s.p[0][1]]);
  strokesFor(A.id).push(s); pen.hist.push({ny:s}); saveStrokes(); paint();
  app.querySelector('[data-pen="angre"]').disabled=false;
};
app.addEventListener("pointerup",stop);
app.addEventListener("pointercancel",stop);

document.addEventListener("click",e=>{
  if(!A) return;
  const box=e.target.closest("[data-box]");
  if(box){
    if(pen.mode!=="bla") return;
    const [d,k,i,j]=box.dataset.box.split(".").map(Number), s=state(A.id), ps=partState(s,d,k);
    snapshot(s);
    ps.antall[i]=j<(ps.antall[i]||0)?j:j+1;
    s.del=d; (s.kopi||(s.kopi={}))[d]=k; clearRow(ps);
    if(!write("fm-fremdrift",progress)) toast="Kunne ikke lagre fremdriften i denne nettleseren.";
    drawSheet(); app.querySelector(`[data-box="${box.dataset.box}"]`)?.focus({preventScroll:true});
    return;
  }
  const b=e.target.closest("[data-pen]"); if(!b) return;
  const what=b.dataset.pen;
  if(what==="vaken"){toggleWake();return}
  if(what==="skriv"){
    if(window.self!==window.top) say("Utskrift virker ikke i forhåndsvisningen. Den virker når siden ligger på eget nettsted.");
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
    saveStrokes();
  } else pen.mode=what;
  drawSheet();
});
