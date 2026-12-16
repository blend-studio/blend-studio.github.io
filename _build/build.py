"""BLEND STUDIO 사이트 생성기.

content/projects/<slug>/project.json 을 읽어 홈, Works 목록, 프로젝트 상세, Contact 페이지를 만든다.
프로젝트 미디어(영상·이미지·썸네일)는 works/<slug>/ 에 둔다.
실행: python3 _build/build.py
"""
import html
import json
import os
import urllib.parse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# BASE: 사이트가 하위 경로에 있을 때(예: /temp). OUT: 결과를 쓸 폴더
B = os.environ.get('BASE', '').rstrip('/')
OUT = os.environ.get('OUT', ROOT)
SITE = 'https://blend-studio.github.io'
EMAIL = 'rgbblend@gmail.com'
ADDRESS = '서울시 서초구 강남대로39길 6-7, 146호'
MAP_QUERY = '서울특별시 서초구 강남대로39길 6-7'
CATEGORIES = ['PRODUCT IMAGE', 'AI IMAGE', 'FASHION FILM', 'HOME SHOPPING']
e = html.escape


def load_projects():
    base = os.path.join(ROOT, 'content', 'projects')
    out = []
    for slug in sorted(os.listdir(base)):
        p = os.path.join(base, slug, 'project.json')
        if os.path.isfile(p):
            d = json.load(open(p, encoding='utf-8'))
            d.setdefault('slug', slug)
            out.append(d)
    # 최신 연도·월 순 (date 문자열 내림차순), 같은 값이면 order 필드
    out.sort(key=lambda d: (str(d.get('date', '')), d.get('order', 0)), reverse=True)
    return out


def page(title, body, active='', desc='BLEND STUDIO — 패션 브랜드의 상품 이미지, AI 이미지, 패션 영상'):
    full = 'BLEND STUDIO' if not title else f'{title} — BLEND STUDIO'
    def nav(label, href):
        cur = ' aria-current="page"' if label == active else ''
        return f'<a href="{B}{href}"{cur}>{label}</a>'
    return f'''<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(full)}</title>
<meta name="description" content="{e(desc)}">
<meta property="og:title" content="{e(full)}">
<meta property="og:description" content="{e(desc)}">
<link rel="icon" href="{B}/assets/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@300;400;500&family=Noto+Sans+KR:wght@300;400;500;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="{B}/assets/site.css?v={asset_v('site.css')}">
</head>
<body>
<a class="skip" href="#main">본문 바로가기</a>
<header class="gnb">
<div class="gnb-in">
<span></span>
<a class="logo" href="{B}/" aria-label="BLEND STUDIO 홈"><img class="logo-full" src="{B}/assets/logo-black.svg" alt="BLEND STUDIO" width="154" height="58"><img class="logo-b" src="{B}/assets/b-icon-black.svg" alt="" width="34" height="34"></a>
<nav aria-label="주 메뉴">{nav('WORKS', '/works/')}{nav('CONTACT', '/contact/')}</nav>
</div>
</header>
<main id="main">
{body}
</main>
<footer class="foot">
<div class="foot-in">
<img class="foot-logo" src="{B}/assets/logo-white.svg" alt="BLEND STUDIO" width="154" height="58">
<div class="foot-cols">
<div class="kr"><p class="lab">CONTACT</p><span>{e(ADDRESS)}</span><a href="mailto:{EMAIL}">{EMAIL}</a></div>
</div>
<div class="foot-bot kr"><span>블렌드 스튜디오 · 대표 길영진</span><span>ⓒ BLEND STUDIO. All rights reserved.</span></div>
</div>
</footer>
<script src="{B}/assets/site.js?v={asset_v('site.js')}" defer></script>
</body>
</html>
'''


def asset_v(name):
    """브라우저가 예전 CSS/JS를 캐시해 두지 않도록 파일 내용으로 버전 표시"""
    import hashlib
    with open(os.path.join(ROOT, 'assets', name), 'rb') as f:
        return hashlib.md5(f.read()).hexdigest()[:8]


