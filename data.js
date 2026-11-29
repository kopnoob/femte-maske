/* Oppskriftene som strukturerte data.
   S(tekst, ekstra) = ett trinn uten radnummer
   T(fra, til, tekst, ekstra) = rad/omgang fra–til
   ekstra: m = masker per rad (tall eller funksjon av radnummer), rep = gjentakelser i hver rad,
           farge, p = påminnelser {radnummer: tekst} */
const S=(tekst,x={})=>({tekst,...x});
const T=(fra,til,tekst,x={})=>({fra,til,tekst,...x});
const D=(navn,enhet,steg,kopier=1)=>({navn,enhet,steg,kopier});

/* Hjertet på grytelappen: [blå masker, gule i midten, blå] per rad. Alle rader er symmetriske.
   Rutemønsteret tegnes fra de samme tallene. */
const HJERTE={20:[22],21:[22],22:[22],23:[9,2,9],24:[7,4,7],25:[4,8,4]};
for(let r=9;r<=19;r++) HJERTE[r]=[(r-8)*2];
function hjerteRad(r){
  const h=HJERTE[r]; if(!h) return [["gul",30]];
  const kant=(30-h.reduce((a,b)=>a+b,0))/2;
  return [["gul",kant],...h.map((n,i)=>[i%2?"gul":"blå",n]),["gul",kant]];
}
const hjerteTekst=r=>"1 lm, snu, "+hjerteRad(r).map(([f,n])=>`${n} fm ${f==="gul"?"gult":"blått"}`).join(", ")+".";

