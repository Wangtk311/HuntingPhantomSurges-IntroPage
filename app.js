'use strict';
const $ = (selector, root=document) => root.querySelector(selector);
const $$ = (selector, root=document) => [...root.querySelectorAll(selector)];
const zh = () => document.documentElement.lang === 'zh-CN';
const local = (en, cn) => zh() ? cn : en;

// The main sections and author links are anchors, so poster visitors can share deep links.
const nav = $$('nav a');
function followScroll() {
  const contactTop=$('#contact').getBoundingClientRect().top;
  const reachedContact = contactTop<166 && (window.innerWidth<=800 ||
    ['#contact','#tiankuo','#jie'].includes(location.hash));
  const current=$('#paper').getBoundingClientRect().top<180 ? 1 : reachedContact ? 2 : 0;
  nav.forEach((link, i) => {
    if (i === current) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
addEventListener('scroll', followScroll, {passive:true});
addEventListener('resize', followScroll);
addEventListener('hashchange', followScroll);
followScroll();

const photo = $('#viewer'), cite = $('#citation');
$('#photo').onclick = () => {
  $('img', photo).src = 'assets/tongji-2400.webp';
  photo.showModal();
};
$('#cite').onclick = () => cite.showModal();
for (const dialog of [photo, cite]) {
  $('.dismiss',dialog).onclick = () => dialog.close();
  dialog.onclick = event => {
    const r = dialog.getBoundingClientRect();
    if (event.clientX<r.left || event.clientX>r.right || event.clientY<r.top || event.clientY>r.bottom) dialog.close();
  };
  dialog.onclose = () => { $('#message').textContent=''; document.body.append($('#message')); };
}
let timer;
async function copy(text, success) {
  const container = $('dialog[open]') || document.body;
  const status = $('#message');
  container.append(status);
  try { await navigator.clipboard.writeText(text); }
  catch {
    const tmp = document.createElement('textarea');
    tmp.value=text;
    tmp.className='sr';
    container.append(tmp);
    tmp.select();
    if (!document.execCommand('copy')) success = local('Select the text to copy it', '请选中文字手动复制');
    tmp.remove();
  }
  status.textContent = success;
  clearTimeout(timer);
  timer=setTimeout(() => status.textContent='', 2000);
}
$('#copybib').onclick=()=>copy($('#bib').textContent,local('BibTeX copied','已复制 BibTeX'));
$('#downloadbib').href=URL.createObjectURL(new Blob([$('#bib').textContent+'\n'], {type:'application/x-bibtex'}));
$$('.copy').forEach(button => {
  button.onclick=()=>copy(button.previousElementSibling.textContent.trim(),local('Email address copied','已复制邮箱地址'));
});

// Values between the original figure's vertices are linear approximations.
const buttons = $$('#legend button');
const slider = $('#iteration');
const sx = x=>47+x*485/600;
const sy = y=>17+(100-y)*2.7;
function svgElement(name, attrs, parent) {
  const el=document.createElementNS('http://www.w3.org/2000/svg',name);
  for (const [key,value] of Object.entries(attrs)) el.setAttribute(key,value);
  parent.append(el);
  return el;
}
const lines = traces.map(trace=>svgElement('path',{
  d:'M'+trace.map(([x,y])=>sx(x).toFixed(2)+' '+sy(y).toFixed(2)).join('L')
},$('#series')));
function active(i) { return buttons[i].getAttribute('aria-pressed') === 'true'; }
function inspect() {
  const cursor = $('#inspection');
  const x=Number(slider.value);
  const reading=$('#reading');
  reading.textContent=local('Step ','迭代 ')+x;
  cursor.replaceChildren();
  svgElement('line',{x1:sx(x),x2:sx(x),y1:6,y2:180},cursor);
  const visibleCount = buttons.filter((_,i)=>active(i)).length;
  traces.forEach((trace,i)=>{
    buttons[i].disabled = active(i) && visibleCount===1;
    lines[i].setAttribute('visibility',active(i)?'visible':'hidden');
    if (!active(i)) return;
    const hi = Math.max(1, trace.findIndex(([t])=>t>=x));
    const [a,b]=trace[hi-1], [c,d]=trace[hi];
    const y=b+(x-a)*(d-b)/(c-a);
    svgElement('circle',{cx:sx(x),cy:sy(y),r:5.5,class:'series'+i},cursor);
    const item=document.createElement('span');
    item.className='series'+i;
    item.textContent=buttons[i].textContent+' ≈ '+y.toFixed(1)+'%';
    reading.append(item);
  });
  slider.setAttribute('aria-valuetext',[...reading.childNodes].map(s=>s.textContent).join(', '));
}
buttons.forEach((btn,i)=>btn.onclick = () => {
  btn.setAttribute('aria-pressed',!active(i));
  inspect();
});
slider.oninput=inspect;
slider.onpointermove=event=>{
  if(event.pointerType!=='mouse') return;
  const rect=$('#plot').getBoundingClientRect();
  slider.value = String(((event.clientX-rect.left)*550/rect.width-47)*600/485);
  inspect();
};

const englishCopy = new Map($$('[data-zh]').map(el=>[el, Array.from(el.childNodes)]));
function setLanguage(code) {
  document.documentElement.lang=code;
  document.title = local('Hunting Phantom Surges · IEEE INFOCOM 2027','追踪幽灵突变：迈向去中心化联邦学习的稳定训练 · IEEE INFOCOM 2027');
  $('nav').setAttribute('aria-label',local('Sections','页面导航'));
  $('#plot').setAttribute('aria-label',local('Average test accuracy versus training iteration','平均测试准确率随训练迭代次数的变化'));
  $('#viewer').setAttribute('aria-label',local('Graduation portrait at Tongji University','同济大学毕业照'));
  $$('.brand img, footer img').forEach(img=>img.alt=local('School of Computer Science and Technology, Tongji University','同济大学计算机科学与技术学院'));
  $$('#photo img, #viewer img').forEach(img=>img.alt=local('Graduation portrait beside the Tongji University stone and red flowers','同济大学校名石和红花旁的毕业照'));
  englishCopy.forEach((nodes,el)=>{
    if (zh()) el.textContent=el.dataset.zh;
    else el.replaceChildren(...nodes);
  });
  $('#language span').textContent=local('中文','EN');
  $('#language').setAttribute('aria-label',local('切换到中文','Switch to English'));
  $('#photo').setAttribute('aria-label',local('View full photo at Tongji University','查看同济大学校园照'));
  $('#reader').setAttribute('aria-label',local('One-page paper preview','论文预览，共一页'));
  $('.pdf-page').setAttribute('aria-label',local('Hunting Phantom Surges · First-page preview','追踪幽灵突变 · 论文首页预览'));
  $$('.dismiss').forEach(el=>el.setAttribute('aria-label',local('Close','关闭')));
  $$('.copy').forEach(el=>{
    const name=$('h3',el.closest('.person')).textContent;
    el.setAttribute('aria-label',local('Copy '+name+'’s email','复制 '+name+' 的邮箱'));
  });
  $('#legend').setAttribute('aria-label',local('Show or hide curves','显示或隐藏曲线'));
  slider.setAttribute('aria-label',local('Inspect a training iteration','查看训练迭代'));
  inspect();
  followScroll();
}
let lang='en';
try { if (localStorage.getItem('phantom-language')==='zh-CN') lang='zh-CN'; } catch {}
setLanguage(lang);
$('#language').onclick=()=>{
  setLanguage(local('zh-CN','en'));
  try { localStorage.setItem('phantom-language',document.documentElement.lang); } catch {}
};


// The initial image is rendered from the same single-page preview as the PDF.
// Leave it in place if an older browser cannot run PDF.js.
async function renderPreview() {
  const sheet = $('.pdf-page');
  const pdfjs = await import('./assets/pdfjs/pdf.min.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('assets/pdfjs/pdf.worker.min.mjs',document.baseURI).href;
  const task = pdfjs.getDocument({url:'paper.pdf?v=preview2', isEvalSupported:false, useWasm:false});
  try {
    const pdf = await task.promise;
    if (pdf.numPages !== 1) return;
    const page = await pdf.getPage(1);
    const width = Math.max(1550, Math.min(2420,sheet.clientWidth*Math.max(devicePixelRatio,2)));
    const viewport = page.getViewport({scale:width/page.getViewport({scale:1}).width});
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    const canvasContext = canvas.getContext('2d',{alpha:false});
    if (!canvasContext) return;
    await page.render({canvasContext,viewport}).promise;
    sheet.replaceChildren(canvas);
  } finally {
    await task.destroy();
  }
}
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    renderPreview().catch(() => { /* The static preview remains visible. */ });
  },{rootMargin:'650px 0px'});
  observer.observe($('#reader'));
}
