/* =====================================================================
   小金哼 · 个人数字会客厅 —— 子页面共用脚本
   组件：Site.img / Site.focus / Site.book / Site.rope / Site.folder / 索引标签滚动高亮
   图片 key 规则同 README：raw/ 下的路径去掉扩展名，比如 "series/rebirth"。
   ===================================================================== */
(function(){
const IMG=window.IMG||{};
const mobile=()=>matchMedia('(max-width: 820px)').matches;
const dpr=()=>Math.min(window.devicePixelRatio||1,2);
const src=(k,w)=>{const m=IMG[k];if(!m)return'';const s=m.sizes.find(x=>x>=w)||m.sizes[m.sizes.length-1];return m.ext==='png'?'assets/img/'+k+'.png':`assets/img/${k}-${s}.webp`;};
const srcset=k=>{const m=IMG[k];return m?.ext==='png'?src(k,m.w):m?m.sizes.map(w=>`assets/img/${k}-${w}.webp ${w}w`).join(', '):'';};
// <img>：按屏幕挑尺寸 + 懒加载；没有图时给一个占位
function img(k,sizes='100vw',cls='',alt=''){
  const m=IMG[k];if(!m)return `<div class="todo ${cls}"><b>此处待贴</b>${k}</div>`;
  const preview=mobile()&&m.ext==='png'&&k.startsWith('work/selection/ref-');
  const small=src(k,m.sizes[0]);
  const url=preview?'assets/img/'+k+'-preview.webp':mobile()?small:src(k,640);
  const candidates=mobile()?'':'srcset="'+srcset(k)+'"';
  return `<img class="${cls}" src="${url}" ${candidates} data-fallback="${small}" sizes="${sizes}" width="${m.w}" height="${m.h}" alt="${alt}" loading="lazy" decoding="async" style="background:${m.color}">`;
}
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const ARL='<svg viewBox="0 0 22 26"><path d="M20 2 L3 13 L20 24 Z" fill="#1d1b19"/></svg>';
const ARR='<svg viewBox="0 0 22 26"><path d="M2 2 L19 13 L2 24 Z" fill="#1d1b19"/></svg>';

/* ---------- 聚焦大图：其余虚化 + 黑色左右箭头 ---------- */
const F={list:[],i:0,el:null};
function focusEl(){
  if(F.el)return F.el;
  const d=document.createElement('div');d.className='focus';d.setAttribute('role','dialog');
  d.innerHTML=`<button class="fx" data-f="x">关闭 ✕</button><button class="ar l" data-f="p" aria-label="上一张">${ARL}</button>
    <div class="big"><img alt=""></div><button class="ar r" data-f="n" aria-label="下一张">${ARR}</button><div class="fbar"><b></b><span></span></div>`;
  d.addEventListener('click',e=>{const a=e.target.closest('[data-f]');if(a){({x:close,p:()=>step(-1),n:()=>step(1)})[a.dataset.f]();return;}if(e.target===d)close();});
  document.body.appendChild(d);F.el=d;return d;
}
function show(){const [k,c]=F.list[F.i];const d=focusEl();d.querySelector('img').src=src(k,Math.min(2400,innerWidth*dpr()));
  d.querySelector('b').textContent=c||'';d.querySelector('span').textContent=F.list.length>1?`${F.i+1} / ${F.list.length}`:'';}
function open(list,i=0){F.list=list;F.i=i;focusEl().classList.add('on');document.body.classList.add('focusing');show();}
function close(){if(F.el)F.el.classList.remove('on');document.body.classList.remove('focusing');}
function step(s){F.i=(F.i+s+F.list.length)%F.list.length;show();}
const isOpen=()=>F.el&&F.el.classList.contains('on');
addEventListener('keydown',e=>{if(!isOpen())return;if(e.key==='Escape')close();if(e.key==='ArrowRight')step(1);if(e.key==='ArrowLeft')step(-1);e.stopImmediatePropagation();},true);

/* ---------- 索引标签：滚动时高亮当前模块 ---------- */
function tabs(){
  const links=[...document.querySelectorAll('.ftabs a[href^="#"]')];if(!links.length)return;
  const secs=links.map(a=>document.querySelector(a.getAttribute('href'))).filter(Boolean);
  const on=id=>links.forEach(a=>a.classList.toggle('on',a.getAttribute('href')==='#'+id));
  let raf=0;
  const spy=()=>{raf=0;let cur=secs[0];for(const s of secs){if(s.getBoundingClientRect().top<=160)cur=s;}
    if(innerHeight+scrollY>=document.documentElement.scrollHeight-4)cur=secs[secs.length-1];on(cur&&cur.id);};
  addEventListener('scroll',()=>{if(!raf)raf=requestAnimationFrame(spy);},{passive:true});spy();
}

/* ---------- 翻页画册：合上只露封面，点开平摊，3D 翻页 ---------- */
function book(root,{spreads,cover,part=()=>'',onPage}={}){
  root.innerHTML=`<button class="bkar l" aria-label="上一页">${ARL}</button>
    <div class="book closed"><div class="pg L"></div><div class="pg R"></div><div class="leaf"><div class="f"></div><div class="b"></div></div><div class="spine"></div><div class="edge"></div></div>
    <button class="bkar r" aria-label="下一页">${ARR}</button>
    <div class="bkbar"><span class="pt">封面</span><span class="num"></span><button data-b="zoom">放大看 ⤢</button><button data-b="close">合上</button></div>`;
  root.classList.add('bkstage','isclosed');
  const $=s=>root.querySelector(s),bk=$('.book'),L=$('.L'),R=$('.R'),lf=$('.leaf'),Fa=$('.f'),Ba=$('.b');
  const spreadWidth=mobile()?960:1600;
  const S={i:-1,busy:false},bg=k=>`url(${src(k,spreadWidth)})`,cv=`url(${src(cover,mobile()?480:1600)})`;
  
  const slot=document.createElement('div');
  function reader(active){
    document.documentElement.classList.toggle('in-reader',active);
    root.classList.toggle('reading',active);
    if(active){
      slot.style.height=root.offsetHeight+'px';
      root.replaceWith(slot);
      document.body.append(root);
      root.setAttribute('role','dialog');
      root.setAttribute('aria-label','想说的画');
      $('[data-b=close]').focus({preventScroll:true});
    }else{
      slot.replaceWith(root);
      root.removeAttribute('role');
      root.removeAttribute('aria-label');
      bk.focus({preventScroll:true});
    }
    size();
  }
  bk.tabIndex=0;
  bk.setAttribute('aria-label','打开画册');
  bk.addEventListener('keydown',e=>{
    if(e.target===bk&&(e.key==='Enter'||e.key===' ')){e.preventDefault();flip(S.i+1)}
  });
  root.addEventListener('click',e=>{if(e.target===root&&S.i>=0)flip(-1)});
  function size(){const active=root.classList.contains('reading');
    const W=root.clientWidth-(active?(innerWidth<760?86:148):100),H=active?innerHeight-96:Math.min(innerHeight*.74,720);let ph=H,pw=ph*.688;if(pw*2>W){pw=W/2;ph=pw/.688;}
    root.style.setProperty('--pw',pw+'px');root.style.setProperty('--ph',ph+'px');}
  function paint(){
    if(S.i<0){bk.classList.add('closed');root.classList.add('isclosed');R.style.backgroundImage=cv;L.style.backgroundImage='';$('.pt').textContent='封面 · 点开翻阅';$('.num').textContent='';}
    else{bk.classList.remove('closed');root.classList.remove('isclosed');const k=spreads[S.i];L.style.backgroundImage=bg(k);R.style.backgroundImage=bg(k);
      $('.pt').textContent=part(S.i);$('.num').textContent=`${String(S.i+1).padStart(2,'0')} / ${spreads.length}`;}
    const n=spreads[S.i+1];if(n&&(!mobile()||S.i>=0)&&!navigator.connection?.saveData){
      const next=new Image();next.fetchPriority='low';next.src=src(n,spreadWidth);
    }
    onPage&&onPage(S.i);
  }
  function flip(to){
    if(S.busy&&to===-1)S.pendingClose=true;
    if(S.busy||to===S.i||to<-1||to>=spreads.length)return;S.busy=true;
    const fwd=to>S.i,cur=S.i;
    if(cur<0)reader(true);
    lf.className='leaf on'+(fwd?'':' back')+(fwd&&cur<0?' cover':'');lf.style.transition='none';lf.style.transform='rotateY(0deg)';
    if(fwd){Fa.style.backgroundImage=cur<0?cv:bg(spreads[cur]);Fa.style.backgroundPosition=cur<0?'center':'100% 0';Ba.style.backgroundImage=bg(spreads[to]);Ba.style.backgroundPosition='0 0';
      if(cur<0){bk.classList.remove('closed');root.classList.remove('isclosed');L.style.backgroundImage='';}R.style.backgroundImage=bg(spreads[to]);}
    else{Fa.style.backgroundImage=bg(spreads[cur]);Fa.style.backgroundPosition='0 0';
      if(to<0){Ba.style.backgroundImage=cv;Ba.style.backgroundSize='cover';Ba.style.backgroundPosition='center';}
      else{Ba.style.backgroundImage=bg(spreads[to]);Ba.style.backgroundSize='';Ba.style.backgroundPosition='100% 0';}
      L.style.backgroundImage=to<0?'':bg(spreads[to]);}
    void lf.offsetWidth;lf.style.transition='transform .85s cubic-bezier(.35,.65,.25,1)';lf.style.transform=`rotateY(${fwd?-180:180}deg)`;
    setTimeout(()=>{S.i=to;lf.className='leaf';Ba.style.backgroundSize='';paint();if(to<0)reader(false);S.busy=false;if(S.pendingClose){S.pendingClose=false;flip(-1)}},870);
  }
  bk.addEventListener('click',e=>{if(S.i<0)return flip(0);const r=bk.getBoundingClientRect();flip(S.i+(e.clientX>r.left+r.width/2?1:-1));});
  $('.bkar.r').onclick=()=>flip(S.i+1);$('.bkar.l').onclick=()=>flip(S.i-1);
  root.querySelector('[data-b=close]').onclick=()=>flip(-1);
  root.querySelector('[data-b=zoom]').onclick=()=>{if(S.i>=0)open(spreads.map((k,i)=>[k,part(i)]),S.i);};
  addEventListener('keydown',e=>{if(isOpen())return;const r=root.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)return;
    if(e.key==='Escape'&&root.classList.contains('reading'))flip(-1);if(e.key==='ArrowRight')flip(S.i+1);if(e.key==='ArrowLeft')flip(S.i-1);});
  size();paint();addEventListener('resize',size);
  return {flip,get i(){return S.i}};
}

/* ---------- 红绳展墙：画不装裱一字排开，前景黄铜立柱 + 下垂红绳 ---------- */
function rope(root,items){
  root.classList.add('gallery');
  root.innerHTML=`<div class="gwall"><div class="grow">${items.map((w,i)=>`<figure class="art" data-i="${i}">${img(w[0],'(max-width:820px) 76vw, 40vw','',esc(w[1]))}
      <figcaption class="plaque"><b>${esc(w[1])}</b>${w[2]?`<span>${esc(w[2])}</span>`:''}${w[3]?`<span>${esc(w[3])}</span>`:''}</figcaption></figure>`).join('')}</div></div>
    <svg class="rope" aria-hidden="true"></svg><div class="gfloor"></div>
    <button class="gar l" aria-label="往左">${ARL}</button><button class="gar r" aria-label="往右">${ARR}</button>`;
  const gw=root.querySelector('.gwall'),svg=root.querySelector('.rope');
  function draw(){const W=root.clientWidth,H=150;svg.setAttribute('viewBox',`0 0 ${W} ${H}`);
    const st=W<700?190:300,n=Math.ceil(W/st)+1,x0=(W-(n-1)*st)/2,top=34,dip=W<700?40:56;
    let o='<defs><linearGradient id="brass" x1="0" x2="1"><stop offset="0" stop-color="#8a6a2a"/><stop offset=".45" stop-color="#e8c87a"/><stop offset="1" stop-color="#8a6a2a"/></linearGradient></defs>';
    for(let i=0;i<n-1;i++){const a=x0+i*st,b=a+st,m=(a+b)/2,d=`M${a} ${top+6} Q${m} ${top+6+dip*2} ${b} ${top+6}`;
      o+=`<path d="${d}" fill="none" stroke="#5e0d15" stroke-width="11" stroke-linecap="round" opacity=".45" transform="translate(0,5)"/><path d="${d}" fill="none" stroke="#b3172b" stroke-width="10" stroke-linecap="round"/><path d="M${a} ${top+3} Q${m} ${top+3+dip*2} ${b} ${top+3}" fill="none" stroke="#e8495e" stroke-width="2.5" stroke-linecap="round" opacity=".7"/>`;}
    for(let i=0;i<n;i++){const x=x0+i*st;o+=`<ellipse cx="${x}" cy="${H-6}" rx="26" ry="7" fill="#6e5420"/><rect x="${x-24}" y="${H-14}" width="48" height="8" rx="4" fill="url(#brass)"/><rect x="${x-5}" y="${top}" width="10" height="${H-14-top}" fill="url(#brass)"/><circle cx="${x}" cy="${top-4}" r="11" fill="url(#brass)"/><circle cx="${x-3}" cy="${top-8}" r="3" fill="#fff6d8" opacity=".8"/>`;}
    svg.innerHTML=o;}
  draw();addEventListener('resize',draw);
  root.querySelector('.gar.l').onclick=()=>gw.scrollBy({left:-gw.clientWidth*.7,behavior:'smooth'});
  root.querySelector('.gar.r').onclick=()=>gw.scrollBy({left:gw.clientWidth*.7,behavior:'smooth'});
  root.querySelector('.grow').addEventListener('click',e=>{const f=e.target.closest('.art');if(f&&IMG[items[+f.dataset.i][0]])open(items.map(w=>[w[0],w[1]]),+f.dataset.i);});
}

/* ---------- 文件夹标签看图：一个项目一个标签，点缩略图原地换大图 ---------- */
function folder(root,list){
  let P=0,I=0;const no=i=>String(i+1).padStart(2,'0');
  function render(){const p=list[P];
    root.innerHTML=`<div class="fv-tabs">${list.map((x,i)=>`<div class="fv-tab${i===P?' on':''}" data-t="${i}" style="--tc:color-mix(in srgb,${(IMG[x.b[0][0]]||{}).color||'#ddd'} 38%,#fff)"><small>${no(i)} · ${esc(x.y||'')}</small>${esc(x.s)}</div>`).join('')}</div>
      <div class="fv-body"><div class="fv-info"><div class="no">${no(P)} / ${no(list.length-1)}</div><h3>${esc(p.t||p.s)}</h3>
        <div class="chips">${(p.tag||'').split(' · ').filter(Boolean).map(x=>`<span>${esc(x)}</span>`).join('')}</div>${p.extra||''}
        ${p.copy?'<div class="copy">* 版权归原公司所有，仅作个人作品展示。</div>':''}</div>
        <div class="fv-view"><div class="fv-stage"><figure class="fv-print"><img alt=""></figure></div>
          <div class="fv-cap"><b></b><span></span></div>
          <div class="fv-rail">${p.b.map((b,j)=>`<div class="fv-pol" data-j="${j}" style="--r:${[-2.5,1.8,-1.2,2.4,-1.8,1.2][j%6]}deg"><img src="${src(b[0],480)}" alt="" loading="lazy"></div>`).join('')}</div></div></div>`;
    pick(0);}
  function pick(j){const p=list[P];I=(j+p.b.length)%p.b.length;const b=p.b[I],im=root.querySelector('.fv-print img');
    im.style.opacity=.25;const n=new Image();n.onload=()=>{im.src=n.src;im.style.opacity=1};n.src=src(b[0],Math.min(1600,innerWidth*dpr()));
    root.querySelector('.fv-cap b').textContent=b[1]||'';root.querySelector('.fv-cap span').textContent=`${no(I)} / ${no(p.b.length-1)}`;
    root.querySelectorAll('.fv-pol').forEach((x,k)=>x.classList.toggle('on',k===I));}
  root.addEventListener('click',e=>{const t=e.target.closest('[data-t]');if(t){P=+t.dataset.t;render();return;}
    const pol=e.target.closest('.fv-pol');if(pol){pick(+pol.dataset.j);return;}
    if(e.target.closest('.fv-print'))open(list[P].b.map(b=>[b[0],b[1]]),I);});
  render();
}

/* 页面里任何带 data-zoom 的图：点了看大图（同一个 data-group 的一起翻） */
document.addEventListener('click',e=>{const t=e.target.closest('[data-zoom]');if(!t)return;
  const g=t.dataset.group,all=g?[...document.querySelectorAll(`[data-zoom][data-group="${g}"]`)]:[t];
  open(all.map(x=>[x.dataset.zoom,x.dataset.cap||'']),all.indexOf(t));});

document.addEventListener('DOMContentLoaded',tabs);
window.Site={src,img,esc,open,book,rope,folder};
})();
