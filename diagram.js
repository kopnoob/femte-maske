/* Diagrammer tegnet ut fra oppskriftsdataene. ferdig = antall rader eller omganger som er krysset av. */
const BLEKK="#1d2a38";
const svgStart=(w,h,navn)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${navn}" style="width:100%;height:auto;font:12px system-ui,sans-serif;fill:${BLEKK}">`;

/* Rutemønster: én rute = én fastmaske. Rutene har samme form som maskene (15 m og 17 rader = 10 cm). */
function rutemonster(ferdig){
  const farger=r=>hjerteRad(r).flatMap(([f,n])=>Array(n).fill(f==="gul"?"#f0c04a":"#2b4272")), w=14, h=12.4, x0=34, y0=12, H=y0+34*h;
  let s=svgStart(x0*2+30*w,H+44,"Rutemønster med hjerte, 30 masker og 34 rader");
  for(let r=1;r<=34;r++){
    const y=H-r*h, rad=farger(r);
    for(let c=0;c<30;c++) s+=`<rect x="${x0+c*w}" y="${y}" width="${w}" height="${h}" fill="${rad[c]}" stroke="#fff" stroke-width=".8"/>`;
    if(r<=ferdig) s+=`<path class="na" d="M${x0} ${y+h/2}h${30*w}" stroke="#fff" stroke-width="2.5" stroke-dasharray="7 7"/>`;
    s+=`<text x="${r%2?x0+30*w+6:x0-6}" y="${y+h-2}" text-anchor="${r%2?"start":"end"}" font-size="10">${r}</text>`;
  }
  if(ferdig<34) s+=`<rect class="na" x="${x0}" y="${H-(ferdig+1)*h}" width="${30*w}" height="${h}" fill="none" stroke="#c2185b" stroke-width="3"/>`;
  for(const c of [1,5,10,15,20,25,30]) s+=`<text x="${x0+(30-c)*w+w/2}" y="${H+13}" text-anchor="middle" font-size="10">${c}</text>`;
  return s+`<text x="${x0}" y="${H+34}">1 rute = 1 fm. Oddetallsrader leses fra høyre, partallsrader fra venstre.</text></svg>`;
}

/* Heklediagram for bunnen av torgnettet: omgang 1–4, 12 staver mer for hver omgang */
function rundtDiagram(ferdig){
  const C=230, radius=o=>20+o*45, farger=["#1d2a38","#a8274f"];
  const pkt=(rad,a)=>[C-rad*Math.sin(a),C-rad*Math.cos(a)];
  const vinkel=(o,i)=>i/(12*o)*2*Math.PI;
  let s=svgStart(460,505,"Heklediagram for bunnen av torgnettet, omgang 1 til 4")+`<circle cx="${C}" cy="${C}" r="16" fill="none" stroke="${BLEKK}" stroke-width="2" stroke-dasharray="5 3"/>`;
  for(let o=1;o<=4;o++){
    const col=farger[(o-1)%2], tykk=o===ferdig+1?3.4:1.8;
    s+=`<g stroke="${col}" stroke-width="${tykk}" fill="none" opacity="${o<=ferdig?.35:1}">`;
    for(let i=0;i<12*o;i++){
      const sektor=Math.floor(i/o), j=i%o, a=vinkel(o,i);
      const forelder=o===1?a:vinkel(o-1,sektor*(o-1)+Math.min(j,o-2));
      const [x1,y1]=pkt(o===1?18:radius(o-1)+3,forelder), [x2,y2]=pkt(radius(o)-3,a);
      const vinkelGrader=Math.atan2(y2-y1,x2-x1)*180/Math.PI, lengde=Math.hypot(x2-x1,y2-y1);
      s+=`<g transform="translate(${x1} ${y1}) rotate(${vinkelGrader})">`;
      if(i===0) for(let k=0;k<3;k++) s+=`<ellipse cx="${lengde*(k+.5)/3}" cy="0" rx="${lengde/7}" ry="3.5"/>`;
      else s+=`<path d="M0 0H${lengde}M${lengde} -6V6M${lengde*.5-3} 4l6 -8"/>`;
      s+=`</g>`;
    }
    const [kx,ky]=pkt(radius(o),0);
    s+=`<circle cx="${kx+7}" cy="${ky}" r="3.5" fill="${col}"/></g><text x="${kx+16}" y="${ky+4}" font-weight="700" fill="${col}">${o}</text>`;
  }
  return s+`<g stroke="${BLEKK}" stroke-width="1.8" fill="none"><ellipse cx="22" cy="478" rx="8" ry="4"/><path d="M128 488v-20M122 468h12M125 481l6-8"/><circle cx="215" cy="478" r="3.5" fill="${BLEKK}"/><circle cx="318" cy="478" r="9" stroke-dasharray="5 3"/></g><text x="36" y="482">luftmaske</text><text x="140" y="482">stav</text><text x="225" y="482">kjedemaske</text><text x="334" y="482">magisk ring</text></svg>`;
}

