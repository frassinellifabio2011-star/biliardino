// ---- gesti: il telefono come comando di movimento. Serve una pagina https; su iPhone anche un permesso dato con un tocco.
// su({p,s}) arriva nel momento del colpo: p = forza 0..1 rispetto ai tuoi colpi normali, s = taglio (-1 dall'alto, +1 dal basso)
function Gesti({su,incl}){
  const IOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1;
  let base=9,acceso=false,visto=false,tara=null,giu=true,dentro=null,ultimo=0,vs=0,t0=0,lp=null,up=[0,0,1];
  function moto(e){const g=e.accelerationIncludingGravity,r=e.rotationRate;let a=e.acceleration;if(!g||g.x==null)return;visto=true;
    if(!a||a.x==null){const pe=Math.abs(Math.hypot(g.x,g.y,g.z)-9.8)<1.2?.3:.04;lp=lp?lp.map((v,i)=>v+([g.x,g.y,g.z][i]-v)*pe):[g.x,g.y,g.z];a={x:g.x-lp[0],y:g.y-lp[1],z:g.z-lp[2]}}
    // verso dell'alto visto dal telefono: iPhone e Android danno la gravità con segni opposti
    const k=IOS?-1:1,u=[(g.x-a.x)*k,(g.y-a.y)*k,(g.z-a.z)*k],n=Math.hypot(...u);if(n>3)up=u.map(v=>v/n);
    const t=performance.now(),dt=Math.min(.05,t0?(t-t0)/1000:.016);t0=t;
    const av=a.x*up[0]+a.y*up[1]+a.z*up[2];vs=vs*Math.exp(-dt/.16)+av*dt;
    // quanto gira: il polso conta più della spinta, così il caricamento all'indietro non passa per colpo
    const w=r&&r.alpha!=null?Math.hypot(r.alpha,r.beta,r.gamma)*Math.PI/180:0,q=w||Math.hypot(a.x,a.y,a.z)/2.2;
    if(incl)incl(up,q);
    const s=tara?2.6:base*.5;
    if(dentro){if(q>dentro.m)dentro.m=q;if(q<dentro.m*.93||t-dentro.t>70){const m=dentro.m;dentro=null;giu=false;ultimo=t;
        if(tara)tara.push(m);const sp=Math.max(-1,Math.min(1,vs/1.2));su({p:Math.max(0,Math.min(1,(m/base-.5)/.95)),s:Math.abs(sp)<.22?0:(sp-Math.sign(sp)*.22)/.78,m})}}
    else if(giu&&q>s&&t-ultimo>260)dentro={t,m:q};
    if(!giu&&(q<s*.6||t-ultimo>700))giu=true}
  return{possibile:()=>window.isSecureContext&&"DeviceMotionEvent"in window,get visto(){return visto},get acceso(){return acceso},get up(){return up},
    async accendi(){if(acceso)return true;if(!this.possibile())return false;try{if(!window.parent?.polso?.sensori&&DeviceMotionEvent.requestPermission&&await DeviceMotionEvent.requestPermission()!=="granted")return false}catch{return false}
      const W=(()=>{try{if(window.parent?.polso?.sensori)return window.parent}catch{}return window})();W.addEventListener("devicemotion",moto);if(W!==window)addEventListener("pagehide",()=>W.removeEventListener("devicemotion",moto));acceso=true;for(let i=0;i<25&&!visto;i++)await new Promise(r=>setTimeout(r,80));if(!visto){removeEventListener("devicemotion",moto);acceso=false}return acceso},
    spegni(){removeEventListener("devicemotion",moto);acceso=false},
    set base(v){if(v>0)base=Math.max(4,Math.min(24,v))},get base(){return base},
    // tre colpi di prova, anche piccoli: da lì in poi la forza si misura sui tuoi
    tara(){tara=[]},get colpi(){return tara?tara.length:0},finisci(){if(tara&&tara.length){const o=[...tara].sort((a,b)=>a-b);this.base=o[o.length>>1]}tara=null;return base}}}
