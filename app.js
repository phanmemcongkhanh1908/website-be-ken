(() => {
"use strict";
const cfg=window.KEN_CONFIG||{}, $=s=>document.querySelector(s);
let sb=null, media=[], micStream=null, audioCtx=null, blowRAF=null, blowDetected=false;
const configured=()=>window.supabase&&cfg.supabaseUrl?.startsWith("https://")&&!cfg.supabaseUrl.includes("YOUR-PROJECT")&&cfg.supabaseAnonKey&&!cfg.supabaseAnonKey.includes("YOUR_SUPABASE");
if(configured()) sb=window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseAnonKey);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const dateFmt=s=>s?new Date(s+"T00:00:00").toLocaleDateString("vi-VN",{day:"2-digit",month:"long",year:"numeric"}):"Một ngày đáng nhớ";
async function loadMedia(){
 if(!sb){$("#timeline-list").innerHTML='<div class="empty">Website đã sẵn sàng. Hãy cấu hình Supabase trong config.js để tải timeline và thư viện online.</div>';$("#gallery-grid").innerHTML="";$("#video-grid").innerHTML="";$("#timeline-count").textContent="Chưa kết nối Supabase";return;}
 const {data,error}=await sb.from("media_assets").select("*").eq("is_published",true).order("sort_order",{ascending:true}).order("milestone_date",{ascending:true,nullsFirst:false}).order("created_at",{ascending:true});
 if(error){$("#timeline-list").innerHTML='<div class="empty">Không tải được dữ liệu: '+esc(error.message)+'</div>';return;}
 media=data||[];render();
}
let musicTracks=[], musicIndex=-1, musicEnabled=false;
let galleryItems=[], lightboxIndex=0, lightboxZoom=1, slideshowTimer=null, slideshowEffect="fade", heroSlides=[], heroIndex=0, heroTimer=null;
const audioEl=()=>$("#background-audio");
function musicPref(){try{return localStorage.getItem("ken-music-enabled")==="1"}catch{return false}}
function saveMusicPref(v){try{localStorage.setItem("ken-music-enabled",v?"1":"0")}catch{}}
function updateMusicUI(){
 const toggle=$("#music-toggle"), select=$("#music-track-select"), prev=$("#music-prev"), next=$("#music-next"), title=$("#music-title"), status=$("#music-status");
 if(!toggle)return;
 toggle.setAttribute("aria-pressed",String(musicEnabled));toggle.title=musicEnabled?"Tắt nhạc nền":"Bật nhạc nền";toggle.textContent=musicEnabled?"Ⅱ":"♫";
 const current=musicTracks[musicIndex];title.textContent=current?.title||"Nhạc nền Bé Ken";
 select.innerHTML=musicTracks.map((t,i)=>`<option value="${i}">${esc(t.title)}</option>`).join("");
 select.disabled=musicTracks.length===0;prev.disabled=musicTracks.length<2;next.disabled=musicTracks.length<2;
 if(current)select.value=String(musicIndex);
 status.textContent=!musicTracks.length?"Chưa có bài nhạc":musicEnabled?(audioEl().paused?"Đã bật · chờ phát":"Đang phát nhạc nền"):"Nhạc nền đang tắt";
}
async function playMusic(index=musicIndex){
 if(!musicTracks.length){musicEnabled=false;saveMusicPref(false);updateMusicUI();return}
 if(index<0||index>=musicTracks.length)index=0;
 musicIndex=index;const track=musicTracks[index], audio=audioEl();try{localStorage.setItem("ken-music-track",track.id)}catch{}
 if(audio.src!==track.public_url){audio.src=track.public_url;audio.load()}
 audio.volume=Number($("#music-volume").value||0.1);
 try{await audio.play();musicEnabled=true;saveMusicPref(true);updateMusicUI()}
 catch(e){musicEnabled=false;updateMusicUI();$("#music-status").textContent="Trình duyệt chặn tự phát. Chạm nút ♫ để phát."}
}
async function loadMusic(){
 if(!sb){updateMusicUI();return}
 const {data,error}=await sb.from("music_tracks").select("id,title,artist,public_url,sort_order,is_published").eq("is_published",true).order("sort_order",{ascending:true}).order("created_at",{ascending:true});
 if(error){$("#music-status").textContent="Không tải được danh sách nhạc";return}
 musicTracks=data||[];
 const remembered=(()=>{try{return localStorage.getItem("ken-music-track")}catch{return null}})();
 musicIndex=Math.max(0,musicTracks.findIndex(t=>t.id===remembered));
 updateMusicUI();
 // Try audible autoplay at 10%. If the browser blocks it, retry on first user gesture.
 const explicitlyOff=(()=>{try{return localStorage.getItem("ken-music-enabled")==="0"}catch{return false}})();
 if(musicTracks.length&&!explicitlyOff){const audio=audioEl();audio.volume=0.1;musicEnabled=true;playMusic(musicIndex).catch(()=>{});let attempted=false;const start=()=>{if(attempted||explicitlyOff)return;attempted=true;document.removeEventListener("pointerdown",start);document.removeEventListener("keydown",start);playMusic(musicIndex)};document.addEventListener("pointerdown",start,{once:true});document.addEventListener("keydown",start,{once:true});}
}
function initMusicPlayer(){
 const audio=audioEl();if(!audio)return;try{const saved=localStorage.getItem("ken-music-volume");if(saved!==null){$("#music-volume").value=saved;audio.volume=Number(saved)}else audio.volume=0.1}catch{audio.volume=0.1}
 $("#music-toggle").addEventListener("click",async()=>{if(musicEnabled){audio.pause();musicEnabled=false;saveMusicPref(false);updateMusicUI()}else{musicEnabled=true;saveMusicPref(true);await playMusic(musicIndex)}});
 $("#music-track-select").addEventListener("change",e=>{const i=Number(e.target.value);try{localStorage.setItem("ken-music-track",musicTracks[i]?.id||"")}catch{};if(musicEnabled)playMusic(i);else{musicIndex=i;audio.src=musicTracks[i]?.public_url||"";updateMusicUI()}});
 $("#music-prev").addEventListener("click",()=>{const i=(musicIndex-1+musicTracks.length)%musicTracks.length;try{localStorage.setItem("ken-music-track",musicTracks[i].id)}catch{};playMusic(i)});
 $("#music-next").addEventListener("click",()=>{const i=(musicIndex+1)%musicTracks.length;try{localStorage.setItem("ken-music-track",musicTracks[i].id)}catch{};playMusic(i)});
 $("#music-volume").addEventListener("input",e=>{audio.volume=Number(e.target.value);try{localStorage.setItem("ken-music-volume",String(audio.volume))}catch{}});
 audio.addEventListener("ended",()=>{if(musicTracks.length)playMusic((musicIndex+1)%musicTracks.length)});
 audio.addEventListener("play",updateMusicUI);audio.addEventListener("pause",updateMusicUI);
 document.addEventListener("play",e=>{if(e.target.tagName==="VIDEO"&&!audio.paused){audio.pause();$("#music-status").textContent="Tạm dừng nhạc khi xem video"}},true);
}
function render(){
 const timeline=media.filter(x=>x.media_type==="image"&&x.show_timeline);
 $("#timeline-count").textContent=timeline.length+" dấu mốc";
 $("#timeline-list").innerHTML=timeline.length?timeline.map(x=>`<article class="timeline-item"><div class="memory-card"><img class="open-media" data-media-id="${x.id}" loading="lazy" src="${esc(x.public_url)}" alt="${esc(x.title)}"><div class="memory-body"><div class="memory-date">${esc(dateFmt(x.milestone_date))} · ${esc(x.day_label||"Kỷ niệm")}</div><h3>${esc(x.title)}</h3><p>${esc(x.caption||"Một khoảnh khắc đáng yêu của Ken.")}</p></div></div></article>`).join(""):'<div class="empty">Chưa có dấu mốc được xuất bản. Gia đình có thể thêm trong Quản trị.</div>';
 galleryItems=media.filter(x=>x.media_type==="image"&&!x.show_timeline);
 const gallery=$("#gallery-grid"),mode=$("#gallery-mode")?.value||"grid";gallery.className="gallery-grid mode-"+mode;
 gallery.innerHTML=galleryItems.length?galleryItems.map(x=>`<button class="gallery-tile" type="button" data-media-id="${x.id}" aria-label="Xem ${esc(x.title)}"><img loading="lazy" src="${esc(x.public_url)}" alt="${esc(x.title)}"><span>${esc(x.title)}</span></button>`).join(""):'<div class="empty">Album sẽ xuất hiện khi gia đình đăng ảnh.</div>';
 const vids=media.filter(x=>x.media_type==="video");
 $("#video-grid").innerHTML=vids.length?vids.map(x=>`<button class="video-card open-media" data-media-id="${x.id}" type="button"><video muted preload="metadata" playsinline src="${esc(x.public_url)}#t=0.1"></video><h3>${esc(x.title)}</h3><span class="video-open">▶ Xem video</span></button>`).join(""):'<div class="empty">Video yêu thương sẽ được cập nhật tại đây.</div>';
 document.querySelectorAll("[data-media-id]").forEach(el=>el.addEventListener("click",()=>openLightbox(el.dataset.mediaId)));
}
function openLightbox(id){
 const clicked=media.find(x=>x.id===id);if(!clicked)return;const all=media.filter(x=>x.is_published&&x.media_type===clicked.media_type);lightboxIndex=all.findIndex(x=>x.id===id);if(lightboxIndex<0)return;window.__kenLightboxItems=all;lightboxZoom=1;renderLightbox();$("#lightbox").hidden=false;document.body.classList.add("modal-open");
}
function renderLightbox(){
 const items=window.__kenLightboxItems||[];if(!items.length)return;const x=items[lightboxIndex];const stage=$("#lb-stage");stage.innerHTML=x.media_type==="video"?`<video controls autoplay playsinline src="${esc(x.public_url)}"></video>`:`<img src="${esc(x.public_url)}" alt="${esc(x.title)}" style="transform:scale(${lightboxZoom})">`;
 $("#lb-caption").textContent=x.title+(x.caption?" · "+x.caption:"");$("#lb-zoom-reset").textContent=Math.round(lightboxZoom*100)+"%";const isVideo=x.media_type==="video";$("#lb-zoom-in").disabled=isVideo;$("#lb-zoom-out").disabled=isVideo;
}
function closeLightbox(){const lb=$("#lightbox");if(lb.hidden)return;const v=lb.querySelector("video");if(v)v.pause();lb.hidden=true;$("#lb-stage").innerHTML="";document.body.classList.remove("modal-open")}
function moveLightbox(delta){const a=window.__kenLightboxItems||[];if(!a.length)return;lightboxIndex=(lightboxIndex+delta+a.length)%a.length;lightboxZoom=1;renderLightbox()}
function initGallery(){
 const mode=$("#gallery-mode");try{mode.value=localStorage.getItem("ken-gallery-mode")||"grid"}catch{};mode.addEventListener("change",()=>{try{localStorage.setItem("ken-gallery-mode",mode.value)}catch{};render()});
 $("#lb-close").onclick=closeLightbox;$("#lb-prev").onclick=()=>moveLightbox(-1);$("#lb-next").onclick=()=>moveLightbox(1);$("#lb-zoom-in").onclick=()=>{lightboxZoom=Math.min(3,lightboxZoom+.25);renderLightbox()};$("#lb-zoom-out").onclick=()=>{lightboxZoom=Math.max(.5,lightboxZoom-.25);renderLightbox()};$("#lb-zoom-reset").onclick=()=>{lightboxZoom=1;renderLightbox()};$("#lightbox").addEventListener("click",e=>{if(e.target.id==="lightbox")closeLightbox()});document.addEventListener("keydown",e=>{if($("#lightbox").hidden)return;if(e.key==="Escape")closeLightbox();if(e.key==="ArrowLeft")moveLightbox(-1);if(e.key==="ArrowRight")moveLightbox(1)});
 let touchX=0;$("#lb-stage").addEventListener("touchstart",e=>{touchX=e.changedTouches[0].clientX},{passive:true});$("#lb-stage").addEventListener("touchend",e=>{const dx=e.changedTouches[0].clientX-touchX;if(Math.abs(dx)>55)moveLightbox(dx<0?1:-1)},{passive:true});
 $("#slideshow-toggle").onclick=()=>{const b=$("#slideshow-toggle");if(slideshowTimer){clearInterval(slideshowTimer);slideshowTimer=null;b.textContent="▶ Trình chiếu";$("#slideshow-hint").textContent="Đã dừng trình chiếu";return}if(!galleryItems.length)return;slideshowEffect=["fade","slide","zoom","wipe"][Math.floor(Math.random()*4)];let i=0;b.textContent="Ⅱ Dừng trình chiếu";$("#slideshow-hint").textContent="Hiệu ứng: "+slideshowEffect.toUpperCase();const show=()=>{const item=galleryItems[i%galleryItems.length];openLightbox(item.id);$("#lb-stage").classList.remove("effect-fade","effect-slide","effect-zoom","effect-wipe");$("#lb-stage").classList.add("effect-"+slideshowEffect);i++};show();slideshowTimer=setInterval(show,4000)};
}
async function loadHeroSlides(){
 if(!sb)return;const {data,error}=await sb.from("hero_slides").select("id,title,image_url,sort_order,is_active").eq("is_active",true).order("sort_order",{ascending:true});if(error)return;heroSlides=data||[];renderHero();
}
function renderHero(){const box=$("#hero-slider");if(!box)return;if(!heroSlides.length){box.innerHTML='<div class="hero-placeholder"><span>♡</span><strong>Bé Ken</strong><small>365 ngày yêu thương</small><em>Gia đình có thể chọn ảnh banner trong Quản trị</em></div>';$("#hero-dots").innerHTML="";return;}heroIndex=heroIndex%heroSlides.length;const x=heroSlides[heroIndex];box.innerHTML=`<img class="hero-slide-image" src="${esc(x.image_url)}" alt="${esc(x.title||"Bé Ken")}"><div class="hero-slide-caption">${esc(x.title||"Bé Ken")}</div>`;$("#hero-dots").innerHTML=heroSlides.map((_,i)=>`<button class="hero-dot ${i===heroIndex?"active":""}" data-hero-dot="${i}" aria-label="Ảnh ${i+1}"></button>`).join("");box.querySelector("img").classList.add("effect-"+["fade","slide","zoom","wipe"][Math.floor(Math.random()*4)]);$("#hero-dots").querySelectorAll("button").forEach(b=>b.onclick=()=>{heroIndex=Number(b.dataset.heroDot);renderHero();resetHeroTimer()});}
function resetHeroTimer(){if(heroTimer)clearInterval(heroTimer);if(heroSlides.length>1)heroTimer=setInterval(()=>{heroIndex=(heroIndex+1)%heroSlides.length;renderHero()},5000)}
function initHero(){$("#hero-prev").onclick=()=>{if(heroSlides.length){heroIndex=(heroIndex-1+heroSlides.length)%heroSlides.length;renderHero();resetHeroTimer()}};$("#hero-next").onclick=()=>{if(heroSlides.length){heroIndex=(heroIndex+1)%heroSlides.length;renderHero();resetHeroTimer()}};}

function candle(){
 const flame=$("#flame"), light=$("#light-btn"), blow=$("#blow-btn"), touch=$("#touch-btn"), status=$("#candle-status");
 let lit=false;
 function setLit(v){lit=v;flame.classList.toggle("off",!v);light.disabled=v;blow.disabled=!v;touch.disabled=!v;if(!v){$("#smoke").classList.add("show");celebrate();$("#wish-message").hidden=false;status.textContent="Đã phát hiện thổi nến thành công!";}else{status.textContent="Nến đã sáng. Hãy nhấn “Thổi nến bằng micro” và thổi gần micro."}}
 light.addEventListener("click",()=>{if(!lit)setLit(true)});
 function stopMic(){if(blowRAF)cancelAnimationFrame(blowRAF);blowRAF=null;if(micStream){micStream.getTracks().forEach(t=>t.stop());micStream=null}if(audioCtx){audioCtx.close();audioCtx=null}}
 async function startBlow(){
  if(!lit)return;
  if(!navigator.mediaDevices?.getUserMedia){status.textContent="Trình duyệt không hỗ trợ micro. Hãy dùng nút Tắt nến bằng chạm.";touch.disabled=false;return;}
  blow.disabled=true;status.textContent="Đang xin quyền micro…";
  try{
   micStream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
   audioCtx=new (window.AudioContext||window.webkitAudioContext)();const src=audioCtx.createMediaStreamSource(micStream), analyser=audioCtx.createAnalyser();analyser.fftSize=1024;src.connect(analyser);
   const buf=new Uint8Array(analyser.fftSize);let baseline=0,aboveSince=0,started=performance.now();
   status.textContent="Micro đã bật. Hãy thổi rõ vào micro trong khoảng 1–2 giây.";
   const detect=()=>{
    analyser.getByteTimeDomainData(buf);let sum=0;for(let i=0;i<buf.length;i++){const d=(buf[i]-128)/128;sum+=d*d}
    const rms=Math.sqrt(sum/buf.length);baseline=baseline*.96+rms*.04;const threshold=Math.max(.075,baseline*2.8);
    if(rms>threshold){if(!aboveSince)aboveSince=performance.now();if(performance.now()-aboveSince>260){stopMic();setLit(false);return;}}else aboveSince=0;
    if(performance.now()-started>12000){stopMic();blow.disabled=false;touch.disabled=false;status.textContent="Chưa nhận diện được tiếng thổi. Thử lại gần micro hoặc dùng nút chạm.";return;}
    blowRAF=requestAnimationFrame(detect);
   };detect();
  }catch(e){stopMic();blow.disabled=false;touch.disabled=false;status.textContent="Không có quyền truy cập micro hoặc micro bị lỗi. Bạn có thể cấp quyền rồi thử lại, hoặc dùng nút chạm."}
 }
 blow.addEventListener("click",startBlow);
 touch.addEventListener("click",()=>{if(lit){stopMic();setLit(false);status.textContent="Đã tắt nến bằng thao tác chạm thay thế."}});
}
function celebrate(){const box=$("#confetti");box.innerHTML="";for(let i=0;i<48;i++){const el=document.createElement("i");el.style.left=(Math.random()*100)+"%";el.style.top=(Math.random()*25)+"%";el.style.animationDelay=(Math.random()*.45)+"s";el.style.transform=`rotate(${Math.random()*180}deg)`;box.append(el)}}
function adminUI(){
 const root=$("#admin-root");
 root.innerHTML=`<div class="admin"><p class="eyebrow">FAMILY CMS · VERSION 2.5</p><h2>Quản trị hành trình Bé Ken</h2><div id="admin-auth"></div><div id="admin-panel"></div></div>`;
 if(!sb){$("#admin-auth").innerHTML='<p class="empty">Chưa cấu hình Supabase. Mở config.js và nhập Project URL cùng anon key.</p>';return;}
 $("#admin-auth").innerHTML=`<div class="row2"><div><label>Email quản trị</label><input id="adm-email" type="email" autocomplete="username"></div><div><label>Mật khẩu</label><input id="adm-pass" type="password" autocomplete="current-password"></div></div><button class="primary" id="adm-login">Đăng nhập</button><button class="secondary" id="adm-logout">Đăng xuất</button><p id="adm-msg" class="status"></p>`;
 $("#adm-login").onclick=async()=>{const {data,error}=await sb.auth.signInWithPassword({email:$("#adm-email").value,password:$("#adm-pass").value});if(error){$("#adm-msg").textContent=error.message;return;}await verifyAdmin();};
 $("#adm-logout").onclick=async()=>{await sb.auth.signOut();$("#admin-panel").innerHTML="";$("#adm-msg").textContent="Đã đăng xuất."};
 verifyAdmin();
}
async function verifyAdmin(){
 const {data:{user}}=await sb.auth.getUser();if(!user)return;
 const {data,error}=await sb.from("admin_users").select("user_id").eq("user_id",user.id).maybeSingle();
 if(error||!data){$("#adm-msg").textContent="Tài khoản chưa được cấp quyền quản trị.";await sb.auth.signOut();return;}
 $("#adm-msg").textContent="Đã xác thực quyền quản trị.";adminPanel();
}
async function adminPanel(){
 const panel=$("#admin-panel");
 panel.innerHTML=`<div class="admin-tabs"><button class="secondary active" data-tab="timeline">Timeline 365 ngày</button><button class="secondary" data-tab="videos">Video</button><button class="secondary" data-tab="all">Toàn bộ media</button><button class="secondary" data-tab="music">♫ Nhạc nền</button><button class="secondary" data-tab="banner">Banner trang chủ</button></div><div id="admin-content"></div>`;
 panel.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>{panel.querySelectorAll("[data-tab]").forEach(x=>x.classList.remove("active"));b.classList.add("active");b.dataset.tab==="music"?renderMusicAdmin():b.dataset.tab==="banner"?renderBannerAdmin():renderAdmin(b.dataset.tab)});
 renderAdmin("timeline");
}
async function fetchAdmin(){const {data,error}=await sb.from("media_assets").select("*").order("sort_order").order("created_at");if(error)throw error;return data||[]}
async function renderAdmin(tab){
 const c=$("#admin-content");c.innerHTML='<p class="muted">Đang tải…</p>';
 let rows;try{rows=await fetchAdmin()}catch(e){c.textContent=e.message;return;}
 const filtered=rows.filter(x=>tab==="timeline"?x.media_type==="image"&&x.show_timeline:tab==="videos"?x.media_type==="video":true);
 const isTimeline=tab==="timeline", isVideo=tab==="videos";
 const accept=isTimeline?"image/*":isVideo?"video/*":"image/*,video/*";
 const heading=isTimeline?"Thêm dấu mốc hành trình":isVideo?"Thêm video":"Thêm vào thư viện media";
 const helper=isTimeline?"Chỉ nhận ảnh. Ảnh tải lên tại đây sẽ được đưa vào Timeline 365 ngày.":isVideo?"Chỉ nhận video. Có thể chọn nhiều video cùng lúc.":"Chọn hoặc kéo thả một hay nhiều ảnh/video. Ảnh chỉ vào timeline khi bật tùy chọn tương ứng.";
 c.innerHTML=`<form id="media-form" class="upload-form">
 <h3>${heading}</h3><p class="muted">${helper}</p>
 <label class="drop-zone" id="media-drop" for="up-file"><span class="drop-icon">⇧</span><strong>Kéo thả tệp vào đây</strong><span>hoặc nhấn để chọn từ thiết bị</span><small>Cho phép chọn nhiều tệp cùng lúc · ${isTimeline?"Ảnh":isVideo?"Video":"Ảnh và video"}</small><input id="up-file" type="file" accept="${accept}" multiple required></label>
 <div class="selected-files" id="selected-files">Chưa chọn tệp.</div>
 <div class="row2"><div><label>Tên / tiêu đề (áp dụng khi chỉ chọn 1 tệp)</label><input id="up-title" placeholder="Để trống sẽ lấy tên tệp"></div><div><label>Số thứ tự bắt đầu</label><input id="up-order" type="number" value="10" step="1"></div></div>
 <div class="row2"><div><label>Ngày dấu mốc (áp dụng cho ảnh timeline)</label><input id="up-date" type="date"></div><div><label>Nhãn ngày</label><input id="up-label" placeholder="Ngày đầu tiên / 1 tháng tuổi"></div></div>
 <label>Chú thích (áp dụng khi chỉ chọn 1 tệp)</label><textarea id="up-caption" placeholder="Viết vài dòng về khoảnh khắc này…"></textarea>
 ${!isVideo?'<label class="check-line"><input id="up-timeline" type="checkbox" '+(isTimeline?'checked disabled':'checked')+'> Đưa ảnh vào timeline (chỉ áp dụng cho ảnh)</label>':''}
 <label class="check-line"><input id="up-published" type="checkbox" checked> Xuất bản công khai</label>
 <button class="primary" type="submit">Tải lên tất cả tệp đã chọn</button><span id="up-status" class="status" aria-live="polite"></span></form>
 <h3>${isTimeline?"Các dấu mốc trong hành trình":isVideo?"Danh sách video":"Thư viện ảnh và video"} (${filtered.length})</h3>
 <p class="muted">Kéo thả từng mục trong danh sách để thay đổi thứ tự hiển thị.</p>
 <div class="admin-list">${filtered.map(x=>`<div class="admin-item" draggable="true" data-drag-id="${x.id}">${x.media_type==="image"?`<img src="${esc(x.public_url)}">`:'<div class="media-type-icon">🎬</div>'}<div><strong>${esc(x.title)}</strong><small>${x.media_type==="image"?"Ảnh":"Video"} · Thứ tự: ${x.sort_order} · ${esc(x.milestone_date||"Không đặt ngày")} · ${x.is_published?"Đã xuất bản":"Đang ẩn"}${x.show_timeline?" · Có trong timeline":""}</small><small>${esc(x.caption||"")}</small></div><div><button class="secondary" data-edit="${x.id}">Sửa</button><button class="secondary" data-hide="${x.id}">${x.is_published?"Ẩn":"Xuất bản"}</button><button class="secondary" data-del="${x.id}">Xóa</button></div></div>`).join("")||'<div class="empty">Chưa có nội dung trong mục này.</div>'}</div>
 <button class="secondary" id="backup-btn">Xuất backup metadata JSON</button>`;
 const fileInput=c.querySelector("#up-file"), drop=c.querySelector("#media-drop"), selected=c.querySelector("#selected-files");
 const showFiles=()=>{const fs=[...fileInput.files];selected.textContent=fs.length?`Đã chọn ${fs.length} tệp: `+fs.map(f=>f.name).join(", "):"Chưa chọn tệp.";};
 fileInput.addEventListener("change",showFiles);
 ["dragenter","dragover"].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.classList.add("drag-over")}));
 ["dragleave","drop"].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.classList.remove("drag-over")}));
 drop.addEventListener("drop",e=>{const files=[...e.dataTransfer.files];const valid=files.filter(f=>isTimeline?f.type.startsWith("image/"):isVideo?f.type.startsWith("video/"):(f.type.startsWith("image/")||f.type.startsWith("video/")));if(!valid.length){alert(isTimeline?"Mục Timeline chỉ nhận tệp ảnh.":isVideo?"Mục Video chỉ nhận tệp video.":"Chỉ nhận ảnh và video.");return;}const dt=new DataTransfer();valid.forEach(f=>dt.items.add(f));fileInput.files=dt.files;showFiles();});
 c.querySelector("#media-form").onsubmit=uploadMedia;
 c.querySelectorAll("[data-hide]").forEach(b=>b.onclick=async()=>{const x=rows.find(r=>r.id===b.dataset.hide);const {error}=await sb.from("media_assets").update({is_published:!x.is_published}).eq("id",x.id);if(error)alert(error.message);else{renderAdmin(tab);loadMedia()}});
 c.querySelectorAll("[data-del]").forEach(b=>b.onclick=async()=>{if(!confirm("Xóa media và file trên Storage?"))return;const x=rows.find(r=>r.id===b.dataset.del);const {error:e}=await sb.storage.from(cfg.mediaBucket).remove([x.storage_path]);if(e){alert(e.message);return;}const {error}=await sb.from("media_assets").delete().eq("id",x.id);if(error){alert(error.message);return;}renderAdmin(tab);loadMedia()});
 c.querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>editMedia(rows.find(r=>r.id===b.dataset.edit),tab));
 c.querySelector("#backup-btn").onclick=()=>downloadJSON(rows);
 let dragged=null;
 c.querySelectorAll("[data-drag-id]").forEach(card=>{
  card.addEventListener("dragstart",()=>{dragged=card.dataset.dragId;card.style.opacity=".45"});
  card.addEventListener("dragend",()=>{card.style.opacity="1";dragged=null});
  card.addEventListener("dragover",ev=>ev.preventDefault());
  card.addEventListener("drop",async ev=>{
   ev.preventDefault();const target=card.dataset.dragId;if(!dragged||dragged===target)return;
   const ordered=[...c.querySelectorAll("[data-drag-id]")].map(el=>el.dataset.dragId);
   const from=ordered.indexOf(dragged),to=ordered.indexOf(target);ordered.splice(to,0,ordered.splice(from,1)[0]);
   const results=await Promise.all(ordered.map((id,i)=>sb.from("media_assets").update({sort_order:(i+1)*10}).eq("id",id)));
   const failed=results.find(r=>r.error);
   if(failed)alert("Không lưu được thứ tự: "+failed.error.message);else{await loadMedia();renderAdmin(tab)}
  });
 });
}
async function uploadMedia(e){
 e.preventDefault();const files=[...$("#up-file").files],status=$("#up-status");if(!files.length)return;
 const tab=$("#up-file").accept==="image/*"?"timeline":$("#up-file").accept==="video/*"?"videos":"all";
 const titleInput=$("#up-title").value.trim(),caption=$("#up-caption").value.trim(),baseOrder=Number($("#up-order").value)||10;
 const timelineBox=$("#up-timeline"),published=$("#up-published").checked,date=$("#up-date").value||null,label=$("#up-label").value.trim();
 const maxVideo=(cfg.maxVideoMB||50)*1024*1024;let done=0,errors=[];
 for(const file of files){
  const type=file.type.startsWith("video/")?"video":file.type.startsWith("image/")?"image":"";
  if(!type||(tab==="timeline"&&type!=="image")||(tab==="videos"&&type!=="video")){errors.push(file.name+": sai định dạng");continue;}
  if(type==="video"&&file.size>maxVideo){errors.push(file.name+": video vượt "+(cfg.maxVideoMB||50)+" MB");continue;}
  if(type==="image"&&file.size>maxVideo){errors.push(file.name+": ảnh vượt giới hạn 50 MB");continue;}
  const ext=(file.name.split(".").pop()||"bin").replace(/[^a-z0-9]/gi,"").toLowerCase();
  const path=`${type}/${Date.now()}-${crypto.randomUUID()}.${ext}`;
  status.textContent=`Đang tải ${done+1}/${files.length}: ${file.name}`;
  const up=await sb.storage.from(cfg.mediaBucket).upload(path,file,{upsert:false,contentType:file.type});
  if(up.error){errors.push(file.name+": "+up.error.message);continue;}
  const {data:{publicUrl}}=sb.storage.from(cfg.mediaBucket).getPublicUrl(path);
  const cleanName=file.name.replace(/\.[^.]+$/,"");
  const row={media_type:type,title:files.length===1&&titleInput?titleInput:cleanName,caption:files.length===1?caption:"",sort_order:baseOrder+done*10,milestone_date:type==="image"&&(tab==="timeline"||timelineBox?.checked)?date:null,day_label:type==="image"&&(tab==="timeline"||timelineBox?.checked)?label:"",show_timeline:type==="image"&&(tab==="timeline"||timelineBox?.checked),is_published:published,storage_path:path,public_url:publicUrl,content_type:file.type,file_size:file.size};
  const ins=await sb.from("media_assets").insert(row);
  if(ins.error){await sb.storage.from(cfg.mediaBucket).remove([path]);errors.push(file.name+": "+ins.error.message);continue;}
  done++;
 }
 status.textContent=`Đã tải thành công ${done}/${files.length} tệp.`+(errors.length?" Lỗi: "+errors.join(" | "):"");
 if(done){await loadMedia();renderAdmin(tab)}
}
async function editMedia(x,tab){
 const title=prompt("Tên / tiêu đề:",x.title);if(title===null)return;
 const caption=prompt("Chú thích:",x.caption||"");if(caption===null)return;
 const order=Number(prompt("Số thứ tự:",x.sort_order));if(!Number.isFinite(order))return;
 const date=prompt("Ngày dấu mốc (YYYY-MM-DD, để trống nếu không dùng):",x.milestone_date||"");if(date===null)return;
 const {error}=await sb.from("media_assets").update({title,caption,sort_order:order,milestone_date:date||null}).eq("id",x.id);
 if(error)alert(error.message);else{await loadMedia();renderAdmin(tab)}
}
async function renderBannerAdmin(){
 const c=$("#admin-content");c.innerHTML='<p class="muted">Đang tải ảnh…</p>';const [{data:slides,error:se},{data:imgs,error:ie}]=await Promise.all([sb.from("hero_slides").select("*").order("sort_order"),sb.from("media_assets").select("id,title,public_url,is_published").eq("media_type","image").eq("is_published",true).order("created_at",{ascending:false})]);
 if(se){c.innerHTML=`<div class="empty">Chưa có bảng hero_slides. Hãy chạy SQL v2.5. ${esc(se.message)}</div>`;return}if(ie){c.textContent=ie.message;return}
 c.innerHTML=`<h3>Thêm ảnh từ thư viện</h3><form id="banner-form"><label>Chọn ảnh</label><select id="banner-media" required>${imgs.map(x=>`<option value="${x.id}">${esc(x.title)}</option>`).join("")}</select><div class="row2"><div><label>Tiêu đề hiển thị</label><input id="banner-title" placeholder="Bé Ken"></div><div><label>Thứ tự</label><input id="banner-order" type="number" value="10"></div></div><button class="primary">Thêm vào banner</button></form><p class="muted">Có thể dùng ảnh đã tải trong thư viện. Muốn thêm ảnh mới, hãy tải ảnh ở tab Toàn bộ media trước.</p><h3>Danh sách banner (${slides.length})</h3><div class="admin-list">${slides.map(x=>`<div class="admin-item"><img src="${esc(x.image_url)}"><div><strong>${esc(x.title||"Bé Ken")}</strong><small>Thứ tự: ${x.sort_order} · ${x.is_active?"Đang hiển thị":"Đang ẩn"}</small></div><div><button class="secondary" data-banner-toggle="${x.id}">${x.is_active?"Ẩn":"Hiện"}</button><button class="secondary" data-banner-edit="${x.id}">Sửa thứ tự</button><button class="secondary" data-banner-del="${x.id}">Xóa</button></div></div>`).join("")||'<div class="empty">Chưa có ảnh banner.</div>'}</div>`;
 c.querySelector("#banner-form").onsubmit=async e=>{e.preventDefault();const img=imgs.find(x=>x.id===c.querySelector("#banner-media").value);if(!img)return;const {error}=await sb.from("hero_slides").insert({media_asset_id:img.id,title:c.querySelector("#banner-title").value.trim()||img.title,image_url:img.public_url,sort_order:Number(c.querySelector("#banner-order").value)||10,is_active:true});if(error)alert(error.message);else{await loadHeroSlides();renderBannerAdmin();}};
 c.querySelectorAll("[data-banner-toggle]").forEach(b=>b.onclick=async()=>{const x=slides.find(v=>v.id===b.dataset.bannerToggle);const {error}=await sb.from("hero_slides").update({is_active:!x.is_active}).eq("id",x.id);if(error)alert(error.message);else{await loadHeroSlides();renderBannerAdmin()}});
 c.querySelectorAll("[data-banner-del]").forEach(b=>b.onclick=async()=>{if(!confirm("Xóa ảnh khỏi danh sách banner? File ảnh trong thư viện vẫn được giữ."))return;const {error}=await sb.from("hero_slides").delete().eq("id",b.dataset.bannerDel);if(error)alert(error.message);else{await loadHeroSlides();renderBannerAdmin()}});
 c.querySelectorAll("[data-banner-edit]").forEach(b=>b.onclick=async()=>{const x=slides.find(v=>v.id===b.dataset.bannerEdit);const n=Number(prompt("Thứ tự hiển thị:",x.sort_order));if(!Number.isFinite(n))return;const {error}=await sb.from("hero_slides").update({sort_order:n}).eq("id",x.id);if(error)alert(error.message);else{await loadHeroSlides();renderBannerAdmin()}});
}
async function renderMusicAdmin(){
 const c=$("#admin-content");c.innerHTML='<p class="muted">Đang tải danh sách nhạc…</p>';
 const {data:rows,error}=await sb.from("music_tracks").select("*").order("sort_order",{ascending:true}).order("created_at",{ascending:true});
 if(error){c.innerHTML=`<div class="empty">Chưa có bảng music_tracks hoặc chưa chạy SQL cập nhật v2.3. Chi tiết: ${esc(error.message)}</div>`;return}
 c.innerHTML=`<form id="music-form"><h3>Thêm bài hát / bản nhạc nền</h3>
 <label class="drop-zone" id="music-drop" for="music-file"><span class="drop-icon">♫</span><strong>Kéo thả tệp nhạc vào đây</strong><span>hoặc nhấn để chọn từ thiết bị</span><small>Hỗ trợ chọn nhiều bài cùng lúc · MP3, M4A, OGG, WAV, AAC</small><input id="music-file" type="file" accept="audio/*,.mp3,.m4a,.ogg,.wav,.aac" multiple required></label><div class="selected-files" id="music-selected-files">Chưa chọn tệp.</div>
 <div class="row2"><div><label>Tên bài nhạc (áp dụng khi chỉ chọn 1 tệp)</label><input id="music-title-input" placeholder="Để trống sẽ lấy tên tệp"></div><div><label>Nghệ sĩ / nguồn (không bắt buộc)</label><input id="music-artist-input" placeholder="Tên nghệ sĩ"></div></div>
 <div class="row2"><div><label>Thứ tự phát</label><input id="music-order" type="number" value="10" step="1"></div><div><label>Trạng thái</label><select id="music-published"><option value="true">Công khai</option><option value="false">Ẩn</option></select></div></div>
 <button class="primary" type="submit">Tải lên tất cả bài nhạc đã chọn</button><span id="music-upload-status" class="status"></span></form>
 <h3>Danh sách phát (${rows.length} bài)</h3><div class="admin-list">${rows.map(t=>`<div class="admin-item"><div style="font-size:28px;text-align:center">♫</div><div><strong>${esc(t.title)}</strong><small>${esc(t.artist||"Không ghi nghệ sĩ")} · Thứ tự: ${t.sort_order} · ${t.is_published?"Đang công khai":"Đang ẩn"}</small><audio controls preload="none" src="${esc(t.public_url)}" style="width:100%;height:30px;margin-top:6px"></audio></div><div><button class="secondary" data-music-edit="${t.id}">Sửa</button><button class="secondary" data-music-toggle="${t.id}">${t.is_published?"Ẩn":"Công khai"}</button><button class="secondary" data-music-del="${t.id}">Xóa</button></div></div>`).join("")||'<div class="empty">Chưa có bài nhạc. Hãy tải tệp âm thanh đầu tiên lên.</div>'}</div>`;
 c.querySelector("#music-form").onsubmit=uploadMusic;
 const musicInput=c.querySelector("#music-file"),musicDrop=c.querySelector("#music-drop"),musicSelected=c.querySelector("#music-selected-files");
 const showMusicFiles=()=>{const fs=[...musicInput.files];musicSelected.textContent=fs.length?`Đã chọn ${fs.length} tệp: `+fs.map(f=>f.name).join(", "):"Chưa chọn tệp.";};
 musicInput.addEventListener("change",showMusicFiles);
 ["dragenter","dragover"].forEach(ev=>musicDrop.addEventListener(ev,e=>{e.preventDefault();musicDrop.classList.add("drag-over")}));
 ["dragleave","drop"].forEach(ev=>musicDrop.addEventListener(ev,e=>{e.preventDefault();musicDrop.classList.remove("drag-over")}));
 musicDrop.addEventListener("drop",e=>{const files=[...e.dataTransfer.files].filter(f=>f.type.startsWith("audio/")||/\.(mp3|m4a|ogg|wav|aac)$/i.test(f.name));if(!files.length){alert("Chỉ nhận tệp âm thanh.");return;}const dt=new DataTransfer();files.forEach(f=>dt.items.add(f));musicInput.files=dt.files;showMusicFiles();});
 c.querySelectorAll("[data-music-toggle]").forEach(b=>b.onclick=async()=>{const t=rows.find(x=>x.id===b.dataset.musicToggle);const {error}=await sb.from("music_tracks").update({is_published:!t.is_published}).eq("id",t.id);if(error)alert(error.message);else{await loadMusic();renderMusicAdmin()}});
 c.querySelectorAll("[data-music-del]").forEach(b=>b.onclick=async()=>{if(!confirm("Xóa bài nhạc này khỏi danh sách?"))return;const t=rows.find(x=>x.id===b.dataset.musicDel);const {error:se}=await sb.storage.from(cfg.mediaBucket).remove([t.storage_path]);if(se){alert(se.message);return}const {error}=await sb.from("music_tracks").delete().eq("id",t.id);if(error)alert(error.message);else{await loadMusic();renderMusicAdmin()}});
 c.querySelectorAll("[data-music-edit]").forEach(b=>b.onclick=async()=>{const t=rows.find(x=>x.id===b.dataset.musicEdit);const title=prompt("Tên bài nhạc:",t.title);if(title===null)return;const artist=prompt("Nghệ sĩ / nguồn:",t.artist||"");if(artist===null)return;const order=Number(prompt("Thứ tự phát:",t.sort_order));if(!Number.isFinite(order))return;const {error}=await sb.from("music_tracks").update({title,artist,sort_order:order}).eq("id",t.id);if(error)alert(error.message);else{await loadMusic();renderMusicAdmin()}});
}
async function uploadMusic(e){
 e.preventDefault();const files=[...$("#music-file").files],status=$("#music-upload-status");if(!files.length)return;
 const titleInput=$("#music-title-input").value.trim(),artist=$("#music-artist-input").value.trim(),baseOrder=Number($("#music-order").value)||10,published=$("#music-published").value==="true";
 let done=0,errors=[];
 for(const file of files){
  if(!file.type.startsWith("audio/")&&!/\.(mp3|m4a|ogg|wav|aac)$/i.test(file.name)){errors.push(file.name+": không phải tệp âm thanh");continue}
  if(file.size>(cfg.maxMusicMB||50)*1024*1024){errors.push(file.name+": vượt giới hạn "+(cfg.maxMusicMB||50)+" MB");continue}
  const ext=(file.name.split(".").pop()||"mp3").replace(/[^a-z0-9]/gi,"").toLowerCase(),path=`audio/${Date.now()}-${crypto.randomUUID()}.${ext}`;
  status.textContent=`Đang tải ${done+1}/${files.length}: ${file.name}`;
  const up=await sb.storage.from(cfg.mediaBucket).upload(path,file,{upsert:false,contentType:file.type||"audio/mpeg"});
  if(up.error){errors.push(file.name+": "+up.error.message);continue}
  const {data:{publicUrl}}=sb.storage.from(cfg.mediaBucket).getPublicUrl(path);
  const title=files.length===1&&titleInput?titleInput:file.name.replace(/\.[^.]+$/,"");
  const row={title,artist,sort_order:baseOrder+done*10,is_published:published,storage_path:path,public_url:publicUrl,content_type:file.type||"audio/mpeg",file_size:file.size};
  const {error}=await sb.from("music_tracks").insert(row);
  if(error){await sb.storage.from(cfg.mediaBucket).remove([path]);errors.push(file.name+": "+error.message);continue}
  done++;
 }
 status.textContent=`Đã thêm ${done}/${files.length} bài nhạc.`+(errors.length?" Lỗi: "+errors.join(" | "):"");
 if(done){await loadMusic();renderMusicAdmin()}
}
function downloadJSON(data){const blob=new Blob([JSON.stringify({exported_at:new Date().toISOString(),media_assets:data},null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="be-ken-media-backup.json";a.click();URL.revokeObjectURL(a.href)}
$("#admin-open").onclick=()=>{$("#admin-modal").hidden=false;adminUI()};
$("#admin-close").onclick=()=>$("#admin-modal").hidden=true;
$("#admin-modal").addEventListener("click",e=>{if(e.target.id==="admin-modal")e.currentTarget.hidden=true});
candle();initMusicPlayer();initGallery();initHero();loadMedia();loadMusic();loadHeroSlides();
if("serviceWorker" in navigator&&location.protocol.startsWith("http"))navigator.serviceWorker.register("./sw.js").catch(()=>{});
})();