CTL = ('<button type="button" class="yt-big" aria-label="재생/일시정지"><svg viewBox="0 0 16 16" aria-hidden="true"><path class="i-pause" d="M4 3h3v10H4zM9 3h3v10H9z"/><path class="i-play" d="M4.5 2.5v11l9-5.5z"/></svg></button>'
       '<div class="yt-ctl">'
       '<button type="button" class="yt-play" aria-label="일시정지"><svg viewBox="0 0 16 16" aria-hidden="true"><path class="i-pause" d="M4 3h3v10H4zM9 3h3v10H9z"/><path class="i-play" d="M4 2.5v11l9-5.5z"/></svg></button>'
       '<div class="yt-bar" role="slider" tabindex="0" aria-label="재생 위치" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span class="yt-fill"></span></div>'
       '<button type="button" class="yt-fs" aria-label="전체화면"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4" fill="none" stroke="currentColor" stroke-width="1.5"/></svg></button>'
       '</div>')


def stream_embed(src, poster, title, controls=False):
    """사이트에 올린 HLS 스트리밍 영상. 첫 프레임부터 자동재생·끊김 없는 반복, 우클릭 저장 불가(blob 재생)."""
    return (f'<div class="vwrap yt vp{" yt-has-ctl" if controls else ""}">'
            f'<video data-hls="{src}" poster="{poster}" muted autoplay loop playsinline preload="auto" disablepictureinpicture disableremoteplayback controlslist="nodownload noplaybackrate noremoteplayback" draggable="false" aria-label="{e(title)}"></video>'
            f'<img class="yt-cover" src="{poster}" alt="" draggable="false">'
            f'{CTL if controls else ""}</div>')


def yt_embed(yid, title, poster='', controls=False):
    """유튜브 기본 화면(제목·로고·버튼)은 잘라내 숨기고, 필요하면 자체 컨트롤(재생/정지·진행바·전체화면)을 붙입니다."""
    yid = e(yid)
    q = f'autoplay=1&amp;mute=1&amp;loop=1&amp;playlist={yid}&amp;controls=0&amp;rel=0&amp;playsinline=1&amp;disablekb=1&amp;iv_load_policy=3&amp;fs=0&amp;enablejsapi=1'
    cover = f'<img class="yt-cover" src="{poster}" alt="" draggable="false">' if poster else '<span class="yt-cover"></span>'
    ctl = CTL if controls else ''
    return (f'<div class="vwrap yt{" yt-has-ctl" if controls else ""}" data-yt="{yid}">'
            f'<iframe src="https://www.youtube-nocookie.com/embed/{yid}?{q}" title="{e(title)}" allow="autoplay; encrypted-media" referrerpolicy="strict-origin-when-cross-origin" tabindex="-1"></iframe>'
            f'{cover}{ctl}</div>')


def write(rel, text):
    path = os.path.join(OUT, rel)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    open(path, 'w', encoding='utf-8').write(text)


def card_cats(p):
    """Works 탭 필터용 카테고리(PRODUCT IMAGE / AI IMAGE / FASHION FILM / HOME SHOPPING)."""
    cats = set()
    for c in p.get('categories', []):
        c = c.upper()
        if 'PRODUCT' in c or 'RETOUCH' in c:
            cats.add('PRODUCT IMAGE')
        if 'AI' in c:
            cats.add('AI IMAGE')
        if 'FILM' in c or 'VIDEO' in c:
            cats.add('FASHION FILM')
        if 'HOME SHOPPING' in c or 'HOMESHOPPING' in c:
            cats.add('HOME SHOPPING')
    return sorted(cats)