/* Når ekte bilder finnes: legg filen i en mappe "bilder" og sett f.eks. bilde:"bilder/grytelapp.jpg" */
const R = [
{ id:"grytelapp", smak:3, bilde:null, navn:"Grytelappen Ruteplass", pris:39, nivaa:"Lett", tid:"3–4 timer", farge:"#e8b23a",
  kort:"Dobbel grytelapp med innheklet hjerte på begge sider. Fin øvelse i fargeskift.",
  mal:"Ca. 20 × 20 cm", garn:"Bomull (50 g = ca. 85 m): 100 g gul og 50 g mørkeblå", nal:"4,5 mm",
  fasthet:"15 fm og 17 rader = 10 × 10 cm", annet:"Stoppenål",
  deler:[
   D("Rutene","Rad",[
    S("Legg opp 31 lm med gult.",{m:31,farge:"Gul"}),
    T(1,1,"1 fm i 2. lm fra nålen, 1 fm i hver lm ut raden.",{m:30,farge:"Gul"}),
    T(2,8,"1 lm, snu, 1 fm i hver m.",{m:30,farge:"Gul",p:{8:"Hent inn mørkeblått nå. Hekle rundt den tråden du ikke bruker, og bytt farge i siste gjennomtrekk på masken før."}}),
    ...[9,10,11,12,13,14,15,16,17,18,19].map(r=>T(r,r,hjerteTekst(r),{m:30})),
    T(20,22,hjerteTekst(20),{m:30}),
    ...[23,24,25].map(r=>T(r,r,hjerteTekst(r),{m:30,p:r===25?{25:"Hjertet er ferdig. Klipp den mørkeblå tråden."}:undefined})),
    T(26,34,"1 lm, snu, 1 fm i hver m.",{m:30,farge:"Gul",p:{34:"Klipp tråden på den første ruten, men ikke på den andre."}})],2),
   D("Montering og hempe","Omg",[
    S("Legg rutene oppå hverandre med vrangsidene mot hverandre. Hekle gjennom begge lag."),
    S("1 lm, så for hver side: 30 fm jevnt fordelt, 2 lm i hjørnet. Gjenta for alle 4 sider. Avslutt med 1 kjm i første fm.",{m:120,rep:4}),
    S("Hempe: 12 lm, 1 kjm i samme maske som forrige kjm. Klipp tråden og fest alle ender.")])]},
{ id:"lue", bilde:null, navn:"Ribbelua Fjordvind", pris:59, nivaa:"Lett", tid:"4–5 timer", farge:"#1f6f73",
  kort:"Varm lue med tydelig ribb. Hekles flatt og settes sammen til slutt.",
  mal:"Voksen, hodemål 54–58 cm. Høyde ca. 26 cm før brettekant", garn:"Ull (50 g = ca. 100 m): 150 g", nal:"5 mm",
  fasthet:"14 hst og 11 rader i bakre maskeledd = 10 × 10 cm", annet:"Stoppenål",
  deler:[
   D("Ribbestykket","Rad",[
    S("Legg opp 38 lm.",{m:38}),
    T(1,1,"1 hst i 3. lm fra nålen, 1 hst i hver lm ut raden. De 2 hoppede lm teller ikke som maske.",{m:36}),
    T(2,54,"2 lm (teller ikke), snu, 1 hst i bakre maskeledd i hver m.",{m:36,p:{54:"Mål stykket: ca. 49 cm, og det skal kunne strekkes til hodet."}})]),
   D("Montering","Rad",[
    S("Brett stykket så første og siste rad møtes. Hekle dem sammen med kjm.",{m:36}),
    S("Tre en dobbel tråd gjennom kantmaskene i den ene enden (toppen). Stram godt og fest."),
    S("Vreng lua, fest endene og brett opp ca. 6 cm nederst.")])]},
{ id:"hval", smak:3, bilde:null, navn:"Hvalen Knut", pris:69, nivaa:"Middels", tid:"3–4 timer", farge:"#3657b5",
  kort:"Liten, rund amigurumihval med halefinne. Passer i en barnehånd.",
  mal:"Ca. 10 cm lang", garn:"Bomull (50 g = ca. 80 m): 50 g blå", nal:"3,5 mm",
  fasthet:"Ca. 20 fm = 10 cm. Hekle tett, så fyllet ikke synes", annet:"2 sikkerhetsøyne (8 mm), fiberfyll, maskemarkør, stoppenål. Til barn under 3 år: brodér øynene i stedet",
  deler:[
   D("Kroppen","Omg",[
    T(1,1,"6 fm i magisk ring. Hekle videre i spiral uten kjm, og sett markør i første m.",{m:6}),
    T(2,2,"2 fm i hver m.",{m:12}),
    T(3,3,"*1 fm, øk*, gjenta 6 ganger.",{m:18,rep:6}),
    T(4,4,"*2 fm, øk*, gjenta 6 ganger.",{m:24,rep:6}),
    T(5,5,"*3 fm, øk*, gjenta 6 ganger.",{m:30,rep:6}),
    T(6,6,"*4 fm, øk*, gjenta 6 ganger.",{m:36,rep:6}),
    T(7,12,"1 fm i hver m.",{m:36,p:{9:"Når omg 9 er ferdig: sett inn øynene mellom omg 8 og 9, med 7 m imellom."}}),
    T(13,13,"*4 fm, fell*, gjenta 6 ganger.",{m:30,rep:6}),
    T(14,14,"1 fm i hver m.",{m:30}),
    T(15,15,"*3 fm, fell*, gjenta 6 ganger.",{m:24,rep:6,p:{15:"Begynn å fylle."}}),
    T(16,16,"*2 fm, fell*, gjenta 6 ganger.",{m:18,rep:6}),
    T(17,17,"*1 fm, fell*, gjenta 6 ganger.",{m:12,rep:6,p:{17:"Fyll ferdig nå."}}),
    T(18,18,"Fell 6 ganger. Snurp sammen og fest.",{m:6,rep:6})]),
   D("Finnene","Omg",[
    T(1,1,"6 fm i magisk ring.",{m:6}),
    T(2,2,"*1 fm, øk*, gjenta 3 ganger.",{m:9,rep:3}),
    T(3,3,"1 fm i hver m.",{m:9,p:{3:"Klipp tråden på den første finnen, men ikke på den andre."}})],2),
   D("Halen","Omg",[
    T(4,4,"Hekle 9 fm rundt finne 2, og fortsett med 9 fm rundt finne 1.",{m:18}),
    T(5,5,"*1 fm, fell*, gjenta 6 ganger.",{m:12,rep:6}),
    T(6,7,"1 fm i hver m.",{m:12,p:{7:"Fyll lett og la en lang tråd stå igjen."}}),
    S("Sy halen fast bak på kroppen, der du avsluttet.")])]},
{ id:"nett", bilde:null, navn:"Torgnettet", pris:49, nivaa:"Lett", tid:"4–6 timer", farge:"#3f7d4e",
  kort:"Luftig handlenett som tar lite plass i lomma og mye på vei hjem.",
  mal:"Ca. 38 cm høyt uten hanker, strekker seg mye", garn:"Bomull (50 g = ca. 80 m): 150 g", nal:"4 mm",
  fasthet:"Ikke så nøye. Bunnen måler ca. 11 cm i diameter", annet:"Maskemarkør, stoppenål",
  deler:[
   D("Bunnen","Omg",[
    T(1,1,"3 lm (teller som 1 st), 11 st i magisk ring, 1 kjm i 3. lm.",{m:12}),
    T(2,2,"3 lm, 1 st i samme m, 2 st i hver av de neste 11 m, kjm.",{m:24}),
    T(3,3,"3 lm, 2 st i neste m, *1 st, 2 st i neste m*, gjenta 11 ganger, kjm.",{m:36,rep:11}),
    T(4,4,"3 lm, 1 st i neste m, 2 st i neste m, *1 st i hver av de neste 2 m, 2 st i neste m*, gjenta 11 ganger, kjm.",{m:48,rep:11})]),
   D("Nettet","Omg",[
    T(5,5,"1 fm i første m, *5 lm, hopp over 1 m, 1 fm i neste m*, gjenta rundt. Siste fm settes i den første fm.",{m:24,enhetM:"buer",rep:24}),
    T(6,23,"*5 lm, 1 fm i neste bue*, gjenta rundt. Flytt markøren for hver omgang.",{m:24,enhetM:"buer"})]),
   D("Kant og hanker","Omg",[
    T(1,1,"3 fm i hver av de 24 buene. Fortsett i spiral.",{m:72}),
    T(2,3,"1 fm i hver m.",{m:72}),
    T(4,4,"12 fm, 50 lm, hopp over 18 m, 18 fm, 50 lm, hopp over 18 m, 6 fm.",{m:136}),
    T(5,6,"1 fm i hver fm og i hver lm.",{m:136,p:{6:"Avslutt med 1 kjm og fest endene."}})])]},
{ id:"sjal", smak:1, bilde:null, navn:"Sjalet Havbris", pris:79, nivaa:"Middels", tid:"12–15 timer", farge:"#a8486e",
  kort:"Trekantsjal hekles ovenfra og ned. Rolig mønster til lange kvelder.",
  mal:"Ca. 110 cm bredt og 70 cm dypt før blokking", garn:"Ullblanding (50 g = ca. 110 m): 300 g", nal:"4,5 mm",
  fasthet:"16 st og 8 rader = 10 × 10 cm", annet:"Stoppenål. Blokking anbefales",
  deler:[
   D("Sjalet","Rad",[
    T(1,1,"I magisk ring: 3 lm (teller som 1 st), 3 st, 2 lm, 4 st. Stram ringen.",{m:8}),
    T(2,40,"3 lm, snu, 1 st i samme m (første økning), 1 st i hver m frem til lm-buen. I buen: 2 st, 2 lm, 2 st. 1 st i hver m til det er 1 m igjen, 2 st i siste m.",{m:k=>6*k+2})]),
   D("Avslutning","Rad",[
    S("Klipp tråden og fest endene. Fukt sjalet, strekk det til mål og la det tørke flatt.")])]}
];
const FORKORTELSER={lm:"luftmaske",fm:"fastmaske",hst:"halvstav",st:"stav",kjm:"kjedemaske",m:"maske",omg:"omgang","øk":"2 fm i samme maske",fell:"hekle 2 fm sammen"};
const FORK=Object.entries(FORKORTELSER).map(([k,v])=>`${k} = ${v}`).join(" · ");
