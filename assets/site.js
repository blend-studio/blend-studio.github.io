'use strict';
{
  // 영상·이미지 우클릭·길게 누르기 메뉴 막기
  document.addEventListener('dragstart', (ev) => { if (ev.target.closest('img, video')) ev.preventDefault(); });
  document.addEventListener('contextmenu', (ev) => { if (ev.target.closest('video, .vwrap, img')) ev.preventDefault(); });

  // 유튜브 영상: 유튜브 기본 화면은 가리고 자체 컨트롤(재생/정지·진행바·전체화면)로 움직입니다
  const yts = [...document.querySelectorAll('.yt[data-yt]')];
  if (yts.length) {
    const setup = () => yts.forEach((box) => {
      const iframe = box.querySelector('iframe');
      const bar = box.querySelector('.yt-bar');
      const fill = box.querySelector('.yt-fill');
      const playBtn = box.querySelector('.yt-play');
      const fsBtn = box.querySelector('.yt-fs');
      let player = null;
      let dragging = false;
      const paused = () => box.classList.contains('is-paused');
      const setPaused = (v) => {
        box.classList.toggle('is-paused', v);
        if (playBtn) playBtn.setAttribute('aria-label', v ? '재생' : '일시정지');
      };
      const toggle = () => { if (!player) return; if (paused()) player.playVideo(); else player.pauseVideo(); };
      player = new YT.Player(iframe, {
        events: {
          onReady: () => { player.mute(); player.seekTo(0, true); player.playVideo(); },
          onStateChange: (ev) => {
            if (ev.data === YT.PlayerState.PLAYING) { box.classList.add('is-on'); setPaused(false); }
            else if (ev.data === YT.PlayerState.PAUSED) setPaused(true);
            else if (ev.data === YT.PlayerState.ENDED) { player.seekTo(0, true); player.playVideo(); }
          },
        },
      });
      if (!bar) return;
      const tick = () => {
        if (player && player.getDuration && !dragging) {
          const d = player.getDuration() || 0;
          const pct = d ? (player.getCurrentTime() / d) * 100 : 0;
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
        const d = player && player.getDuration ? player.getDuration() : 0;
        if (d) player.seekTo(f * d, true);
      };
      bar.addEventListener('pointerdown', (ev) => { dragging = true; bar.setPointerCapture(ev.pointerId); seekAt(ev.clientX); });
      bar.addEventListener('pointermove', (ev) => { if (dragging) seekAt(ev.clientX); });
      const end = () => { dragging = false; };
      bar.addEventListener('pointerup', end);
      bar.addEventListener('pointercancel', end);
      bar.addEventListener('keydown', (ev) => {
        if (!player || !player.getDuration) return;
        const step = ev.key === 'ArrowRight' ? 3 : ev.key === 'ArrowLeft' ? -3 : 0;
        if (step) { ev.preventDefault(); player.seekTo(Math.max(0, player.getCurrentTime() + step), true); }
      });
      playBtn.addEventListener('click', (ev) => { ev.stopPropagation(); toggle(); });
      // 화면을 누르면 재생/정지 (터치 기기에서는 첫 터치에 컨트롤만 보여줌)
      let hideT = 0;
      box.addEventListener('click', (ev) => {
        if (ev.target.closest('.yt-ctl')) return;
        if (matchMedia('(hover: none)').matches && !box.classList.contains('show-ctl')) {
          box.classList.add('show-ctl');
        } else toggle();
        clearTimeout(hideT);
        hideT = setTimeout(() => box.classList.remove('show-ctl'), 3000);
      });
      // 전체화면: 지원하면 실제 전체화면, 아이폰처럼 안 되면 화면 꽉 채우기
      const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
      fsBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        if (fsEl()) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
        if (box.classList.contains('is-full')) { box.classList.remove('is-full'); document.body.style.overflow = ''; return; }
        const req = box.requestFullscreen || box.webkitRequestFullscreen;
        if (req) req.call(box);
        else { box.classList.add('is-full'); document.body.style.overflow = 'hidden'; }
      });
      document.addEventListener('keydown', (ev) => {
        if (ev.key === 'Escape' && box.classList.contains('is-full')) { box.classList.remove('is-full'); document.body.style.overflow = ''; }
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

  // Works 카테고리 탭 (?c=PRODUCT%20IMAGE 로 바로 열기)
  const tabs = document.querySelector('.tabs');
  if (tabs) {
    const cards = [...document.querySelectorAll('.card')];
    const empty = document.querySelector('.empty');
    const apply = (c) => {
      let shown = 0;
      for (const b of tabs.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.c === c));
      for (const card of cards) {
        const ok = c === 'ALL' || card.dataset.cats.split(' ').includes(c.replace(/ /g, '_'));
        card.hidden = !ok;
        if (ok) shown++;
      }
      if (empty) empty.hidden = shown > 0;
    };
    tabs.addEventListener('click', (ev) => {
      const b = ev.target.closest('button');
      if (!b) return;
      apply(b.dataset.c);
      const u = new URL(location.href);
      if (b.dataset.c === 'ALL') u.searchParams.delete('c'); else u.searchParams.set('c', b.dataset.c);
      history.replaceState(null, '', u);
    });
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
        `회사·브랜드: ${d.get('company') || '-'}`,
        `문의 항목: ${d.get('subject')}`,
        '',
        String(d.get('message')),
      ].join('\n');
      location.href = `mailto:rgbblend@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      const note = form.querySelector('.note');
      if (note) note.textContent = '메일 앱이 열리면 내용을 확인하고 보내주세요. 열리지 않으면 rgbblend@gmail.com 으로 직접 보내주세요.';
    });
  }
}
