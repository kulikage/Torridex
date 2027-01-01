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

  const video = byId('orbiter');
  const rotate = byId('rotate');
  function fallback() {
    video.pause();
    rotate.hidden = true;
    const poster = new Image();
    poster.alt = video.getAttribute('aria-label');
    poster.src = video.poster;
    video.replaceWith(poster);
  }
  video.querySelector('source').addEventListener('error', fallback, {once:true});
  video.muted = true;
  const rotateRequest = player(video, rotate, 'spacecraft rotation', () => {
    video.play().catch(error => {
      if (error.name !== 'AbortError') rotateRequest(false);
    });
  }, () => video.pause(), !navigator.connection?.saveData);

  const chain = byId('architecture');
  player(chain, byId('flow-play'), 'energy flow',
    () => chain.classList.add('running'),
    () => chain.classList.remove('running'), true);
  const sources = [...chain.querySelectorAll('[data-source]')];
  const rep = {
    name: byId('source-name').textContent, heat: byId('heat-kind').textContent,
    title: byId('path-title').textContent, copy: byId('path-copy').textContent
  };
  const nep = {
    name: 'Fission reactor', heat: 'Reactor heat', title: 'Nuclear electric propulsion (NEP)',
    copy: 'An orbital tug could draw on reactor heat to power electric thrusters for long periods while its guidance and communications systems stay online.'
  };
  for (const button of sources) button.addEventListener('click', () => {
    const selected = button.dataset.source === 'nep' ? nep : rep;
    sources.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
    byId('source-name').textContent = selected.name;
    byId('heat-kind').textContent = selected.heat;
    byId('path-title').textContent = selected.title;
    byId('path-copy').textContent = selected.copy;
    byId('decay-symbol').style.display = selected === nep ? 'none' : '';
    byId('reactor-symbol').style.display = selected === nep ? '' : 'none';
  });

  const journey = byId('journey');
  const slider = byId('distance-slider');
  const planets = [...journey.querySelectorAll('[data-au]')];
  const orbit = planets.map(b => Number(b.dataset.au));
  const names = planets.map(b => b.querySelector('b').textContent);
  const limit = Number(slider.max);
  const interval = limit / (orbit.length - 1);
  function showDistance(step) {
    // Equal space for each interval. Interpolate distance, then apply 1 / r².
    const pos = step / interval;
    const i = Math.min(Math.floor(pos), orbit.length - 2);
    const d = orbit[i] + (orbit[i+1] - orbit[i]) * (pos - i);
    const flux = 100 / (d*d);
    const percent = flux === 100 ? '100' : flux.toPrecision(3);
    const name = names[pos];
    const place = name ? 'At ' + name : 'At ' + d.toFixed(2) + ' AU';
    const factor = Number((d*d).toPrecision(3));
    byId('au').textContent = d.toFixed(2) + ' AU';
    byId('flux').textContent = percent + '%';
    byId('area').textContent = step === 0
      ? 'Earth’s orbit is our reference. At 1 AU, the relative sunlight per unit area is 100%.'
      : place + ', collecting the same amount of sunlight as at Earth takes about ' + factor + ' times the area.';
    slider.value = step;
    slider.setAttribute('aria-valuetext', (name ? name + ', ' : '') + d.toFixed(2) + ' AU, ' + percent + ' percent of sunlight at Earth');
    journey.style.setProperty('--position', step / limit * 100 + '%');
    planets.forEach((b,j) => b.setAttribute('aria-pressed', String(pos === j)));
  }
  let frame, last, position = Number(slider.value);
  function animate(now) {
    if (last !== undefined) position += Math.min(100, now-last) * limit / 18000;
    last = now;
    const step = Math.min(limit, Math.round(position));
    if (step !== Number(slider.value)) showDistance(step);
    if (step >= limit) { position = limit; fly(false); }
    else frame = requestAnimationFrame(animate);
  }
  const fly = player(journey, byId('fly'), 'outward journey', () => {
    if (position >= limit) { position = 0; showDistance(0); }
    last = undefined;
    frame = requestAnimationFrame(animate);
  }, () => cancelAnimationFrame(frame));
  function seek(step) {
    fly(false);
    position = step;
    showDistance(step);
  }
  slider.addEventListener('pointerdown', () => fly(false));
  slider.addEventListener('input', () => seek(Number(slider.value)));
  planets.forEach((b,i) => b.addEventListener('click', () => seek(i*interval)));
  showDistance(position);
})();