def build_home(projects):
    first = projects[0]['slug'] if projects else ''
    sections = [
        ('PRODUCT IMAGE', '상품이 가장\n잘 보이는 한 컷', '브랜드 무드에 맞춘 촬영과 리터칭으로\n상세페이지, 스토어, 캠페인에 바로 쓰는 이미지를 만듭니다.', f'{B}/works/{first}/images/{first.split("-")[0]}-03.jpg', 'img'),
        ('AI IMAGE', '브랜드의 얼굴을\nAI로 만듭니다', '실제 모델로 촬영한 뒤, 브랜드에 어울리는 얼굴을 AI로 만들어 제안합니다.\n확정된 얼굴을 모든 컷에 스왑해 시즌 내내 같은 인상으로 이어갑니다.', f'{B}/works/{first}/images/{first.split("-")[0]}-01.jpg', 'img'),
        ('FASHION FILM', '움직일 때\n완성되는 룩', '룩북 영상, 숏폼, 캠페인 필름까지\n시즌의 분위기를 영상으로 담습니다.', f'{B}/works/{first}/hero.mp4', 'video'),
        ('HOME SHOPPING', '방송에 필요한 비주얼을\n한 번에', '촬영부터 AI 이미지, CTA 그래픽까지\n홈쇼핑 방송에 들어가는 비주얼을 한 팀에서 준비합니다.', f'{B}/works/{first}/images/{first.split("-")[0]}-07.jpg', 'img'),
    ]
    sec = ''
    for i, (label, head, body, media, kind) in enumerate(sections):
        pv = (projects[0].get('video') or {}) if projects else {}
        yv = pv.get('youtube')
        if kind == 'video' and pv.get('stream'):
            m = stream_embed(f'{B}/works/{first}/{pv["stream"]}', f'{B}/works/{first}/hero-poster.jpg', label + ' 예시 영상')
        elif kind == 'video' and yv:
            m = yt_embed(yv, label + ' 예시 영상', f'{B}/works/{first}/hero-poster.jpg')
        elif kind == 'video':
            m = f'<div class="vwrap"><video src="{media}" poster="{B}/works/{first}/hero-poster.jpg" autoplay muted loop playsinline controlslist="nodownload noplaybackrate noremoteplayback" disablepictureinpicture disableremoteplayback draggable="false" oncontextmenu="return false" aria-label="{label} 예시 영상"></video></div>'
        else:
            m = f'<img src="{media}" alt="{label} 예시 이미지" loading="lazy">'
        q = urllib.parse.quote(label)
        sec += f'''<section class="cat">
<div class="wrap cat-in">
<div class="cat-txt">
<h2 class="kr">{e(head)}</h2>
<p class="kr">{e(body)}</p>
<a class="btn-line" href="{B}/works/?c={q}"><span class="send-t"><span class="send-l">{label}</span><span class="send-ac"><svg class="send-a" viewBox="0 0.5 15 10" aria-hidden="true"><path d="M0 5h13.5M9.5 1l4 4-4 4"/></svg><svg class="send-a send-g" viewBox="0 0.5 15 10" aria-hidden="true"><path d="M0 5h13.5M9.5 1l4 4-4 4"/></svg></span></span></a>
</div>
<div class="cat-media">{m}</div>
</div>
</section>
'''
    body = f'''<section class="wrap intro">
<p class="eyebrow">BLEND STUDIO <span class="dash">—</span> FASHION · IMAGE · FILM</p>
<h1 class="kr">촬영과 AI를 블렌드해
패션 브랜드에 꼭 맞는
이미지와 영상을 만듭니다</h1>
<a class="btn" href="{B}/works/"><span class="send-t"><span class="send-l">SHOW MORE</span><span class="send-ac"><svg class="send-a" viewBox="0 0.5 15 10" aria-hidden="true"><path d="M0 5h13.5M9.5 1l4 4-4 4"/></svg><svg class="send-a send-g" viewBox="0 0.5 15 10" aria-hidden="true"><path d="M0 5h13.5M9.5 1l4 4-4 4"/></svg></span></span></a>
</section>
{sec}<section class="outro">
<div class="wrap outro-in">
<p class="kr">다음 시즌을 준비하고 있다면,
블렌드 스튜디오와 이야기해 보세요.</p>
<a class="btn kr" href="{B}/contact/"><span class="send-t"><span class="send-l">작업 의뢰하기</span><span class="send-ac"><svg class="send-a" viewBox="0 0.5 15 10" aria-hidden="true"><path d="M0 5h13.5M9.5 1l4 4-4 4"/></svg><svg class="send-a send-g" viewBox="0 0.5 15 10" aria-hidden="true"><path d="M0 5h13.5M9.5 1l4 4-4 4"/></svg></span></span></a>
</div>
</section>'''
    write('index.html', page('', body))