/* Formskisse av hvalen: halve høyden følger maskeantallet i hver omgang */
function hvalSkisse(ferdig){
  const m=[6,12,18,24,30,36,36,36,36,36,36,36,30,30,24,18,12,6], x=o=>40+o*20, h=n=>n*2.1, C=110;
  let s=svgStart(540,230,"Formskisse av hvalen med plassering av øyne og hale");
  m.forEach((n,i)=>{const forrige=i?m[i-1]:3;
    s+=`<path d="M${x(i)} ${C-h(forrige)}L${x(i+1)} ${C-h(n)}V${C+h(n)}L${x(i)} ${C+h(forrige)}Z" fill="${i<ferdig?"#a9bbef":"#e3e9fb"}" stroke="#2b4272" stroke-width="1"/>`;
    if(i%2===0) s+=`<text x="${x(i)+10}" y="205" text-anchor="middle" font-size="10">${i+1}</text>`;});
  s+=`<circle cx="${x(8)}" cy="${C-14}" r="7" fill="${BLEKK}"/><path d="M${x(8)} ${C-22}V18" stroke="${BLEKK}"/><text x="${x(8)}" y="13" text-anchor="middle">Øyne mellom omg 8 og 9, 7 m imellom</text>`;
  s+=`<path d="M${x(18)} ${C}q30 0 36-26 14 12 30 2-6 20-24 24 18 4 24 24-16-10-30 2-6-26-36-26z" fill="#e3e9fb" stroke="#2b4272"/><text x="465" y="172" text-anchor="middle">Halen sys på her</text>`;
  return s+`<text x="40" y="223">Omgang, fra hodet (venstre) mot halen</text></svg>`;
}
function lueSkisse(ferdig){
  let s=svgStart(500,300,"Målskisse av ribbestykket før montering");
  s+=`<rect x="60" y="30" width="324" height="208" fill="#d7efea" stroke="#1f6f73" stroke-width="2"/>`;
  for(let r=0;r<54;r++) s+=`<path d="M${60+r*6+3} 33V235" stroke="#1f6f73" stroke-width="${r<ferdig?3.5:1}" opacity="${r<ferdig?.8:.35}"/>`;
  s+=`<path d="M60 190H384" stroke="${BLEKK}" stroke-dasharray="6 5"/><text x="222" y="185" text-anchor="middle">Brettekant ca. 6 cm</text>`;
  s+=`<text x="222" y="20" text-anchor="middle">Topp: snurpes sammen</text><text x="222" y="258" text-anchor="middle">ca. 49 cm = 54 rader (hodet)</text><text x="394" y="130">26 cm =</text><text x="394" y="146">36 hst</text>`;
  return s+`<text x="222" y="285" text-anchor="middle">Sidekantene (rad 1 og rad 54) hekles sammen</text></svg>`;
}
/* Sjalet sett ovenfra. Hver V er en rad; bare hver femte tegnes. */
function sjalSkisse(ferdig){
  const P=(x,y,k)=>`${250+x*4*k/40} ${40+y*4*k/40}`, V=k=>`M${P(-53,17.7,k)}L${P(0,71,k)}L${P(53,17.7,k)}`;
  let s=svgStart(500,370,"Målskisse av sjalet med midtlinje og retning");
  s+=`<path d="M250 40L${P(53,17.7,40)}L${P(0,71,40)}L${P(-53,17.7,40)}Z" fill="#fbe3ec" stroke="#a8486e" stroke-width="2"/>`;
  for(let k=5;k<40;k+=5) s+=`<path d="${V(k)}" fill="none" stroke="#a8486e" opacity=".55"/>`;
  if(ferdig) s+=`<path d="${V(ferdig)}" fill="none" stroke="#a8486e" stroke-width="5"/>`;
  s+=`<path d="M250 40V324" stroke="${BLEKK}" stroke-dasharray="6 5"/><circle cx="250" cy="40" r="6" fill="${BLEKK}"/><text x="250" y="25" text-anchor="middle">Start (magisk ring)</text>`;
  return s+`<text x="258" y="200">2 lm-buen</text><text x="258" y="216">midt bak</text><text x="250" y="345" text-anchor="middle">Ca. 110 cm bredt, 70 cm dypt. 3 økninger i hver halvdel per rad.</text><text x="250" y="363" text-anchor="middle">Strekene viser rad 5, 10, 15 og så videre.</text></svg>`;
}

/* Formatet velges for hver oppskrift. hvorfor vises til kunden under tegningen. */
/* Raden som fargeblokker. Trykk på en blokk legger tallet til masketelleren. */
function radStripe(nr){
  const seg=hjerteRad(nr);
  return `<div class="stripe" aria-label="Fargeblokker i raden">${seg.map(([f,n])=>`<button data-w="st" data-a="${n}" class="${f==="gul"?"gul":"blaa"}" style="flex:${n} 1 0"><b>${n}</b> ${f==="gul"?"gult":"blått"}</button>`).join("")}</div><p class="ord">${nr%2?"← Oddetallsrad: leses fra høyre":"Partallsrad: leses fra venstre →"}. Trykk på en blokk når den er heklet.</p>`;
}

function diagram(r,antall){
  const sum=d=>antall(d).reduce((a,b)=>a+(b||0),0);
  if(r.id==="grytelapp") return ["Rutemønster (rutene)",rutemonster(antall(0).slice(1).reduce((a,b)=>a+(b||0),0)),"Følg rutene for hjertet. Teksten under sier det samme rad for rad."];
  if(r.id==="nett") return ["Heklediagram (bunnen)",rundtDiagram(sum(0)),"Diagrammet viser hvor økningene kommer. Nettet etter bunnen er en enkel gjentakelse og står i teksten."];
  if(r.id==="hval") return ["Form og plassering",hvalSkisse(sum(0)),"Hvalen hekles etter maskeantall, så teksten er oppskriften. Skissen viser hvor delene skal."];
  if(r.id==="lue") return ["Mål og montering",lueSkisse(antall(0).slice(1).reduce((a,b)=>a+(b||0),0)),"Alle radene er like, så du trenger ikke diagram. Skissen viser målene og hvordan lua settes sammen."];
  if(r.id==="sjal") return ["Form og vekst",sjalSkisse(antall(0)[0]+antall(0)[1]),"Samme rad gjentas, så en skisse av formen hjelper mer enn et diagram av alle 40 radene."];
  return null;
}
