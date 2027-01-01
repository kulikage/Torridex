(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const viewer = byId('viewer');
  const motion = [];
  // Keep the user's preference separate from pauses caused by scrolling or a dialog.
  function player(target, button, name, start, stop, automatic = false) {
    let wantsPlay = automatic && !reduced.matches;
    let visible = !('IntersectionObserver' in window);
    let playing = false;
    function sync() {
      const next = wantsPlay && visible && !document.hidden && !viewer.open;
      if (next === playing) return;
      playing = next;
      button.classList.toggle('running', playing);
      button.textContent = playing ? 'Pause' : 'Play';
      button.setAttribute('aria-label', button.textContent + ' ' + name);
      if (playing) start(); else stop();
    }
    function request(value) {
      wantsPlay = value;
      sync();
    }
    motion.push(sync);
    button.addEventListener('click', () => request(!wantsPlay));
    reduced.addEventListener('change', () => request(false));
    if (!visible) {
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        sync();
      }).observe(target);
    }
    sync();
    return request;
  }
  const syncAll = () => motion.forEach(sync => sync());
  document.addEventListener('visibilitychange', syncAll);
  new MutationObserver(syncAll).observe(viewer, {attributes:true, attributeFilter:['open']});

  const all = selector => [...document.querySelectorAll(selector)];
  // The turntable is rendered from a single model. Each end has the same silhouette.
  const video = byId('sentinel');
  const stage = video.parentElement;
  const rotate = byId('rotate');
  video.muted = true;
  const setRotation = player(stage, rotate, 'Sentinel rotation', () => {
    video.play().catch(error => {
      if(error.name !== 'AbortError') setRotation(false);
    });
  }, () => video.pause(), !navigator.connection?.saveData);
  let still, requested, dragging;
  const wrap = n => Math.abs(n - Math.round(n)) < 1e-7 ? 0 : n - Math.floor(n);
  function seek(fraction) {
    requested = wrap(fraction);
    if(still) {
      const photos = ['view','end','side'];
      still.src = 'assets/sentinel/' + photos[Math.round(requested * 3) % 3] + '.webp';
    } else if(video.duration > 0 && Number.isFinite(video.duration)) {
      video.currentTime = Math.min(video.duration - .025, requested * video.duration);
      requested = undefined;
    } else if(video.preload === 'none') {
      video.preload = 'auto';
      video.load();
    }
  }
  const angle = () => requested ?? (video.currentTime / video.duration || 0);
  function fallback(){
    if(still) return;
    setRotation(false);
    rotate.hidden = true;
    still = new Image();
    still.width = 900;
    still.height = 620;
    still.alt = 'Alternate views of the Sentinel concept';
    video.replaceWith(still);
    byId('rotate-hint').textContent = 'Change view';
    seek(requested ?? 0);
  }
  video.addEventListener('loadedmetadata', () => {
    if(requested !== undefined) seek(requested);
  });
  video.querySelector('source').addEventListener('error', fallback, {once:true});
  video.addEventListener('error',fallback,{once:true});
  if(!video.canPlayType('video/mp4') || video.error) fallback();
  function turn(direction){
    setRotation(false);
    seek(angle() + direction / (still ? 3 : 12));
  }
  byId('prev-angle').addEventListener('click', () => turn(-1));
  byId('next-angle').addEventListener('click', () => turn(1));
  stage.addEventListener('pointerdown', e => {
    if(!e.isPrimary || e.button !== 0) return;
    dragging = {x:e.clientX, y:e.clientY, id:e.pointerId, moved:false};
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener('pointermove', e => {
    if(dragging?.id !== e.pointerId) return;
    const dx = e.clientX - dragging.x;
    if(!dragging.moved) {
      if(Math.abs(dx) < 4 || Math.abs(dx) < Math.abs(e.clientY - dragging.y)) return;
      setRotation(false);
      dragging.start = angle();
      dragging.moved = true;
    }
    seek(dragging.start + dx / stage.clientWidth);
  });
  stage.addEventListener('lostpointercapture', () => { dragging = null; });

  const study = byId('study-image'), zoom = byId('study-zoom');
  const choices = all('[data-view]');
  const descriptions = {
    side: [study.alt, byId('view-note').textContent],
    end: ['Circular face with eight perimeter bolts, a central hexagonal fitting and the tips of the surrounding fins',
      'From the end, the circular plate sits inside the outline of the fins. The central fitting and perimeter bolts remain accessible along the axis.'],
    detail: ['Close-up of a fin bank beside the end flange and a straight metal rod',
      'Each bank contains thin, parallel fins. The spaces between them leave room for air to move along the housing in a terrestrial installation.']
  };
  choices.forEach(button => button.addEventListener('click', () => {
    if(button.getAttribute('aria-pressed') === 'true') return;
    const view = button.dataset.view;
    const title = button.textContent;
    choices.forEach(choice => choice.setAttribute('aria-pressed', String(choice === button)));
    zoom.dataset.title = 'TorrideX Sentinel · ' + title;
    zoom.setAttribute('aria-label', 'Enlarge Sentinel ' + title.toLowerCase());
    study.alt = descriptions[view][0];
    study.classList.remove('changed');
    study.classList.toggle('detail', view === 'detail');
    study.onload = () => study.classList.add('changed');
    study.src = 'assets/sentinel/' + view + '.webp';
    byId('view-note').textContent = descriptions[view][1];
  }));

  // Give each drawing its own play state and clock. Off-screen figures stay still.
  function animate(canvas, button, name, paint) {
    const ctx = canvas.getContext('2d');
    let frame = 0, last, time = 0, width, height;
    function draw(){
      if(!width || !height) return;
      ctx.setTransform(canvas.width / width,0,0,canvas.height / height,0,0);
      ctx.clearRect(0,0,width,height);
      ctx.save();
      paint(ctx, width, height, time);
      ctx.restore();
    }
    function size(){
      const ratio = Math.min(2,window.devicePixelRatio || 1);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      if(!width || !height) return;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      draw();
    }
    function tick(now){
      if(last === undefined || now - last >= 1000 / 32){
        if(last !== undefined) time += Math.min(.1,(now-last)/1000);
        last = now;
        draw();
      }
      frame = requestAnimationFrame(tick);
    }
    size();
    if('ResizeObserver' in window) new ResizeObserver(size).observe(canvas);
    else window.addEventListener('resize',size);
    document.fonts?.ready.then(draw);
    player(canvas,button,name,() => {last = undefined; frame = requestAnimationFrame(tick);},
      () => cancelAnimationFrame(frame),true);
    return draw;
  }

  const tau = Math.PI*2;
  // Idealized radial view. The lines illustrate a process, not field measurements.
  function circle(c,x,y,r,fill,stroke,lw=1){
    c.beginPath();
    c.arc(x,y,r,0,tau);
    if(fill){c.fillStyle=fill;c.fill();}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke();}
  }
  function line(c,x0,y0,x1,y1,color,lw=1){
    c.beginPath();
    c.moveTo(x0,y0);
    c.lineTo(x1,y1);
    c.strokeStyle=color;
    c.lineWidth=lw;
    c.stroke();
  }
  const diagram = byId('section-view');
  let charge = true;
  function section(c,w,h,t){
    c.translate(w/2,h/2);
    c.scale(w/600,h/456);
    // The fin stacks and the rods have the same angular spacing as the turntable.
    const sky = c.createRadialGradient(0,0,30,0,0,228);
    sky.addColorStop(0,'#ff924c36');
    sky.addColorStop(.66,'#2d91cb19');
    sky.addColorStop(1,'#499dd400');
    circle(c,0,0,228,sky);
    c.setLineDash([2,6]);
    circle(c,0,0,204,null,'#779abc62');
    c.setLineDash([]);
    for(let j=0;j<8;j++){
      c.save();
      c.rotate(tau*j/8);
      const metal = c.createLinearGradient(140,0,187,0);
      metal.addColorStop(0,'#203b53');
      metal.addColorStop(.5,'#668ea9');
      metal.addColorStop(1,'#c8e3f5');
      c.fillStyle=metal;
      c.fillRect(135,-55,13,110);
      for(let i=0;i<14;i++) c.fillRect(148,-54+8*i,37,4);
      c.rotate(tau/16);
      circle(c,161,0,8,'#1e3749','#9cbbd2',1.5);
      circle(c,161,0,3.5,'#a2c1d7');
      c.restore();
    }
    circle(c,0,0,147,'#17324a','#90c4e1',2);
    circle(c,0,0,134,'#27608b','#559ad0',1);
    const gap=c.createRadialGradient(0,0,56,0,0,124);
    gap.addColorStop(0,'#b6552c');
    gap.addColorStop(.3,'#392832');
    gap.addColorStop(.67,'#11253b');
    gap.addColorStop(1,'#1b5172');
    circle(c,0,0,123,gap,'#8ddfff',3);
    const hot=c.createRadialGradient(-10,-15,2,0,0,62);
    hot.addColorStop(0,'#ffce84');
    hot.addColorStop(.63,'#ff9849');
    hot.addColorStop(1,'#da4e1a');
    circle(c,0,0,61,hot,'#ffc887',3);
    circle(c,0,0,54,null,'#ffe49a99',1);
    c.lineCap='round';
    if(charge){
      for(let j=0;j<14;j++) {
        const a=j*tau/14+.17, r=92+13*Math.cos(3*a+.6*t);
        const x=r*Math.cos(a),y=r*Math.sin(a);
        circle(c,x,y,6.25,'#ffb566');
        line(c,x-3,y,x+3,y,'#58331c',1.6);
        line(c,x,y-3,x,y+3,'#58331c',1.6);
      }
      for(let j=0;j<28;j++){
        const a=tau*j/28+.038, f=(j*.618+t*(.43+.07*Math.sin(j)))%1;
        const r=65+54*f, x=Math.cos(a), y=Math.sin(a);
        c.save();
        c.globalAlpha=.5+.5*Math.sin(Math.PI*f);
        line(c,Math.max(64,r-12)*x,Math.max(64,r-12)*y,x*r,y*r,'#91e5ff96',2.3);
        circle(c,x*r,y*r,4.25,'#a2ecff');
        line(c,x*r-1.9,y*r,x*r+1.9,y*r,'#073453',1.3);
        c.restore();
      }
    }else{
      for(let j=0;j<16;j++){
        c.save();
        c.rotate(tau*j/16+tau/32);
        const f=(.6*t+(j%2)*.46)%1;
        c.globalAlpha=.5+.5*Math.sin(f*Math.PI);
        const rx = 68+48*f;
        line(c,Math.max(rx-14,64),0,rx,0,'#ffae63',3);
        line(c,rx-5,4,rx,0,'#ffe1a6',2.5);
        line(c,rx-5,-4,rx,0,'#ffe1a6',2.5);
        c.restore();
      }
      for(let j=0;j<8;j++){
        c.save();
        c.rotate(tau*j/8);
        for(let i=-1;i<=1;i++){
          const f=(t*.6+i*.22+1)%1;
          const rx=149+65*f, ry=i*24;
          c.globalAlpha=Math.sin(f*Math.PI);
          line(c,rx-14,ry,rx,ry,'#80cdff',3);
          line(c,rx-5,ry+4,rx,ry,'#e2f7ff',2.5);
          line(c,rx-5,ry-4,rx,ry,'#e2f7ff',2.5);
        }
        c.restore();
      }
    }
    c.textAlign='center';
    c.textBaseline='middle';
    c.fillStyle='#492506';
    c.font='600 21px Inter, sans-serif';
    c.fillText('Emitter',0,0);
    // Leaders terminate on the collector and one fin bank, outside the gap.
    c.font='500 20px Inter, sans-serif';
    const label = (x,y,endX,endY,word,color)=>{
      const elbow=endX<0?endX+36:endX-36;
      line(c,x,y,elbow,endY,color,1.5);
      line(c,elbow,endY,endX,endY,color,1.5);
      circle(c,x,y,3.8,color);
      c.fillStyle='#ecf6ff';
      c.fillText(word,endX,endY-17);
    };
    label(-100,-87,-228,-161,'Collector','#87d9ff');
    label(165,39,234,125,'Fins','#b6cee5');
  }
  const redrawSection=animate(diagram,byId('process-play'),'conversion animation',section);
  const modes = all('[data-mode]');
  const chargeText=byId('process-copy').textContent;
  modes.forEach(button=>button.addEventListener('click',()=>{
    charge=button.dataset.mode==='charge';
    modes.forEach(other=>other.setAttribute('aria-pressed', String(other===button)));
    byId('charge-legend').hidden=!charge;
    byId('heat-legend').hidden=charge;
    byId('process-copy').textContent=charge?chargeText:
      'Heat enters at the emitter. The collector and fins carry residual heat away.';
    diagram.setAttribute('aria-label',charge?
      'Schematic electrons cross the gap between emitter and collector while positive ions occupy the gap.':
      'Schematic heat paths from the emitter to the collector and outward through the fins.');
    redrawSection();
  }));

  // A hypothetical load profile, independent of the converter model.
  const interval = byId('interval'), radio = byId('radio'), graph = byId('demand');
  const base = .5, burst = 5, windowSeconds = 300;
  const number = (x, places=2) => String(Number(x.toFixed(places)));
  function demand(){
    const period=Number(interval.value);
    const extra=Number(radio.value);
    const average=base+extra*burst/period;
    return {period,peak:base+extra,average,day:24*average};
  }
  function trace(c,w,h,t){
    const {period,peak,average}=demand();
    const limit=peak<=2?2:peak<=5?5:peak<=10?10:peak<=15?15:peak<=20?20:25;
    const small=w<455;
    const left=small?42:53, right=w-10, bottom=h-29, top=12;
    const x=s=>left+(right-left)*s/windowSeconds;
    const y=p=>bottom-(bottom-top)*p/limit;
    const time=(t%15)*windowSeconds/15;
    c.font=(small?'11px':'13px')+' Inter, sans-serif';
    c.textAlign='right';
    c.textBaseline='middle';
    c.fillStyle='#bacfe2';
    for(let i=0;i<5;i++){
      const val=limit*i/4;
      line(c,left,y(val),right,y(val),'#a6c5e434');
      if(!(i%2)) c.fillText(number(val)+' W',left-6,y(val));
    }
    c.textBaseline='top';
    for(let i=0;i<=5;i++){
      const xx=x(i*60);
      line(c,xx,top,xx,bottom,'#a6c5e427');
      c.textAlign=i===0?'left':i===5?'right':'center';
      c.fillText(i+(i===5?' min':''),xx,bottom+10);
    }
    const fill=c.createLinearGradient(0,top,0,bottom);
    fill.addColorStop(0,'#66c4ff99');
    fill.addColorStop(1,'#1a84d325');
    c.beginPath();
    c.moveTo(left,y(base));
    for(let second=0;second<windowSeconds;second+=period){
      const start=x(second),end=x(Math.min(windowSeconds,second+burst));
      c.lineTo(start,y(base));
      c.lineTo(start,y(peak));
      c.lineTo(end,y(peak));
      c.lineTo(end,y(base));
    }
    c.lineTo(right,y(base));
    c.lineWidth=small?1.65:2.3;
    c.lineJoin='round';
    c.strokeStyle='#83d4ff';
    c.stroke();
    c.lineTo(right,bottom);
    c.lineTo(left,bottom);
    c.closePath();
    c.fillStyle=fill;
    c.fill();
    c.setLineDash([6,5]);
    line(c,left,y(average),right,y(average),'#ffb667',1.8);
    c.setLineDash([]);
    const cursor=x(time), reading=y(time%period<burst?peak:base);
    line(c,cursor,top,cursor,bottom,'#edf9ff9c',1);
    circle(c,cursor,reading,10,'#70cfff41');
    circle(c,cursor,reading,4,'#d6f3ff','#6cc8ff',1.3);
  }
  const redrawTrace=animate(graph,byId('trace-play'),'load animation',trace);
  function update(){
    const {period,peak,average,day}=demand();
    byId('interval-value').textContent=period+' s';
    byId('radio-value').textContent=radio.value+' W';
    interval.setAttribute('aria-valuetext',period+' seconds');
    radio.setAttribute('aria-valuetext',radio.value+' watts');
    byId('peak').textContent=number(peak)+' W';
    byId('mean').textContent=number(average)+' W';
    byId('energy').textContent=number(day,1)+' Wh';
    const note='The radio transmits for '+burst+' seconds every '+(period===60?'minute':period+' seconds')+'.';
    byId('load-note').textContent=note;
    graph.setAttribute('aria-label',note+' The sensor and radio draw '+peak+' watts during transmission and '+base+' watts between reports.');
    redrawTrace();
  }
  [interval,radio].forEach(input=>input.addEventListener('input',update));
  byId('reset-load').addEventListener('click',()=>{
    interval.value=interval.defaultValue;
    radio.value=radio.defaultValue;
    update();
  });
  update();
})();
