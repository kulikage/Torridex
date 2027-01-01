(() => {
  "use strict";
  const find = s => document.querySelector(s);
  const menu = find('#menu');
  const nav = find('#primary');
  const closeMenu = () => menu.setAttribute('aria-expanded','false');
  menu.addEventListener('click', () => {
    menu.setAttribute('aria-expanded',String(menu.getAttribute('aria-expanded') !== 'true'));
  });
  document.addEventListener('click', e => {
    if(!menu.contains(e.target)) closeMenu();
  });
  document.addEventListener('focusin', e => {
    if(!nav.contains(e.target) && !menu.contains(e.target)) closeMenu();
  });
  document.addEventListener('keydown', e => {
    if(e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
      closeMenu();
      menu.focus();
    }
  });
  matchMedia('(max-width:980px)').addEventListener('change', closeMenu);
  const links = [...nav.querySelectorAll('a')];
  const groups = [...document.querySelectorAll('#main>section')];
  const sectionMap = {problem:'pathways'};
  let scheduled = false;
  function highlight() {
    scheduled = false;
    const section = groups.filter(el=>el.getBoundingClientRect().top <= 155).pop();
    const id = section?.id || '';
    for(const link of links) {
      if(link.hash === '#' + (sectionMap[id] || id)) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    }
  }
  function queue() {
    if (!scheduled) {scheduled=true;requestAnimationFrame(highlight);}
  }
  window.addEventListener('scroll',queue,{passive:true});
  window.addEventListener('resize',queue);
  highlight();

  if('IntersectionObserver' in window) {
    const entry = new IntersectionObserver(entries=>{
      for(const item of entries) if(item.isIntersecting){
        item.target.classList.add('arrive');
        entry.unobserve(item.target);
      }
    },{rootMargin:'0px 0px -5% 0px'});
    document.querySelectorAll('.reveal').forEach(el=>entry.observe(el));
  }

  // Fill only the empty margins with the outermost image colors.
  // The original image is always shown in full by the <picture> above this layer.
  for(const tile of document.querySelectorAll('.render')) {
    const img=tile.querySelector('img');
    const layer=document.createElement('canvas');
    layer.className='matte';
    layer.setAttribute('aria-hidden','true');
    tile.prepend(layer);
    function fit(){
      if(!img.naturalWidth || !tile.clientWidth || !tile.clientHeight)return;
      const w=layer.width=tile.clientWidth,h=layer.height=tile.clientHeight;
      const g=layer.getContext('2d');
      if(!g)return;
      const sw=img.naturalWidth,sh=img.naturalHeight;
      const k=.95*Math.min(w/sw,h/sh);
      const x=(w-k*sw)/2,y=(h-k*sh)/2;
      g.drawImage(img,0,0,sw,1,x,0,sw*k,y+2);
      g.drawImage(img,0,sh-1,sw,1,x,h-y-2,sw*k,y+2);
      g.drawImage(img,0,0,1,sh,0,y,x+2,sh*k);
      g.drawImage(img,sw-1,0,1,sh,w-x-2,y,x+2,sh*k);
      for(const i of [0,1])for(const j of [0,1]){
        g.drawImage(img,i*(sw-1),j*(sh-1),1,1,i*(w-x-1),j*(h-y-1),x+1,y+1);
      }
      // A copy under the edge prevents seams when a dimension falls between pixels.
      g.drawImage(img,x,y,sw*k,sh*k);
    }
    img.addEventListener('load',fit);
    if('ResizeObserver' in window)new ResizeObserver(fit).observe(tile);
    else window.addEventListener('resize',fit);
    fit();
  }

  const viewer=find('#viewer');
  const image=find('#viewer-image');
  function openImage(url, description, title) {
    if(!viewer.showModal){window.open(url,'_blank','noopener');return;}
    image.src=url;
    image.alt=description;
    find('#viewer-name').textContent=title;
    viewer.showModal();
  }
  document.querySelectorAll('.render').forEach(button=>button.addEventListener('click',()=>{
    const src=button.querySelector('img');
    openImage(src.currentSrc || src.src,src.alt,button.dataset.title);
  }));
  find('#close-viewer').addEventListener('click',()=>viewer.close());
  viewer.addEventListener('click',e=>{
    if(e.target!==viewer)return;
    const r=viewer.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)viewer.close();
  });

  const form=find('#contactForm'), topic=find('#type'), send=find('#sendBtn'), status=find('#formStatus');
  if(!form)return; // Secondary pages link to the main contact form.
  // Offline copies and test hosts always perform client-side checks only.
  const live=['torridex.com','www.torridex.com'].includes(location.hostname) &&
    location.protocol==='https:' && !document.documentElement.hasAttribute('data-preview');
  const label=live?'Send inquiry':'Check form';
  const previewNote='Preview only. This form checks your entries without sending them.';
  if(!live) {form.removeAttribute('action');status.textContent=previewNote;}
  send.textContent=label;
  send.disabled=false;
  for(const link of document.querySelectorAll('[data-inquiry]')){
    link.addEventListener('click',()=>{
      const selected=[...topic.options].find(el=>el.dataset.id===link.dataset.inquiry);
      if(selected)topic.value=selected.value;
      status.dataset.kind='';
      status.textContent=live?'':previewNote;
    });
  }
  form.addEventListener('input',e=>{
    if(!send.disabled){
      status.textContent=live?'':previewNote;
      status.dataset.kind='';
    }
    e.target.setCustomValidity('');
  });
  form.addEventListener('submit',async e=>{
    e.preventDefault();
    if(send.disabled)return;
    for(const field of [find('#name'),find('#message')]){
      field.setCustomValidity(field.value.trim()?'':'Please complete this field.');
    }
    if(!form.reportValidity())return;
    if(!live){
      status.dataset.kind='success';
      status.textContent='Your entries look complete. Nothing was sent in this preview.';
      return;
    }
    const data=new FormData(form);
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),20000);
    send.disabled=true;
    send.textContent='Sending…';
    status.textContent='';
    try {
      const response=await fetch(form.action,{method:'POST',body:data,headers:{Accept:'application/json'},signal:controller.signal});
      if(!response.ok)throw new Error('Unconfirmed');
      status.dataset.kind='success';
      status.textContent='Thank you. Your inquiry has been sent.';
      form.reset();
    } catch(err) {
      status.dataset.kind='error';
      status.textContent='We could not confirm delivery. Please contact nikolai@kdyn.tech directly.';
    } finally {
      clearTimeout(timer);
      send.disabled=false;
      send.textContent=label;
    }
  });
})();