def build_works(projects):
    tabs = ''.join(f'<button type="button" data-c="{c}" aria-pressed="{"true" if c == "ALL" else "false"}">{c}</button>' for c in ['ALL'] + CATEGORIES)
    cards = ''
    for p in projects:
        cats = ' '.join(c.replace(' ', '_') for c in card_cats(p))
        cards += f'''<a class="card" href="{B}/works/{p["slug"]}/" data-cats="{cats}">
<img src="{B}/works/{p["slug"]}/{p.get("thumbnail", "thumbnail.jpg")}" alt="" loading="lazy" width="960" height="1200">
<h2>{e(p["title"])}</h2>
</a>
'''
    body = f'''<div class="wrap page">
<h1 class="ttl">Works</h1>
<div class="tabs" role="group" aria-label="카테고리">{tabs}<select class="tabsel" aria-label="카테고리">{"".join(f"<option>{c}</option>" for c in ["ALL"] + CATEGORIES)}</select></div>
<div class="grid">
{cards}</div>
<p class="empty kr" hidden>이 카테고리의 작업이 곧 추가됩니다.</p>
</div>'''
    write('works/index.html', page('Works', body, 'WORKS'))


def build_project(p, prev, nxt):
    slug = p['slug']
    base = f'{B}/works/{slug}/'
    parts = []
    v = p.get('video')
    if v and v.get('stream'):
        parts.append(stream_embed(base + v['stream'], base + v.get('poster', ''), p['title'] + ' 영상', controls=True))
    elif v and v.get('youtube'):
        parts.append(yt_embed(v['youtube'], p['title'] + ' 영상', base + v['poster'] if v.get('poster') else '', controls=True))
    elif v:
        parts.append(f'<div class="vwrap"><video class="hero" src="{base}{v["file"]}" poster="{base}{v.get("poster", "")}" autoplay muted loop playsinline controlslist="nodownload noplaybackrate noremoteplayback" disablepictureinpicture disableremoteplayback draggable="false" oncontextmenu="return false" aria-label="{e(p["title"])} 영상"></video></div>')
    meta = e(' · '.join(p.get('categories', []))) + ' <span class="dash">—</span> ' + e(str(p.get('date', '')))
    parts.append(f'<div><a class="back" href="{B}/works/">← WORKS</a>\n<h1 class="ptl">{e(p["title"])}</h1>\n<p class="meta">{meta}</p></div>')
    if p.get('description'):
        parts.append(f'<p class="desc kr">{e(p["description"])}</p>')
    rows = ''
    n = 0
    for r in p.get('rows', []):
        cls = 'c3' if r['layout'] == 'three' else 'c2'
        imgs = ''
        for im in r['images']:
            n += 1
            imgs += f'<img src="{base}images/{im["file"]}" width="{im["w"]}" height="{im["h"]}" alt="{e(p.get("client", ""))} 이미지 {n}" loading="lazy">'
        rows += f'<div class="row {cls}">{imgs}</div>\n'
    if rows:
        parts.append(f'<div class="gallery">\n{rows}</div>')
    cr = [('Client', p.get('client', '')), ('Date', str(p.get('date', ''))), ('Work', ', '.join(p.get('work', [])))]
    dl = ''.join(f'<div><dt>{k}</dt><dd class="kr">{e(v)}</dd></div>' for k, v in cr if v)
    parts.append(f'<section class="credit" aria-labelledby="cr"><h2 id="cr">Credit</h2><dl>{dl}</dl></section>')
    def link(q, label, cls):
        if not q:
            return f'<span class="{cls}"></span>'
        return f'<a class="{cls}" href="{B}/works/{q["slug"]}/"><span>{label}</span><span class="kr">{e(q["title"])}</span></a>'
    if prev or nxt:
        parts.append(f'<nav class="pn" aria-label="다른 작업">{link(prev, "← PREV", "pv")}{link(nxt, "NEXT →", "nx")}</nav>')
    body = '<div class="wrap detail">\n' + '\n'.join(parts) + '\n</div>'
    write(f'works/{slug}/index.html', page(p['title'], body, 'WORKS', p.get('description', '')[:150]))


