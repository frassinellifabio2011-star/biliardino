// ---- versione internet: telefono e schermo si parlano direttamente (WebRTC). PeerJS serve solo a farli incontrare ----
const PRE=window.STANZA_PRE||"vietato-rullare-",LETTERE="ABCDEFGHJKMNPQRSTUVWXYZ23456789";
// solo contatto diretto: STUN dice a ciascuno il proprio indirizzo, nessun server fa da ponte
const RETE={config:{iceServers:[{urls:["stun:stun.l.google.com:19302","stun:stun.cloudflare.com:3478"]}]}};
// dentro la console (pagina che contiene il gioco) il collegamento è già aperto: si passa da lì
const POLSO=(()=>{try{return window.parent!==window&&window.parent.polso||null}catch{return null}})();if(POLSO)document.documentElement.classList.add("polso");
const codice=()=>[...crypto.getRandomValues(new Uint8Array(6))].map(n=>LETTERE[n%LETTERE.length]).join("");
const pulito=t=>String(t||"").toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,6);
// posizioni e inclinazioni viaggiano su una corsia veloce: se il Wi-Fi perde un pacchetto non si aspetta, vale quello dopo.
// Tutto il resto (tiri, pulsanti) resta sulla corsia garantita. Busta: "numero,garantiti|messaggio"
const FLUSSO=/^\{"(?:P":\{"c":\[|c":|y":|a":|mira":|i":\[|m":\[|p":\[)/;
const corsia=c=>{try{const p=c.peerConnection;return p?p.createDataChannel("v",{negotiated:true,id:100,ordered:false,maxRetransmits:0}):null}catch{return null}};
// lo schermo apre una stanza; "su" riceve (telefono, messaggio) come dal server di casa
function Stanza({su,pronta,errore}){if(POLSO)return POLSO.stanza({su,pronta,errore});
  const C=new Map,K=PRE==="vietato-rullare-"?"biliardino-stanza":PRE+"stanza";let cod,prove=0,peer,giu=0;try{cod=pulito(localStorage.getItem(K))}catch{}if(!cod||cod.length<6)cod=codice();
  const manda=(id,t)=>{const x=C.get(id);if(x&&x.c.open)try{x.c.send(t)}catch{}};
  const riceve=(id,t)=>{let m;try{m=JSON.parse(t)}catch{return}if(m&&typeof m==="object"&&!m.e)su(id,m)};
  const via=(id,c)=>{const x=C.get(id);if(!x||x.c!==c||x.addio)return;x.addio=setTimeout(()=>{if(C.get(id)===x){C.delete(id);su(id,{e:"esce"})}},3500)};
  function arrivo(c){const m=c.metadata||{},id=String(m.id||"").replace(/[^a-z0-9]/g,"").slice(0,16),nome=String(m.nome||"").slice(0,24);if(!id||C.size>=12&&!C.has(id)){c.close();return}
    c.on("open",()=>{const v=C.get(id);if(v)clearTimeout(v.addio);const x={c,vivo:Date.now(),n:0,g:0};C.set(id,x);if(v&&v.c!==c)v.c.close();const r=corsia(c);
      // si scarta ciò che arriva in ritardo: più vecchio dell'ultimo visto, o spedito prima di un comando già arrivato
      if(r)r.onmessage=e=>{const t=e.data,k=typeof t==="string"?t.indexOf("|"):-1;if(k<3||t.length>430||C.get(id)!==x)return;const[n,g]=t.slice(0,k).split(",").map(Number);if(!(n>x.n)||g<x.g)return;x.n=n;x.vivo=Date.now();riceve(id,t.slice(k+1))};
      su(id,{e:"entra",n:nome})});
    c.on("data",t=>{const x=C.get(id);if(!x||x.c!==c||typeof t!=="string"||t.length>400)return;x.vivo=Date.now();if(t==="0"){manda(id,"0");return}x.g++;riceve(id,t)});
    c.on("close",()=>via(id,c));c.on("error",()=>via(id,c))}
  function apri(){peer=new Peer(PRE+cod.toLowerCase(),RETE);
    peer.on("open",()=>{prove=giu=0;try{localStorage.setItem(K,cod)}catch{}pronta(cod)});peer.on("connection",arrivo);
    peer.on("disconnected",()=>{if(!peer.destroyed)setTimeout(()=>{if(!peer.destroyed&&peer.disconnected)peer.reconnect()},2000)});
    peer.on("error",e=>{if(e.type==="unavailable-id"){peer.destroy();if(++prove>3){prove=0;cod=codice()}setTimeout(apri,1500)}else if(["network","server-error","socket-error","socket-closed","ssl-unavailable"].includes(e.type)){if(!C.size)errore();if(peer.destroyed)setTimeout(apri,Math.min(15000,3000*++giu))}else if(e.type==="browser-incompatible")errore(true)})}
  setInterval(()=>{for(const[id,x]of C)if(Date.now()-x.vivo>9000&&!x.addio){x.c.close();via(id,x.c)}},3000);apri();
  return{readyState:1,send(t){const i=t.indexOf("|");if(t[0]!=="*")manda(t.slice(0,i),t.slice(i+1))}}}
// il telefono: stessa forma di un WebSocket, così il resto della pagina non cambia
class Canale{constructor(stanza,id,nome){if(POLSO)return POLSO.canale(id,nome);this.readyState=0;this.vivo=Date.now();const su=()=>{if(this.readyState===3)return;const c=this.c=Canale.p.connect(PRE+stanza.toLowerCase(),{reliable:true,serialization:"raw",metadata:{id,nome}});if(!c)return this.close();
    this.n=this.g=0;c.on("open",()=>{if(this.readyState)return;this.r=corsia(c);this.readyState=1;this.vivo=Date.now();this.onopen&&this.onopen()});c.on("data",t=>{this.vivo=Date.now();this.onmessage&&this.onmessage({data:t})});c.on("close",()=>this.close());c.on("error",()=>this.close())};
    this.h=setInterval(()=>{if(Date.now()-this.vivo>(this.readyState?8000:15000))this.close()},1000);
    let p=Canale.p;if(p&&p.disconnected&&!p.destroyed){p.destroy()}if(!p||p.destroyed)p=Canale.p=new Peer(RETE);
    const er=e=>{if(this.readyState===3)return;if(e.type==="peer-unavailable")this.assente=true;if(!this.readyState||e.type==="peer-unavailable")this.close()};p.on("error",er);this.p=p;this.er=er;p.open?su():p.once("open",su)}
  // l'ultima posizione, se poi ci si ferma, si ripete sulla corsia garantita: non può andare persa. La scia della lama (solo numeri interi) no: ripeterla taglierebbe due volte
  send(t){if(this.readyState!==1)return;const r=this.r;
    if(r&&r.readyState==="open"&&t.length<400&&FLUSSO.test(t)&&!/"n":1\}$/.test(t)){if(r.bufferedAmount<2000)try{r.send(++this.n+","+this.g+"|"+t)}catch{}clearTimeout(this.f);this.ul=null;if(!/^\{"c":\[[-\d,]+\]\}$/.test(t)){this.ul=t;this.f=setTimeout(()=>this.resto(),70)}return}
    if(t!=="0")this.resto();this.sicuro(t)}
  resto(){clearTimeout(this.f);const t=this.ul;this.ul=null;if(t)this.sicuro(t)}
  sicuro(t){if(t!=="0")this.g++;try{this.c.send(t)}catch{}}
  close(){if(this.readyState===3)return;this.readyState=3;clearInterval(this.h);clearTimeout(this.f);this.p.off("error",this.er);try{this.c&&this.c.close()}catch{}this.onclose&&this.onclose()}}
