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
 audio.volume=Number($("#music-volume").value||0.35);
 try{await audio.play();musicEnabled=true;saveMusicPref(true);updateMusicUI()}
 catch(e){musicEnabled=false;saveMusicPref(false);updateMusicUI();$("#music-status").textContent="Trình duyệt chặn tự phát. Chạm nút ♫ để phát."}
}
async function loadMusic(){
 if(!sb){updateMusicUI();return}
 const {data,error}=await sb.from("music_tracks").select("id,title,artist,public_url,sort_order,is_published").eq("is_published",true).order("sort_order",{ascending:true}).order("created_at",{ascending:true});
 if(error){$("#music-status").textContent="Không tải được danh sách nhạc";return}
 musicTracks=data||[];
 const remembered=(()=>{try{return localStorage.getItem("ken-music-track")}catch{return null}})();
 musicIndex=Math.max(0,musicTracks.findIndex(t=>t.id===remembered));
 updateMusicUI();
 // Browsers generally block audible autoplay. If the visitor previously enabled music,
 // wait for the first real interaction and then attempt playback once.
 if(musicPref()&&musicTracks.length){let attempted=false;const start=()=>{if(attempted)return;attempted=true;document.removeEventListener("pointerdown",start);document.removeEventListener("keydown",start);playMusic(musicIndex)};document.addEventListener("pointerdown",start,{once:true});document.addEventListener("keydown",start,{once:true});$("#music-status").textContent="Chạm vào trang để tiếp tục phát nhạc"}
}
function initMusicPlayer(){
 const audio=audioEl();if(!audio)return;
 $("#music-toggle").addEventListener("click",async()=>{if(musicEnabled){audio.pause();musicEnabled=false;saveMusicPref(false);updateMusicUI()}else{musicEnabled=true;saveMusicPref(true);await playMusic(musicIndex)}});
 $("#music-track-select").addEventListener("change",e=>{const i=Number(e.target.value);try{localStorage.setItem("ken-music-track",musicTracks[i]?.id||"")}catch{};if(musicEnabled)playMusic(i);else{musicIndex=i;audio.src=musicTracks[i]?.public_url||"";updateMusicUI()}});
 $("#music-prev").addEventListener("click",()=>{const i=(musicIndex-1+musicTracks.length)%musicTracks.length;try{localStorage.setItem("ken-music-track",musicTracks[i].id)}catch{};playMusic(i)});
 $("#music-next").addEventListener("click",()=>{const i=(musicIndex+1)%musicTracks.length;try{localStorage.setItem("ken-music-track",musicTracks[i].id)}catch{};playMusic(i)});
 $("#music-volume").addEventListener("input",e=>{audio.volume=Number(e.target.value)});
 audio.addEventListener("ended",()=>{if(musicTracks.length)playMusic((musicIndex+1)%musicTracks.length)});
 audio.addEventListener("play",updateMusicUI);audio.addEventListener("pause",updateMusicUI);
 document.addEventListener("play",e=>{if(e.target.tagName==="VIDEO"&&!audio.paused){audio.pause();$("#music-status").textContent="Tạm dừng nhạc khi xem video"}},true);
}
function render(){
 const timeline=media.filter(x=>x.media_type==="image"&&x.show_timeline);
 $("#timeline-count").textContent=timeline.length+" dấu mốc";
 $("#timeline-list").innerHTML=timeline.length?timeline.map(x=>`<article class="timeline-item"><div class="memory-card"><img loading="lazy" src="${esc(x.public_url)}" alt="${esc(x.title)}"><div class="memory-body"><div class="memory-date">${esc(dateFmt(x.milestone_date))} · ${esc(x.day_label||"Kỷ niệm")}</div><h3>${esc(x.title)}</h3><p>${esc(x.caption||"Một khoảnh khắc đáng yêu của Ken.")}</p></div></div></article>`).join(""):'<div class="empty">Chưa có dấu mốc được xuất bản. Gia đình có thể thêm trong Quản trị.</div>';
 const imgs=media.filter(x=>x.media_type==="image"&&!x.show_timeline);
 $("#gallery-grid").innerHTML=imgs.length?imgs.map(x=>`<img loading="lazy" src="${esc(x.public_url)}" alt="${esc(x.title)}" title="${esc(x.title)}">`).join(""):'<div class="empty">Album sẽ xuất hiện khi gia đình đăng ảnh.</div>';
 const vids=media.filter(x=>x.media_type==="video");
 $("#video-grid").innerHTML=vids.length?vids.map(x=>`<div class="video-card"><video controls preload="metadata" playsinline src="${esc(x.public_url)}"></video><h3>${esc(x.title)}</h3></div>`).join(""):'<div class="empty">Video yêu thương sẽ được cập nhật tại đây.</div>';
}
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
 root.innerHTML=`<div class="admin"><p class="eyebrow">FAMILY CMS · VERSION 2.3</p><h2>Quản trị hành trình Bé Ken</h2><div id="admin-auth"></div><div id="admin-panel"></div></div>`;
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
 panel.innerHTML=`<div class="admin-tabs"><button class="secondary active" data-tab="timeline">Timeline 365 ngày</button><button class="secondary" data-tab="videos">Video</button><button class="secondary" data-tab="all">Toàn bộ media</button><button class="secondary" data-tab="music">♫ Nhạc nền</button></div><div id="admin-content"></div>`;
 panel.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>{panel.querySelectorAll("[data-tab]").forEach(x=>x.classList.remove("active"));b.classList.add("active");b.dataset.tab==="music"?renderMusicAdmin():renderAdmin(b.dataset.tab)});
 renderAdmin("timeline");
}
async function fetchAdmin(){const {data,error}=await sb.from("media_assets").select("*").order("sort_order").order("created_at");if(error)throw error;return data||[]}
async function renderAdmin(tab){
 const c=$("#admin-content");c.innerHTML='<p class="muted">Đang tải…</p>';
 let rows;try{rows=await fetchAdmin()}catch(e){c.textContent=e.message;return;}
 const filtered=rows.filter(x=>tab==="timeline"?x.media_type==="image"&&x.show_timeline:tab==="videos"?x.media_type==="video":true);
 c.innerHTML=`<form id="media-form"><h3>${tab==="timeline"?"Thêm dấu mốc timeline":tab==="videos"?"Thêm video":"Thêm ảnh/video"}</h3>
 <label>Tệp tải lên</label><input id="up-file" type="file" accept="image/*,video/*" required>
 <div class="row2"><div><label>Tên / tiêu đề</label><input id="up-title" required placeholder="Ví dụ: Ken tròn 1 tháng"></div><div><label>Số thứ tự</label><input id="up-order" type="number" value="10" step="1"></div></div>
 <div class="row2"><div><label>Ngày dấu mốc</label><input id="up-date" type="date"></div><div><label>Nhãn ngày</label><input id="up-label" placeholder="Ngày đầu tiên / 1 tháng tuổi"></div></div>
 <label>Chú thích</label><textarea id="up-caption" placeholder="Viết vài dòng về khoảnh khắc này…"></textarea>
 <label><input id="up-timeline" type="checkbox" checked style="width:auto"> Đưa ảnh vào timeline (ảnh)</label>
 <label><input id="up-published" type="checkbox" checked style="width:auto"> Xuất bản công khai</label>
 <button class="primary" type="submit">Tải lên và lưu</button><span id="up-status" class="status"></span></form>
 <h3>Danh sách quản lý</h3><div class="admin-list">${filtered.map(x=>`<div class="admin-item" draggable="true" data-drag-id="${x.id}">${x.media_type==="image"?`<img src="${esc(x.public_url)}">`:'<div>🎬 Video</div>'}<div><strong>${esc(x.title)}</strong><small>Thứ tự: ${x.sort_order} · ${esc(x.milestone_date||"Không đặt ngày")} · ${x.is_published?"Đã xuất bản":"Đang ẩn"}</small><small>${esc(x.caption||"")}</small></div><div><button class="secondary" data-edit="${x.id}">Sửa</button><button class="secondary" data-hide="${x.id}">${x.is_published?"Ẩn":"Xuất bản"}</button><button class="secondary" data-del="${x.id}">Xóa</button></div></div>`).join("")||'<div class="empty">Chưa có nội dung.</div>'}</div>
 <button class="secondary" id="backup-btn">Xuất backup metadata JSON</button>`;
 c.querySelector("#media-form").onsubmit=uploadMedia;
 c.querySelectorAll("[data-hide]").forEach(b=>b.onclick=async()=>{const x=rows.find(r=>r.id===b.dataset.hide);await sb.from("media_assets").update({is_published:!x.is_published}).eq("id",x.id);renderAdmin(tab);loadMedia()});
 c.querySelectorAll("[data-del]").forEach(b=>b.onclick=async()=>{if(!confirm("Xóa media và file trên Storage?"))return;const x=rows.find(r=>r.id===b.dataset.del);const {error:e}=await sb.storage.from(cfg.mediaBucket).remove([x.storage_path]);if(e){alert(e.message);return;}await sb.from("media_assets").delete().eq("id",x.id);renderAdmin(tab);loadMedia()});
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
   const updates=ordered.map((id,i)=>sb.from("media_assets").update({sort_order:(i+1)*10}).eq("id",id));
   const results=await Promise.all(updates);const failed=results.find(r=>r.error);
   if(failed)alert("Không lưu được thứ tự: "+failed.error.message);else{await loadMedia();renderAdmin(tab)}
  });
 });
}
async function uploadMedia(e){
 e.preventDefault();const file=$("#up-file").files[0],status=$("#up-status");if(!file)return;
 const type=file.type.startsWith("video/")?"video":"image";if(type==="video"&&file.size>(cfg.maxVideoMB||50)*1024*1024){status.textContent="Video vượt quá giới hạn "+(cfg.maxVideoMB||50)+" MB.";return;}
 const ext=(file.name.split(".").pop()||"bin").replace(/[^a-z0-9]/gi,"").toLowerCase();const path=`${type}/${Date.now()}-${crypto.randomUUID()}.${ext}`;
 status.textContent="Đang tải file lên Storage…";
 const up=await sb.storage.from(cfg.mediaBucket).upload(path,file,{upsert:false,contentType:file.type});if(up.error){status.textContent=up.error.message;return;}
 const {data:{publicUrl}}=sb.storage.from(cfg.mediaBucket).getPublicUrl(path);
 const row={media_type:type,title:$("#up-title").value.trim(),caption:$("#up-caption").value.trim(),sort_order:Number($("#up-order").value)||0,milestone_date:$("#up-date").value||null,day_label:$("#up-label").value.trim(),show_timeline:type==="image"&&$("#up-timeline").checked,is_published:$("#up-published").checked,storage_path:path,public_url:publicUrl,content_type:file.type,file_size:file.size};
 const ins=await sb.from("media_assets").insert(row);
 if(ins.error){await sb.storage.from(cfg.mediaBucket).remove([path]);status.textContent="Lưu metadata lỗi, file vừa tải đã được dọn: "+ins.error.message;return;}
 status.textContent="Đã tải lên và lưu thành công.";e.target.reset();$("#up-order").value=10;await loadMedia();renderAdmin(type==="video"?"videos":"timeline");
}
async function editMedia(x,tab){
 const title=prompt("Tên / tiêu đề:",x.title);if(title===null)return;
 const caption=prompt("Chú thích:",x.caption||"");if(caption===null)return;
 const order=Number(prompt("Số thứ tự:",x.sort_order));if(!Number.isFinite(order))return;
 const date=prompt("Ngày dấu mốc (YYYY-MM-DD, để trống nếu không dùng):",x.milestone_date||"");if(date===null)return;
 const {error}=await sb.from("media_assets").update({title,caption,sort_order:order,milestone_date:date||null}).eq("id",x.id);
 if(error)alert(error.message);else{await loadMedia();renderAdmin(tab)}
}
async function renderMusicAdmin(){
 const c=$("#admin-content");c.innerHTML='<p class="muted">Đang tải danh sách nhạc…</p>';
 const {data:rows,error}=await sb.from("music_tracks").select("*").order("sort_order",{ascending:true}).order("created_at",{ascending:true});
 if(error){c.innerHTML=`<div class="empty">Chưa có bảng music_tracks hoặc chưa chạy SQL cập nhật v2.3. Chi tiết: ${esc(error.message)}</div>`;return}
 c.innerHTML=`<form id="music-form"><h3>Thêm bài hát / bản nhạc nền</h3>
 <label>Tệp âm thanh (MP3, M4A, OGG, WAV, AAC hoặc WebM)</label><input id="music-file" type="file" accept="audio/*,.mp3,.m4a,.ogg,.wav,.aac" required>
 <div class="row2"><div><label>Tên bài nhạc</label><input id="music-title-input" required placeholder="Ví dụ: Giai điệu tuổi thơ"></div><div><label>Nghệ sĩ / nguồn (không bắt buộc)</label><input id="music-artist-input" placeholder="Tên nghệ sĩ"></div></div>
 <div class="row2"><div><label>Thứ tự phát</label><input id="music-order" type="number" value="10" step="1"></div><div><label>Trạng thái</label><select id="music-published"><option value="true">Công khai</option><option value="false">Ẩn</option></select></div></div>
 <button class="primary" type="submit">Tải nhạc lên</button><span id="music-upload-status" class="status"></span></form>
 <h3>Danh sách phát (${rows.length} bài)</h3><div class="admin-list">${rows.map(t=>`<div class="admin-item"><div style="font-size:28px;text-align:center">♫</div><div><strong>${esc(t.title)}</strong><small>${esc(t.artist||"Không ghi nghệ sĩ")} · Thứ tự: ${t.sort_order} · ${t.is_published?"Đang công khai":"Đang ẩn"}</small><audio controls preload="none" src="${esc(t.public_url)}" style="width:100%;height:30px;margin-top:6px"></audio></div><div><button class="secondary" data-music-edit="${t.id}">Sửa</button><button class="secondary" data-music-toggle="${t.id}">${t.is_published?"Ẩn":"Công khai"}</button><button class="secondary" data-music-del="${t.id}">Xóa</button></div></div>`).join("")||'<div class="empty">Chưa có bài nhạc. Hãy tải tệp âm thanh đầu tiên lên.</div>'}</div>`;
 c.querySelector("#music-form").onsubmit=uploadMusic;
 c.querySelectorAll("[data-music-toggle]").forEach(b=>b.onclick=async()=>{const t=rows.find(x=>x.id===b.dataset.musicToggle);const {error}=await sb.from("music_tracks").update({is_published:!t.is_published}).eq("id",t.id);if(error)alert(error.message);else{await loadMusic();renderMusicAdmin()}});
 c.querySelectorAll("[data-music-del]").forEach(b=>b.onclick=async()=>{if(!confirm("Xóa bài nhạc này khỏi danh sách?"))return;const t=rows.find(x=>x.id===b.dataset.musicDel);const {error:se}=await sb.storage.from(cfg.mediaBucket).remove([t.storage_path]);if(se){alert(se.message);return}const {error}=await sb.from("music_tracks").delete().eq("id",t.id);if(error)alert(error.message);else{await loadMusic();renderMusicAdmin()}});
 c.querySelectorAll("[data-music-edit]").forEach(b=>b.onclick=async()=>{const t=rows.find(x=>x.id===b.dataset.musicEdit);const title=prompt("Tên bài nhạc:",t.title);if(title===null)return;const artist=prompt("Nghệ sĩ / nguồn:",t.artist||"");if(artist===null)return;const order=Number(prompt("Thứ tự phát:",t.sort_order));if(!Number.isFinite(order))return;const {error}=await sb.from("music_tracks").update({title,artist,sort_order:order}).eq("id",t.id);if(error)alert(error.message);else{await loadMusic();renderMusicAdmin()}});
}
async function uploadMusic(e){
 e.preventDefault();const file=$("#music-file").files[0],status=$("#music-upload-status");if(!file)return;
 if(!file.type.startsWith("audio/")&&!/\.(mp3|m4a|ogg|wav|aac)$/i.test(file.name)){status.textContent="Vui lòng chọn tệp âm thanh hợp lệ.";return}
 if(file.size>(cfg.maxMusicMB||50)*1024*1024){status.textContent="Tệp nhạc vượt giới hạn "+(cfg.maxMusicMB||50)+" MB.";return}
 const ext=(file.name.split(".").pop()||"mp3").replace(/[^a-z0-9]/gi,"").toLowerCase();const path=`audio/${Date.now()}-${crypto.randomUUID()}.${ext}`;
 status.textContent="Đang tải nhạc lên…";const up=await sb.storage.from(cfg.mediaBucket).upload(path,file,{upsert:false,contentType:file.type||"audio/mpeg"});if(up.error){status.textContent=up.error.message;return}
 const {data:{publicUrl}}=sb.storage.from(cfg.mediaBucket).getPublicUrl(path);
 const row={title:$("#music-title-input").value.trim(),artist:$("#music-artist-input").value.trim(),sort_order:Number($("#music-order").value)||0,is_published:$("#music-published").value==="true",storage_path:path,public_url:publicUrl,content_type:file.type||"audio/mpeg",file_size:file.size};
 const {error}=await sb.from("music_tracks").insert(row);if(error){await sb.storage.from(cfg.mediaBucket).remove([path]);status.textContent="Không lưu được danh sách nhạc: "+error.message;return}
 status.textContent="Đã thêm nhạc thành công.";e.target.reset();$("#music-order").value=10;await loadMusic();renderMusicAdmin();
}
function downloadJSON(data){const blob=new Blob([JSON.stringify({exported_at:new Date().toISOString(),media_assets:data},null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="be-ken-media-backup.json";a.click();URL.revokeObjectURL(a.href)}
$("#admin-open").onclick=()=>{$("#admin-modal").hidden=false;adminUI()};
$("#admin-close").onclick=()=>$("#admin-modal").hidden=true;
$("#admin-modal").addEventListener("click",e=>{if(e.target.id==="admin-modal")e.currentTarget.hidden=true});
candle();initMusicPlayer();loadMedia();loadMusic();
if("serviceWorker" in navigator&&location.protocol.startsWith("http"))navigator.serviceWorker.register("./sw.js").catch(()=>{});
})();