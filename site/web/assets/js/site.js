(() => {
  const $=id=>document.getElementById(id);
  const en=document.documentElement.lang==='en';
  const sample=$('example')?.content.textContent;
  if(sample) {
    const load=()=>{
      const input=$('input');
      if(input.value && input.value!==sample && !confirm('استبدال النص الحالي بالمثال؟')) return;
      input.value=sample;
      input.dispatchEvent(new Event('input'));
    };
    $('sample').onclick=load;
    document.querySelector('[data-example]')?.addEventListener('click',load);
  }
  const toggles=document.querySelectorAll('[data-side]');
  for(const b of toggles) b.onclick=()=>{
    for(const item of toggles) item.setAttribute('aria-pressed',String(item===b));
    const after=b.dataset.side==='after';
    $('preview').dir=after?'rtl':'ltr';
    $('state').textContent=after?(en?'Arabic flows right to left. Code stays left to right.':'العربية من اليمين، والكود من اليسار'):(en?'Left-aligned Arabic with misplaced punctuation':'اتجاه الفقرة من اليسار يغيّر موضع الترقيم');
    b.closest('.demo').classList.toggle('before',!after);
  };
  function anchor(){
    const aliases={'#tool':'app','#privacy-policy':'privacy'};
    if(aliases[location.hash]==='privacy') location.replace(new URL(document.querySelector('footer a[href$="privacy.html"]').href));
    if(['#tool','#app'].includes(location.hash)) $('app').scrollIntoView();
  }
  window.addEventListener('hashchange',anchor);
  window.addEventListener('load',anchor);
})();
