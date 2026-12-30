(() => {
  const {sin,cos,PI,hypot,min,max,abs,pow}=Math,T=2*PI;
  const clamp=(v,a,b)=>max(a,min(v,b));
  let seed=96871;
  function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  function line(g,x,y,u,v){g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()}
  function disk(g,x,y,r){g.beginPath();g.arc(x,y,r,0,T);g.fill()}
  function haze(g,x,y,r,color){
    const a=g.createRadialGradient(x,y,0,x,y,r);
    a.addColorStop(0,color);a.addColorStop(1,'rgba(0,0,0,0)');
    g.fillStyle=a;g.fillRect(x-r,y-r,2*r,2*r)
  }
  function plateMarks(g,w,h,r){
    g.save();g.lineWidth=.7;g.strokeStyle='rgba(134,174,212,.28)';
    g.setLineDash([2,5]);line(g,-w*.44,0,w*.44,0);line(g,0,-h*.445,0,h*.445);
    g.setLineDash([]);
    for(let a of [-1,1])for(let b of [-1,1]){
      const x=a*w*.445,y=b*h*.37;
      g.strokeStyle='rgba(190,212,238,.52)';line(g,x-3.5,y,x+3.5,y);line(g,x,y-3.5,x,y+3.5)
    }
    if(r){
      for(let j=0;j<128;j++){
        let a=T*j/128,l=j%8?2.7:7;
        g.strokeStyle=j%8?'#7a98ac62':'#a1c7e8a0';
        line(g,r*cos(a),r*.776*sin(a),(r+l)*cos(a),(r*.776+l)*sin(a))
      }
      g.strokeStyle='#c2d4e6a5';line(g,-4,0,4,0);line(g,0,-4,0,4)
    }
    g.restore()
  }
  const dust=Array.from({length:1520},(_,i)=>[rand()*T,rand()*T,.8+rand()*.39+(i%12?0:rand()*.44),.28+pow(rand(),2)*1.02,i%9===0]);
  let hand=0,lean=0;
  function torus(g,w,h,t){
    const m=min(w*.425,h*.49),pulse=t*.48;
    g.save();g.translate(w*.5,h*.5);
    g.globalCompositeOperation='lighter';
    haze(g,-m*.52,m*.2,m*1.04,'rgba(187,66,22,.14)');
    haze(g,m*.52,-m*.34,m*.98,'rgba(20,109,225,.17)');
    plateMarks(g,w,h,m*1.135);
    g.rotate(-.46+.1*sin(pulse*.65)+lean);
    const tilt=.87+.065*cos(pulse*.57),st=sin(tilt),ct=cos(tilt),twist=.63*pulse;
    function pt(a,b,r){
      const u=sin(2*a+pulse-.45),v=cos(3*a-pulse*.85+.22);
      const d=.717+.046*v+(.224+.068*u)*r*cos(b);
      const z=.096*sin(2*a+pulse+.3)+(.251+.063*v)*r*sin(b);
      const p=d*sin(a+hand),depth=p*st+z*ct,k=m*(1+.09*depth);
      return [d*cos(a+hand)*k,(p*ct-z*st)*k,depth]
    }
    function colors(stops){
      const gr=g.createLinearGradient(-m,-m*.13,m,m*.13);
      for(let i=0;i<stops.length;i++)gr.addColorStop(stops[i][0],stops[i][1]);
      return gr
    }
    const main=colors([[0,'#ff4911'],[.18,'#ff6624'],[.36,'#ffae50'],[.5,'#ffe3c4'],[.59,'#7edcff'],[.78,'#158bff'],[1,'#2d6aff']]);
    const shine=colors([[0,'#ff9672'],[.28,'#ffc391'],[.43,'#fff8ec'],[.63,'#f8fdff'],[1,'#60cfff']]);
    const hair=(f,k,n)=>{
      const a0=f*T;
      g.beginPath();
      for(let j=0;j<=n;j++){
        const q=j/n*T;
        const a=k===2?a0:q;
        const b=k===2?q+a0:k===1?a0+twist-q:a0+2*q+twist+.32*sin(3*q+twist-.56);
        const r=k===2?1:k===1?.61:k===3?1.19+.11*sin(a0*3):1+.048*sin(5*a0+pulse);
        const v=pt(a,b,r);if(j)g.lineTo(v[0],v[1]);else g.moveTo(v[0],v[1])
      }
      g.stroke()
    };
    g.lineWidth=.055*m;g.strokeStyle=main;g.globalAlpha=.022;
    for(let i=0;i<15;i++)hair(i/15,0,114);
    for(let i=0;i<32;i++){g.lineWidth=.6;g.strokeStyle=i%9?main:shine;g.globalAlpha=.18;hair(i/32,1,166)}
    g.lineWidth=.54;g.strokeStyle=main;g.globalAlpha=.19;
    for(let i=0;i<68;i++)hair(i/68,2,52);
    for(let i=0;i<99;i++){
      g.lineWidth=i%18===0?1.12:.64;
      g.globalAlpha=.145+.21*(1+sin(i/99*T*3+1.45))*.5;
      g.strokeStyle=i%11?main:shine;hair(i/99,0,190)
    }
    for(let i=0;i<9;i++){g.lineWidth=.56;g.globalAlpha=.37;g.strokeStyle=i%4?main:shine;hair(i/9,3,170)}
    for(const [a,b,r,sz,bright] of dust){
      const [x,y,z]=pt(a,b+2*a+twist,r);
      const s=(1+.31*z)*sz*clamp(m/197,.72,1.21);
      g.globalAlpha=.52+.23*z;g.fillStyle=bright?shine:main;
      disk(g,x,y,s);
      if(bright&&sz>.9){g.globalAlpha=.105;disk(g,x,y,3.4*s)}
    }
    g.restore()
  }
  const ions=Array.from({length:14},(_,i)=>[.15+(.68*(i%4)/3)+.043*rand(),.11+.24*(i%3)+.11*rand(),rand()*T]);
  const electrons=Array.from({length:34},(_,i)=>[rand(),.055+(i+.5)/34*.89,.7+.57*rand(),rand()*T,rand()]);
  let assisted=true;
  function scheme(g,w,h,t){
    const mid=h*.5,span=min(w*.293,199),left=w/2-span,right=w/2+span;
    const r=min(span*.147,26),pad=r*.65,H=min(h*.65,178,h-2*(pad+25));
    g.save();g.translate(w/2,mid);plateMarks(g,w,h,0);g.restore();
    g.save();g.globalCompositeOperation='lighter';
    haze(g,left,mid,H*.89,'#ff4d142f');haze(g,right,mid,H*.85,'#168ff738');
    if(assisted)haze(g,w*.5,mid,H*.79,'#2875bf1b');
    g.restore();
    function body(x,sign,lit){
      const top=mid-H/2,bot=mid+H/2,dx=sign*r,dy=r*.55;
      const grad=g.createLinearGradient(x-dx,0,x+dx,0);
      for(const [v,c] of (lit?[[0,'#381714'],[.17,'#983217'],[.33,'#f87132'],[.38,'#fff5bd'],[.45,'#d85119'],[.68,'#ff9951'],[1,'#ffe0a0']]:[[0,'#112744'],[.19,'#244e79'],[.33,'#4aa4fb'],[.38,'#e5faff'],[.45,'#1666aa'],[.68,'#42b2ff'],[1,'#c1f5ff']]))grad.addColorStop(v,c);
      g.beginPath();g.moveTo(x-dx,top);g.lineTo(x-dx*.24,top-dy);g.lineTo(x+.94*dx,top-dy*.33);g.lineTo(x+.94*dx,bot-dy*.33);g.lineTo(x+.16*dx,bot+dy*.69);g.lineTo(x-dx,bot);g.closePath();g.fillStyle=grad;g.fill();
      g.strokeStyle=lit?'#ffab6f':'#81cffa';g.lineWidth=.8;g.stroke();
      g.fillStyle=lit?'#fdb378bb':'#91d3fac2';
      g.beginPath();g.moveTo(x-dx,top);g.lineTo(x-dx*.24,top-dy);g.lineTo(x+.94*dx,top-dy*.33);g.lineTo(x+.16*dx,top+dy*.69);g.fill();
      for(let i=0;i<35;i++){g.strokeStyle=i%5?'#0d243647':'#051e336b';g.lineWidth=.55;line(g,x-dx,top+i*H/35,x+.16*dx,top+i*H/35+dy*.7)}
      g.save();g.shadowColor=lit?'#ff6b10':'#5eafff';g.shadowBlur=13;g.lineWidth=2;
      g.strokeStyle=lit?'#ffe8a8':'#c2edff';line(g,x+.92*dx,top-dy*.3,x+.92*dx,bot-dy*.3);g.restore()
    }
    const a=left+r,b=right-r;
    for(let i=0;i<12;i++){
      const y=mid+(i-5.5)*H/13;
      g.lineWidth=.7;g.strokeStyle='rgba(118,178,222,.12)';line(g,a,y,b,y);
    }
    for(let j=0;j<5;j++){
      const y=mid+(j-2)*H/6;
      let x0=left-r-5,dx=min(w*.1,52);
      const fade=g.createLinearGradient(x0-dx,y,x0,y);
      fade.addColorStop(0,'#ff650000');fade.addColorStop(1,'#ffbb75ef');
      g.lineWidth=1.65;g.strokeStyle=fade;g.beginPath();
      for(let k=0;k<34;k++){let xx=x0-dx+k*dx/33,yy=y+2.25*sin(k*.365-t*3);if(k)g.lineTo(xx,yy);else g.moveTo(xx,yy)}
      g.stroke()
    }
    body(left,1,true);body(right,-1,false);
    if(assisted)for(const [u,v,p] of ions){
      let x=a+(b-a)*u+2.1*sin(t+p),y=mid+(v-.5)*H+2*cos(p+t);
      g.fillStyle='#ffb86324';disk(g,x,y,8);g.strokeStyle='#ffbe78';g.lineWidth=1.4;
      line(g,x-3.1,y,x+3.1,y);line(g,x,y-3.1,x,y+3.1)
    }
    for(const [u,v,s,p,d] of electrons){
      const tau=(u+t*s*.362)%1;
      const turns=d<(assisted?.16:.69);
      const f=turns?(.18+.27*d)*sin(tau*PI):tau*(.57+.43*tau);
      const y=mid+(v-.5)*H+2.9*sin(tau*PI+p),x=a+(b-a)*f;
      const sign=turns&&tau>.5?-1:1,len=min((b-a)*.095,16);
      const tail=clamp(x-sign*len,a,b);
      const grad=g.createLinearGradient(tail,y,x,y);grad.addColorStop(0,'#68befd00');grad.addColorStop(1,'#94dbffbf');g.strokeStyle=grad;g.lineWidth=1;
      line(g,tail,y,x,y);
      g.fillStyle='#65c8ff27';disk(g,x,y,4.35);g.fillStyle='#b5ebff';disk(g,x,y,1.9)
    }
    g.textAlign='center';g.textBaseline='middle';g.font='500 14px Inter, Arial, sans-serif';
    g.fillStyle='#ffc291';g.fillText('Emitter',left,mid-H/2-pad-11);
    g.fillStyle='#9bd8ff';g.fillText('Collector',right,mid-H/2-pad-11);
    g.fillStyle='#c2d2e1';g.fillText(assisted?'Partial charge compensation':'Space charge',w/2,mid+H/2+pad+10)
  }
  const el=id=>document.getElementById(id);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const saveData=Boolean(navigator.connection?.saveData);
  // Each illustration owns its own clock. A hidden scene consumes no animation frames.
  function drive(target,button,draw,seconds,description,autoplay=false) {
    let visible=false, requested=autoplay && !reduced.matches && !saveData;
    let time=target.id==='plot'?seconds:0, frameId=0,last=0;
    const isScan=target.id==='plot';
    const interval=target.id==='torus'?40:27;
    const active=()=>visible && requested && !document.hidden && !document.querySelector('dialog[open]');
    function sync() {
      const playing=active();
      const word=playing?'Pause':isScan?'Scan':time>=seconds?'Replay':'Play';
      button.querySelector('span').textContent=word;
      button.classList.toggle('running',playing);
      button.setAttribute('aria-label',word+' '+description);
      if(playing && !frameId){last=0;frameId=requestAnimationFrame(frame);}
      if(!playing && frameId){cancelAnimationFrame(frameId);frameId=0;}
    }
    function frame(ts) {
      frameId=0;
      if(!active()){sync();return;}
      if(!last)last=ts;
      const dt=ts-last;
      if(dt>=interval){
        time=min(seconds,time+min(100,dt)/1000);
        last=ts;
        draw(time);
      }
      if(time>=seconds){requested=false;sync();return;}
      frameId=requestAnimationFrame(frame);
    }
    function play(){
      if(time>=seconds)time=0;
      requested=true;
      draw(time);
      sync();
    }
    function pause(){requested=false;sync();}
    function seek(t){pause();time=clamp(t,0,seconds);draw(time);sync();}
    button.addEventListener('click',()=>active()?pause():play());
    reduced.addEventListener('change',pause);
    document.addEventListener('visibilitychange',sync);
    document.querySelectorAll('dialog').forEach(dialog=>new MutationObserver(sync).observe(dialog,{attributes:true,attributeFilter:['open']}));
    if('IntersectionObserver' in window) {
      new IntersectionObserver(([e])=>{
        visible=e.isIntersecting;
        sync();
      },{threshold:0}).observe(target);
    } else visible=true;
    draw(time);sync();
    return {redraw:()=>draw(time),play,pause,seek};
  }
  function surface(id,button,renderer,duration,description){
    const cv=el(id),g=cv.getContext('2d');
    let w=0,h=0;
    function draw(t){
      if(!w||!h||!g)return;
      g.clearRect(0,0,w,h);
      renderer(g,w,h,t);
    }
    const control=drive(cv,el(button),draw,duration,description,true);
    function size(){
      const box=cv.getBoundingClientRect();
      if(!box.width || !box.height || !g)return;
      w=box.width;h=box.height;
      const d=min(devicePixelRatio||1,2);
      cv.width=Math.round(w*d);cv.height=Math.round(h*d);
      g.setTransform(d,0,0,d,0,0);
      control.redraw();
    }
    if('ResizeObserver' in window) new ResizeObserver(size).observe(cv);
    else window.addEventListener('resize',size);
    size();
    document.fonts?.ready.then(control.redraw);
    return control;
  }

  const ring=surface('torus','ring-play',torus,23,'ring animation');
  const cv=el('torus');
  let grab=null,dragFrame=0;
  document.querySelectorAll('[data-turn]').forEach(b=>b.addEventListener('click',()=>{
    ring.pause();hand+=.65*Number(b.dataset.turn);ring.redraw();
  }));
  cv.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    ring.pause();cv.setPointerCapture(e.pointerId);
    grab={x:e.clientX,y:e.clientY,a:hand,b:lean};
  });
  cv.addEventListener('pointermove',e=>{
    if(!grab||!cv.hasPointerCapture(e.pointerId))return;
    hand=grab.a+(e.clientX-grab.x)/cv.clientWidth*T;
    lean=clamp(grab.b+(e.clientY-grab.y)/cv.clientHeight,-.4,.4);
    if(!dragFrame)dragFrame=requestAnimationFrame(()=>{dragFrame=0;ring.redraw();});
  });
  cv.addEventListener('lostpointercapture',()=>{grab=null;});
  const plates=surface('plates','plate-play',scheme,14,'operating principle');
  const switches=document.querySelectorAll('[data-ions]');
  switches.forEach(b=>b.addEventListener('click',()=>{
    assisted=b.dataset.ions==='1';
    switches.forEach(a=>a.setAttribute('aria-pressed',String(a===b)));
    el('ions').hidden=!assisted;
    el('effect').textContent=assisted?'Positive ions can reduce the barrier to collection.':'Electron space charge can push emitted electrons back.';
    el('plates').setAttribute('aria-label',assisted?'Schematic of electrons and positive ions between the hot emitter and the collector.':'Schematic of electrons in the gap without compensating positive ions.');
    plates.seek(0);
    if(!reduced.matches)plates.play();
  }));
  // Sweep only the guide across the original published-for-review PNG.
  // No trajectory samples are inferred from the image.
  const plot=el('plot'), scrub=el('scrub'), duration=7;
  const scan=drive(plot,el('scan'),t=>{
    const s=t/duration;
    plot.style.setProperty('--at',(1.26+97.06*s)+'%');
    scrub.value=Math.round(s*1100);
    const value=(scrub.value/1000).toFixed(3);
    scrub.setAttribute('aria-valuetext',value+' normalized time');
    el('clock').value=value;
  },duration,'trajectory comparison');
  scrub.addEventListener('input',()=>scan.seek(duration*Number(scrub.value)/1100));
  scrub.addEventListener('pointerdown',scan.pause);
  function setGuide(e){
    const rect=plot.getBoundingClientRect();
    scan.seek(duration*((e.clientX-rect.left)/rect.width-.0126)/.9706);
  }
  plot.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    plot.setPointerCapture(e.pointerId);
    setGuide(e);
  });
  plot.addEventListener('pointermove',e=>{if(plot.hasPointerCapture(e.pointerId))setGuide(e);});
})();
