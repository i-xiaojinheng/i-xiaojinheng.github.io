/* ---------- 背景音乐开关（五个页面共用） ----------
   · 音乐文件放在 assets/audio/bgm.mp3（换歌直接覆盖同名文件，并改下面的 TRACK）；文件不存在时按钮显示为“待添加”，点了没反应。
   · 鼠标悬停（或键盘聚焦）在按钮上时，下方弹出一张小标签，写着歌名和作者。
   · 按钮插在顶部导航最前面：一张小黑胶，播放时转，关掉后划一道斜线。
   · 浏览器不允许网页一打开就出声，所以音乐在访客第一次点击 / 按键后才淡入。
   · 访客关掉后会记住（localStorage），换页、下次再来都保持关闭；换页时从上一页停下的位置接着放。 */
(function(){
  const SRC=window.BGM_SRC||'assets/audio/bgm.mp3', VOL=.35;
  const TRACK={title:'Winter Wishlist',by:'Youzee Music'};   // 悬停标签上的歌名和作者
  const nav=document.querySelector('.top .nav'); if(!nav) return;
  const st={get off(){try{return localStorage.getItem('bgm-off')==='1'}catch(e){return false}},
            set off(v){try{v?localStorage.setItem('bgm-off','1'):localStorage.removeItem('bgm-off')}catch(e){}}};

  const css=document.createElement('style');
  css.textContent=`
.bgm{flex:none;align-self:center;position:relative;width:32px;height:32px;margin-right:6px;padding:0;border:1.5px solid var(--ink,#262421);border-radius:50%;background:#fff;cursor:pointer;display:grid;place-items:center;transition:transform .25s,opacity .25s}
.bgm svg{width:24px;height:24px;display:block}
.bgm.on svg{animation:bgmSpin 3.2s linear infinite}
.bgm::after{content:"";position:absolute;left:50%;top:3px;bottom:3px;width:2px;margin-left:-1px;background:#E8644A;border-radius:2px;transform:rotate(45deg) scaleY(0);transition:transform .25s}
.bgm.off::after{transform:rotate(45deg) scaleY(1)}
.bgm.off svg,.bgm.none svg{opacity:.45}
.bgm.none{cursor:default;border-style:dashed}
.bgm-tip{position:absolute;left:50%;top:calc(100% + 10px);z-index:70;transform:translate(-50%,-4px);opacity:0;pointer-events:none;transition:opacity .2s,transform .2s;
  background:#fff;border:1.5px solid var(--ink,#262421);border-radius:6px;padding:7px 12px 8px;white-space:nowrap;text-align:center;box-shadow:0 10px 18px -12px rgba(0,0,0,.5);font:12px/1.45 'Noto Sans SC',sans-serif;color:#262421;letter-spacing:0}
.bgm-tip::before{content:"";position:absolute;left:50%;top:-6px;width:9px;height:9px;margin-left:-5px;background:#fff;border-left:1.5px solid var(--ink,#262421);border-top:1.5px solid var(--ink,#262421);transform:rotate(45deg)}
.bgm-tip b{display:block;font-weight:500;font-size:13px}.bgm-tip b i{font-style:normal;color:#E8644A;margin-right:1px}
.bgm-tip small{display:block;margin-top:3px;font-size:10.5px;color:#8a8378}
.bgm:hover .bgm-tip,.bgm:focus-visible .bgm-tip{opacity:1;transform:translate(-50%,0)}
.bgm:hover{transform:translateY(-1px)}.bgm:hover svg{rotate:-8deg}
@keyframes bgmSpin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.bgm.on svg{animation:none}}`;
  document.head.appendChild(css);

  const btn=document.createElement('button');
  btn.type='button'; btn.className='bgm';
  btn.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#262421"/>
<circle cx="12" cy="12" r="8.6" fill="none" stroke="#4a4540" stroke-width=".6"/><circle cx="12" cy="12" r="6.6" fill="none" stroke="#4a4540" stroke-width=".6"/>
<circle cx="12" cy="12" r="4.2" fill="#E8644A"/><circle cx="12" cy="12" r="1.1" fill="#fff"/><path d="M5.5 7.2a8 8 0 0 1 3.6-3" stroke="#fff" stroke-width=".9" fill="none" opacity=".5" stroke-linecap="round"/></svg>
<span class="bgm-tip" role="tooltip"><b><i>♪</i>《${TRACK.title}》- ${TRACK.by}</b><small></small></span>`;
  const tipNote=btn.querySelector('.bgm-tip small');
  nav.insertBefore(btn,nav.firstChild);

  const au=new Audio(); au.loop=true; au.preload='none'; au.volume=0; au.src=SRC;
  let missing=false, raf=0;
  const paint=()=>{
    btn.classList.toggle('none',missing);
    btn.classList.toggle('on',!missing&&!au.paused);
    btn.classList.toggle('off',!missing&&st.off);
    const t=missing?'背景音乐待添加':st.off?'点击开启音乐':'点击关闭音乐';
    tipNote.textContent=t; btn.removeAttribute('title');
    btn.setAttribute('aria-label',`${t}：《${TRACK.title}》- ${TRACK.by}`); btn.setAttribute('aria-pressed',String(!missing&&!st.off));
  };
  const fade=(to,done)=>{cancelAnimationFrame(raf);const from=au.volume,t0=performance.now(),d=900;
    const step=n=>{const k=Math.max(0,Math.min(1,(n-t0)/d));au.volume=from+(to-from)*k;k<1?raf=requestAnimationFrame(step):done&&done();};raf=requestAnimationFrame(step);};
  const play=()=>{if(missing||st.off||!au.paused)return;const p=au.play();if(p&&p.then)p.then(()=>fade(VOL)).catch(()=>{});};
  const stop=()=>{fade(0,()=>au.pause());setTimeout(()=>{if(st.off)au.pause();},1000);};

  au.addEventListener('error',()=>{missing=true;paint();});
  au.addEventListener('play',paint);au.addEventListener('pause',paint);
  // 换页接着放
  au.addEventListener('loadedmetadata',()=>{try{const t=+sessionStorage.getItem('bgm-t');if(t&&t<au.duration)au.currentTime=t;}catch(e){}});
  addEventListener('pagehide',()=>{try{sessionStorage.setItem('bgm-t',au.currentTime)}catch(e){}});

  btn.addEventListener('click',e=>{e.stopPropagation();if(missing)return;
    if(st.off){st.off=false;play();}else{st.off=true;stop();}paint();});
  // 第一次点击 / 按键后开始放（浏览器的自动播放限制）
  const kick=e=>{if(e.target.closest&&e.target.closest('.bgm'))return;play();
    if(!au.paused||st.off||missing)['pointerdown','keydown'].forEach(n=>removeEventListener(n,kick,true));};
  ['pointerdown','keydown'].forEach(n=>addEventListener(n,kick,true));

  paint(); if(innerWidth>820) play();
})();
