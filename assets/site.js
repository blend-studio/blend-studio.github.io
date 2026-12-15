'use strict';
{
  // 영상·이미지 우클릭·길게 누르기 메뉴 막기
  document.addEventListener('dragstart', (ev) => { if (ev.target.closest('img, video')) ev.preventDefault(); });
  document.addEventListener('contextmenu', (ev) => { if (ev.target.closest('video, .vwrap, img')) ev.preventDefault(); });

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
