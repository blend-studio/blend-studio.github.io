'use strict';
{
  // 영상·이미지 우클릭·길게 누르기 메뉴 막기
  document.addEventListener('dragstart', (ev) => { if (ev.target.closest('img, video')) ev.preventDefault(); });
  document.addEventListener('contextmenu', (ev) => { if (ev.target.closest('video, .vwrap, img')) ev.preventDefault(); });

  // 상단 영상: 자체 컨트롤(재생/정지·진행바·전체화면)
  const ASSETS = new URL('.', document.currentScript ? document.currentScript.src : location.href).href;
  const wire = (box, api) => {
    const bar = box.querySelector('.yt-bar');
    if (!bar) return;
    const fill = box.querySelector('.yt-fill');
    const playBtn = box.querySelector('.yt-play');
    const fsBtn = box.querySelector('.yt-fs');
    let dragging = false;
    let hideT = 0;
    const toggle = () => { if (box.classList.contains('is-paused')) api.play(); else api.pause(); };
    const tick = () => {
      if (!dragging) {
        const d = api.duration() || 0;
        const pct = d ? (api.time() / d) * 100 : 0;
        fill.style.width = pct + '%';
        bar.setAttribute('aria-valuenow', String(Math.round(pct)));
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    const seekAt = (x) => {
      const r = bar.getBoundingClientRect();
      const f = Math.min(1, Math.max(0, (x - r.left) / r.width));
      fill.style.width = f * 100 + '%';
      const d = api.duration();
      if (d) api.seek(f * d);
    };
    bar.addEventListener('pointerdown', (ev) => { dragging = true; bar.setPointerCapture(ev.pointerId); seekAt(ev.clientX); });
    bar.addEventListener('pointermove', (ev) => { if (dragging) seekAt(ev.clientX); });
    const end = () => { dragging = false; };
    bar.addEventListener('pointerup', end);
    bar.addEventListener('pointercancel', end);
    bar.addEventListener('keydown', (ev) => {
      const step = ev.key === 'ArrowRight' ? 3 : ev.key === 'ArrowLeft' ? -3 : 0;
      if (step) { ev.preventDefault(); api.seek(Math.max(0, api.time() + step)); }
    });
    playBtn.addEventListener('click', (ev) => { ev.stopPropagation(); toggle(); });
    const big = box.querySelector('.yt-big');
    if (big) big.addEventListener('click', (ev) => { ev.stopPropagation(); toggle(); box.classList.add('show-ctl'); clearTimeout(hideT); hideT = setTimeout(() => box.classList.remove('show-ctl'), 2000); });
    // 화면을 누르면 재생/정지 (터치 기기에서는 첫 터치에 버튼만 보여줌)
    box.addEventListener('click', (ev) => {
      if (ev.target.closest('.yt-ctl')) return;
      if (matchMedia('(hover: none)').matches && !box.classList.contains('show-ctl')) box.classList.add('show-ctl');
      else toggle();
      clearTimeout(hideT);
      hideT = setTimeout(() => box.classList.remove('show-ctl'), 3000);
    });
    // 전체화면: 지원하면 실제 전체화면, 아이폰처럼 안 되면 화면 꽉 채우기
    const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
    const unfill = () => { box.classList.remove('is-full'); document.body.style.overflow = ''; };
    fsBtn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      if (fsEl()) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
      if (box.classList.contains('is-full')) { unfill(); return; }
      const req = box.requestFullscreen || box.webkitRequestFullscreen;
      if (req) req.call(box);
      else { box.classList.add('is-full'); document.body.style.overflow = 'hidden'; }
    });
    document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && box.classList.contains('is-full')) unfill(); });
  };
  const setPaused = (box, v) => {
    box.classList.toggle('is-paused', v);
    const b = box.querySelector('.yt-play');
    if (b) b.setAttribute('aria-label', v ? '재생' : '일시정지');
  };

  // 사이트에 올린 HLS 스트리밍 영상
  const vps = [...document.querySelectorAll('.vp video[data-hls]')];
  if (vps.length) {
    const attach = (video) => {
      const box = video.closest('.vp');
      const src = new URL(video.dataset.hls, location.href).href;
      if (window.Hls && window.Hls.isSupported()) {
        const hls = new window.Hls({ startPosition: 0, capLevelToPlayerSize: true });
        hls.loadSource(src);
        hls.attachMedia(video);
      } else {
        video.src = src;
      }
      video.muted = true;
      // 첫 프레임이 실제로 그려진 뒤에 덮개(첫 장면 이미지)를 걷어서 검은 화면이 보이지 않게
      const reveal = () => {
        if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(() => box.classList.add('is-on'));
        else box.classList.add('is-on');
      };
      video.addEventListener('playing', () => { setPaused(box, false); reveal(); });
      // 뒤로/앞으로 가기로 돌아왔을 때: 덮개를 다시 씌우고 처음부터 재생
      window.addEventListener('pageshow', (ev) => {
        if (!ev.persisted) return;
        box.classList.remove('is-on');
        try { video.currentTime = 0; } catch (_) {}
        const pp = video.play(); if (pp && pp.catch) pp.catch(() => {});
      });
      video.addEventListener('pause', () => setPaused(box, true));
      const p = video.play();
      if (p && p.catch) p.catch(() => setPaused(box, true));
      wire(box, {
        play: () => video.play(),
        pause: () => video.pause(),
        time: () => video.currentTime || 0,
        duration: () => (isFinite(video.duration) ? video.duration : 0),
        seek: (t) => { video.currentTime = t; },
      });
    };
    const native = vps[0].canPlayType('application/vnd.apple.mpegurl') && !(window.MediaSource || window.ManagedMediaSource);
    if (native) vps.forEach(attach);
    else {
      const tag = document.createElement('script');
      tag.src = ASSETS + 'hls.light.min.js';
      tag.onload = () => vps.forEach(attach);
      tag.onerror = () => vps.forEach(attach);
      document.head.appendChild(tag);
    }
  }

  // 유튜브 영상 (stream이 없는 프로젝트용): 유튜브 기본 화면은 잘라서 가림
  const yts = [...document.querySelectorAll('.yt[data-yt]')];
  if (yts.length) {
    const setup = () => yts.forEach((box) => {
      const player = new YT.Player(box.querySelector('iframe'), {
        events: {
          onReady: () => { player.mute(); player.seekTo(0, true); player.playVideo(); },
          onStateChange: (ev) => {
            if (ev.data === YT.PlayerState.PLAYING) { box.classList.add('is-on'); setPaused(box, false); }
            else if (ev.data === YT.PlayerState.PAUSED) setPaused(box, true);
            else if (ev.data === YT.PlayerState.ENDED) { player.seekTo(0, true); player.playVideo(); }
          },
        },
      });
      wire(box, {
        play: () => player.playVideo && player.playVideo(),
        pause: () => player.pauseVideo && player.pauseVideo(),
        time: () => (player.getCurrentTime ? player.getCurrentTime() : 0),
        duration: () => (player.getDuration ? player.getDuration() : 0),
        seek: (t) => player.seekTo && player.seekTo(t, true),
      });
    });
    if (window.YT && window.YT.Player) setup();
    else {
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => { if (prev) prev(); setup(); };
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      document.head.appendChild(tag);
    }
  }

  // 화살표 버튼: 누르면 화살표가 옆으로 밀려나며 사라진 뒤 이동
  document.addEventListener('click', (ev) => {
    const a = ev.target.closest('a.btn, a.btn-line');
    if (!a || !a.querySelector('.send-a') || ev.metaKey || ev.ctrlKey || ev.shiftKey || a.target === '_blank') return;
    ev.preventDefault();
    a.classList.add('is-going');
    setTimeout(() => { location.href = a.href; }, 450);
  });
  window.addEventListener('pageshow', () => document.querySelectorAll('.is-going').forEach((x) => x.classList.remove('is-going')));

  // Works 카테고리 탭 (?c=PRODUCT%20IMAGE 로 바로 열기)
  const tabs = document.querySelector('.tabs');
  if (tabs) {
    const cards = [...document.querySelectorAll('.card')];
    const empty = document.querySelector('.empty');
    const sel = tabs.querySelector('.tabsel');
    const apply = (c) => {
      let shown = 0;
      for (const b of tabs.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.c === c));
      if (sel) sel.value = c;
      for (const card of cards) {
        const ok = c === 'ALL' || card.dataset.cats.split(' ').includes(c.replace(/ /g, '_'));
        card.hidden = !ok;
        if (ok) shown++;
      }
      if (empty) empty.hidden = shown > 0;
    };
    const pick = (c) => {
      apply(c);
      const u = new URL(location.href);
      if (c === 'ALL') u.searchParams.delete('c'); else u.searchParams.set('c', c);
      history.replaceState(null, '', u);
    };
    tabs.addEventListener('click', (ev) => {
      const b = ev.target.closest('button');
      if (b) pick(b.dataset.c);
    });
    // 모바일: 드롭다운
    if (sel) sel.addEventListener('change', () => pick(sel.value));
    const start = new URLSearchParams(location.search).get('c');
    if (start && tabs.querySelector(`button[data-c="${CSS.escape(start)}"]`)) apply(start);
  }

  // Contact: 서버 없이 메일 앱으로 작성된 문의를 엽니다
  const form = document.getElementById('contact-form');
  if (form) {
    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const d = new FormData(form);
      const subject = `[BLEND STUDIO 문의] ${d.get('subject')} — ${d.get('name')}`;
      const body = [
        `이름: ${d.get('name')}`,
        `이메일: ${d.get('email')}`,
        `연락처: ${d.get('phone') || '-'}`,
        `회사·브랜드: ${d.get('company') || '-'}`,
        `문의 항목: ${d.get('subject')}`,
        '',
        String(d.get('message')),
      ].join('\n');
      const sb = form.querySelector('.send');
      if (sb) { sb.classList.add('is-going'); setTimeout(() => sb.classList.remove('is-going'), 1200); }
      location.href = `mailto:rgbblend@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      const note = form.querySelector('.note');
      if (note) note.textContent = '메일 앱이 열리면 내용을 확인하고 보내주세요. 열리지 않으면 rgbblend@gmail.com 으로 직접 보내주세요.';
    });
  }
}
