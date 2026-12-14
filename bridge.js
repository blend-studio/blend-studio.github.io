'use strict';
(async()=>{
 const origin='https://withon.kr';
 try{
  const query=new URLSearchParams(location.search);query.set('path',location.pathname);
  const response=await fetch(origin+'/public/page?'+query,{credentials:'omit',cache:'no-store'});
  if(!response.ok)throw new Error(response.status===404?'이 페이지를 찾을 수 없습니다.':'작업을 불러오지 못했습니다.');
  const {html}=await response.json(),page=new DOMParser().parseFromString(html,'text/html');
  const scripts=Array.from(page.querySelectorAll('script'));scripts.forEach(script=>script.remove());
  document.documentElement.lang=page.documentElement.lang;
  document.head.replaceChildren(...Array.from(page.head.childNodes));
  document.body.replaceWith(page.body);
  const form=document.getElementById('contact-form');
  if(form)form.addEventListener('submit',async event=>{
   event.preventDefault();if(form.dataset.sending)return;form.dataset.sending='1';
   const button=form.querySelector('button[type="submit"]'),label=button.textContent;
   button.disabled=true;button.textContent='의뢰 접수 중…';
   try{
    const sent=await fetch(origin+'/public/contact',{method:'POST',body:new FormData(form),credentials:'omit'});
    const result=await sent.json();
    if(!sent.ok||!result.ok)throw new Error(result.error||'접수하지 못했습니다. 다시 시도해주세요.');
    location.assign('/contact/?sent=1');
   }catch(error){
    let notice=form.querySelector('[role="alert"]');
    if(!notice){notice=document.createElement('p');notice.className='notice error';notice.setAttribute('role','alert');form.prepend(notice);}
    notice.textContent=error.message||'연결이 끊겼습니다. 다시 시도해주세요.';
    notice.scrollIntoView({block:'center'});
   }finally{delete form.dataset.sending;button.disabled=false;button.textContent=label;}
  });
  for(const original of scripts){
   const url=new URL(original.src,origin);
   if(url.origin!==origin||!url.pathname.startsWith('/blend/static/'))continue;
   const script=document.createElement('script');script.src=url.href;document.head.append(script);
  }
  if(location.hash)requestAnimationFrame(()=>document.getElementById(location.hash.slice(1))?.scrollIntoView());
 }catch(error){
  const panel=document.querySelector('main')||document.body;panel.replaceChildren();panel.className='loading';
  const title=document.createElement('p');title.textContent='BLEND STUDIO';
  const message=document.createElement('p');message.textContent=error.message;
  const retry=document.createElement('a');retry.href=location.href;retry.textContent='다시 시도';
  const home=document.createElement('a');home.href='/';home.textContent='홈으로';panel.append(title,message,retry,home);
 }
})();