def build_contact():
    mq = urllib.parse.quote(MAP_QUERY)
    body = f'''<div class="wrap page contact">
<div class="c-head">
<h1 class="ttl">Contact</h1>
<p class="lead">Please feel free to contact us.<br>or <a class="plain" href="mailto:{EMAIL}">{EMAIL}</a></p>
<p class="kr sub">문의를 남겨주시면 신속하게 회신 드리겠습니다.</p>
</div>
<form class="c-form kr" id="contact-form">
<label>Name *<input class="f" name="name" type="text" required autocomplete="name"></label>
<label>Email *<input class="f" name="email" type="email" required autocomplete="email"></label>
<label>Phone<input class="f" name="phone" type="tel" autocomplete="tel" inputmode="tel"></label>
<label>Company · Brand<input class="f" name="company" type="text" autocomplete="organization"></label>
<label class="full">Subject<select class="f" name="subject"><option>Product Image</option><option>AI Image</option><option>Fashion Film</option><option>Home Shopping</option><option>기타 문의</option></select></label>
<label class="full">Message *<textarea class="f" name="message" rows="6" required placeholder="작업 목적, 일정, 예산, 참고 레퍼런스를 적어주세요."></textarea></label>
<label class="full chk"><input type="checkbox" required>개인정보 수집·이용에 동의합니다. (회신 목적, 1년 보관)</label>
<button class="btn send" type="submit"><span class="send-t"><span class="send-l">SEND</span><span class="send-ac"><svg class="send-a" viewBox="0 0.5 15 10" aria-hidden="true"><path d="M0 5h13.5M9.5 1l4 4-4 4"/></svg><svg class="send-a send-g" viewBox="0 0.5 15 10" aria-hidden="true"><path d="M0 5h13.5M9.5 1l4 4-4 4"/></svg></span></span></button>
<p class="note full" role="status"></p>
</form>
<section class="loc" aria-labelledby="loc">
<div class="loc-head"><h2 id="loc">Location</h2><p class="kr">{e(ADDRESS)}</p></div>
<div class="map"><iframe title="BLEND STUDIO 위치 지도" src="https://maps.google.com/maps?q={mq}&amp;hl=ko&amp;z=17&amp;output=embed" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe></div>
</section>
</div>'''
    write('contact/index.html', page('Contact', body, 'CONTACT'))


def build_404():
    body = f'<div class="wrap page"><h1 class="ttl">404</h1><p class="kr">페이지를 찾을 수 없습니다. <a href="{B}/">홈으로</a></p></div>'
    write('404.html', page('404', body))


def main():
    projects = load_projects()
    build_home(projects)
    build_works(projects)
    for i, p in enumerate(projects):
        build_project(p, projects[i - 1] if i > 0 else None, projects[i + 1] if i + 1 < len(projects) else None)
    build_contact()
    build_404()
    print('built', len(projects), 'projects')


if __name__ == '__main__':
    main()
