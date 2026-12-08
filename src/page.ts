// Single-page MVP UI. No framework, no build step: Bun serves this HTML,
// the inline script talks to the JSON API in src/server.ts.
export const PAGE = `<!doctype html>
<html lang="tr"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Öğrenci–Danışman Proje Takip</title>
<style>
body{font-family:ui-sans-serif,system-ui,sans-serif;margin:0;background:#f3f4f1;color:#1d2420}
header{background:#205c4b;color:#fff;padding:14px 20px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
header h1{font-size:19px;margin:0;font-weight:650}
main{max-width:980px;margin:20px auto;padding:0 16px 40px}
.card{background:#fff;border:1px solid #dfe3dd;border-radius:10px;padding:16px;margin:0 0 14px}
h2{font-size:17px;margin:0 0 8px} h3{font-size:15px;margin:14px 0 6px}
label{display:block;font-size:13px;font-weight:600;margin:8px 0 3px}
input,textarea,select{width:100%;box-sizing:border-box;padding:8px;border:1px solid #b9c0b6;border-radius:6px;font:inherit}
button{background:#205c4b;color:#fff;border:0;border-radius:6px;padding:8px 14px;font:inherit;cursor:pointer;margin:8px 6px 0 0}
button.secondary{background:#e7ece7;color:#205c4b;border:1px solid #b9c0b6}
button.danger{background:#8a3324}
:focus-visible{outline:3px solid #d99a2b;outline-offset:2px}
.badge{display:inline-block;padding:2px 8px;border-radius:99px;background:#e7ece7;font-size:12px;font-weight:650}
.badge.warn{background:#f6e3c5}.badge.ok{background:#d7ecd9}.badge.bad{background:#f3d2cb}
.muted{color:#4c564f;font-size:13px}.error{background:#f3d2cb;border-radius:8px;padding:10px 14px}.okmsg{background:#d7ecd9;border-radius:8px;padding:10px 14px}
.row{display:flex;gap:8px;flex-wrap:wrap}.row>*{flex:1;min-width:180px}
ul{margin:6px 0;padding-left:20px} li{margin:4px 0}
.demo{background:#fdf6e3;border:1px solid #d9c27a;border-radius:8px;padding:10px 14px;margin-top:12px;font-size:14px}
code{background:#eef0ee;padding:1px 5px;border-radius:4px}
</style></head><body>
<header><h1>Öğrenci–Danışman Görüşme ve Proje Takip Sistemi</h1><span id="who"></span></header>
<main id="app"><p>Yükleniyor…</p></main>
<script>
var me=null, advisors=[];
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function fmt(d){return d?new Date(d).toLocaleString('tr-TR'):''}
function statusLabel(s){return {todo:'Yapılacak',in_progress:'Devam ediyor',submitted:'Teslim edildi',revision_requested:'Düzeltme istendi',approved:'Onaylandı',pending:'Onay bekliyor',rejected:'Reddedildi',cancelled:'İptal edildi'}[s]||s}
function badge(s){var c=(s=='approved')?'ok':((s=='revision_requested'||s=='pending')?'warn':((s=='rejected'||s=='cancelled')?'bad':''));return '<span class="badge '+c+'">'+esc(statusLabel(s))+'</span>'}
async function api(path,opts){
  var r=await fetch(path,opts);
  if(r.status==401){me=null;render();throw new Error('Oturum kapandı. Tekrar giriş yapın.')}
  var d=await r.json().catch(function(){return{}});
  if(!r.ok)throw new Error(d.error||('Hata '+r.status));
  return d;
}
function showMsg(text,ok){document.getElementById('app').innerHTML='<div class="'+(ok?'okmsg':'error')+'">'+esc(text)+'</div><p><button onclick="load()">Panele dön</button></p>'}
function loginPage(err){
  document.getElementById('who').textContent='';
  document.getElementById('app').innerHTML=
  '<div class="card"><h2>Giriş yap</h2>'+
  (err?'<div class="error">'+esc(err)+'</div>':'')+
  '<form id="loginForm"><label for="email">E-posta</label><input id="email" type="email" required autocomplete="username">'+
  '<label for="password">Parola</label><input id="password" type="password" required autocomplete="current-password">'+
  '<button type="submit">Giriş yap</button></form>'+
  '<div class="demo"><strong>Sınav demosu — hazır hesaplar (parola: <code>123456</code>):</strong><br>'+
  'Danışman: <code>danisman1@example.test</code><br>Öğrenci: <code>ogrenci1@example.test</code> · <code>ogrenci2@example.test</code><br>'+
  'Diğerleri: danisman2@, ogrenci3@, ogrenci4@ aynı etki alanıyla.</div></div>';
  document.getElementById('loginForm').onsubmit=async function(e){e.preventDefault();
    try{me=await api('/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:document.getElementById('email').value,password:document.getElementById('password').value})});load();}
    catch(ex){loginPage(ex.message)}};
}
function render(){ if(me) load(); else loginPage(''); }
async function logout(){await fetch('/api/logout',{method:'POST'});me=null;loginPage('');}
function post(path,body){return api(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})}
async function act(fn){try{await fn();load();}catch(e){showMsg(e.message,false)}}
function f(id){return document.getElementById(id).value.trim()}
function iso(id){var v=document.getElementById(id).value;return v?new Date(v).toISOString():''}
function meetingHtml(m){
  var s='<li>'+esc(fmt(m.starts_at))+' – '+esc(fmt(m.ends_at))+' '+badge(m.status)+' <span class="muted">'+esc(m.note)+' · Grup: '+esc(m.group_name)+'</span>';
  if(me.role=='advisor'&&m.status=='pending')s+=' <button class="secondary" onclick="decideMeeting(\\''+m.id+'\\',\\'approved\\')">Onayla</button><button class="danger" onclick="decideMeeting(\\''+m.id+'\\',\\'rejected\\')">Reddet</button>';
  if(m.status=='pending'||m.status=='approved')s+=' <button class="secondary" onclick="decideMeeting(\\''+m.id+'\\',\\'cancelled\\')">İptal et</button>';
  return s+'</li>';
}
function decideMeeting(id,d){act(function(){return post('/api/meetings/'+id+'/decision',{decision:d})})}
function taskHtml(t,g){
  var s='<div class="card"><strong>'+esc(t.title)+'</strong> '+badge(t.status)+'<div class="muted">'+esc(t.description)+'</div><div class="muted">Son teslim: '+esc(fmt(t.due_at))+'</div>';
  if(me.role=='student'&&t.status=='todo')s+='<button class="secondary" onclick="startTask(\\''+t.id+'\\')">Çalışmaya başla</button>';
  (t.submissions||[]).forEach(function(sub){
    s+='<div><h3>Sürüm '+sub.version+' '+badge(sub.is_late?'submitted':'approved')+(sub.is_late?' <span class="badge bad">Geç teslim</span>':'')+'</h3><div class="muted">'+esc(fmt(sub.submitted_at))+' · '+esc(sub.uploader_name)+(sub.note?' · '+esc(sub.note):'')+'</div><ul>';
    (sub.files||[]).forEach(function(fl){s+='<li><a href="/api/files/'+fl.id+'">'+esc(fl.original_name)+'</a> <span class="muted">('+Math.round(fl.size_bytes/1024)+' KB)</span></li>'});
    s+='</ul>';
    if(sub.review)s+='<div>'+badge(sub.review.decision)+' <span class="muted">'+esc(fmt(sub.review.created_at))+'</span><br>'+esc(sub.review.feedback)+'</div>';
    if(me.role=='advisor'&&sub.version==t.latest_version&&!sub.review){
      s+='<label>Değerlendirme notu (zorunlu)</label><textarea id="fb-'+sub.id+'" rows="2"></textarea>'+
      '<button onclick="review(\\''+sub.id+'\\',\\'approved\\')">Onayla</button><button class="danger" onclick="review(\\''+sub.id+'\\',\\'revision_requested\\')">Düzeltme iste</button>';
    }
    s+='</div>';
  });
  if(me.role=='student'&&(t.status=='todo'||t.status=='in_progress'||t.status=='revision_requested')){
    s+='<form onsubmit="submitWork(event,\\''+t.id+'\\')"><h3>Teslim et (PDF/ZIP/DOCX, en fazla 5 dosya)</h3>'+
    '<label for="note-'+t.id+'">Teslim notu</label><input id="note-'+t.id+'">'+
    '<label for="files-'+t.id+'">Dosyalar</label><input id="files-'+t.id+'" type="file" multiple required accept=".pdf,.zip,.docx">'+
    '<button type="submit">Teslim et</button></form>';
  }
  return s+'</div>';
}
function startTask(id){act(function(){return post('/api/tasks/'+id+'/start',{})})}
function review(subId,decision){act(function(){return post('/api/reviews',{submissionId:subId,decision:decision,feedback:f('fb-'+subId)})})}
function submitWork(e,taskId){e.preventDefault();act(async function(){
  var fd=new FormData();fd.append('taskId',taskId);fd.append('note',f('note-'+taskId));
  var files=document.getElementById('files-'+taskId).files;
  for(var i=0;i<files.length;i++)fd.append('files',files[i]);
  await api('/api/submissions',{method:'POST',body:fd});
})}
async function load(){
  try{
    var d=await api('/api/dashboard');
    me=d.user; advisors=d.advisors||[];
    document.getElementById('who').innerHTML=esc(me.full_name)+' ('+(me.role=='advisor'?'Danışman':'Öğrenci')+') <button class="secondary" onclick="logout()">Çıkış</button>';
    var h='';
    if(me.role=='student'&&d.groups.length==0){
      var opts=advisors.map(function(a){return '<option value="'+a.id+'">'+esc(a.full_name)+' — '+esc(a.email)+'</option>'}).join('');
      h+='<div class="card"><h2>Grup ve proje oluştur</h2><form id="groupForm">'+
      '<label for="gname">Grup adı</label><input id="gname" required>'+
      '<label for="gadv">Danışman</label><select id="gadv">'+opts+'</select>'+
      '<label for="gsecond">İkinci üyenin e-postası (isteğe bağlı)</label><input id="gsecond" type="email" placeholder="ogrenci3@example.test">'+
      '<label for="gtitle">Proje başlığı</label><input id="gtitle">'+
      '<label for="gdesc">Proje açıklaması</label><textarea id="gdesc" rows="3"></textarea>'+
      '<button type="submit">Grubu oluştur</button></form><p class="muted">Bir öğrenci yalnızca bir grupta olabilir; grup en fazla 2 kişiliktir.</p></div>';
    }
    if(me.role=='advisor'){
      h+='<div class="card"><h2>Uygun saat ekle</h2><form id="slotForm"><div class="row"><div><label for="sstart">Başlangıç</label><input id="sstart" type="datetime-local" required></div>'+
      '<div><label for="send">Bitiş</label><input id="send" type="datetime-local" required></div></div>'+
      '<button type="submit">Saati ekle</button></form></div>';
    }
    d.groups.forEach(function(g){
      h+='<div class="card"><h2>'+esc(g.name)+' — '+esc(g.project?g.project.title:'(proje girilmedi)')+'</h2>';
      h+='<div class="muted">'+esc(g.project?g.project.description:'')+'</div>';
      h+='<div class="muted">Danışman: '+esc(g.advisor_name||'—')+' · Üyeler: '+g.members.map(function(m){return esc(m.full_name)+' ('+esc(m.member_no)+')'}).join(', ')+'</div>';
      if(me.role=='student'&&!g.project){
        h+='<form id="proj-'+g.id+'"><label>Proje başlığı</label><input id="pt-'+g.id+'" required><label>Açıklama</label><textarea id="pd-'+g.id+'" required></textarea><button type="submit">Projeyi kaydet</button></form>';
      }
      h+='<h3>Görüşmeler</h3><ul>'+(g.meetings.map(meetingHtml).join('')||'<li class="muted">Henüz görüşme yok.</li>')+'</ul>';
      if(me.role=='student'&&g.free_slots&&g.free_slots.length){
        h+='<label for="slot-'+g.id+'">Uygun saat seç</label><select id="slot-'+g.id+'">'+g.free_slots.map(function(s){return '<option value="'+s.id+'">'+esc(fmt(s.starts_at))+' – '+esc(fmt(s.ends_at))+'</option>'}).join('')+'</select>'+
        '<label for="mnote-'+g.id+'">Görüşme notu</label><input id="mnote-'+g.id+'" placeholder="örn. Gereksinim taslağını konuşacağız">'+
        '<button onclick="requestMeeting(\\''+g.id+'\\')">Görüşme talep et</button>';
      }
      if(me.role=='advisor'){
        h+='<h3>Görev ata</h3><form id="task-'+g.id+'"><label>Başlık</label><input id="tt-'+g.id+'" required>'+
        '<label>Açıklama</label><textarea id="td-'+g.id+'" rows="2" required></textarea>'+
        '<label>Son teslim</label><input id="tdu-'+g.id+'" type="datetime-local" required>'+
        '<button type="submit">Görevi ata</button></form>';
      }
      h+='<h3>Görevler</h3>'+(g.tasks.map(function(t){return taskHtml(t,g)}).join('')||'<p class="muted">Henüz görev yok.</p>');
      h+='</div>';
    });
    if(me.role=='advisor'&&d.groups.length==0)h+='<div class="card">Sorumlu olduğunuz bir grup yok. Öğrenciler grup oluşturup sizi seçtiğinde burada görünür.</div>';
    document.getElementById('app').innerHTML=h;
    var gf=document.getElementById('groupForm');
    if(gf)gf.onsubmit=function(e){e.preventDefault();act(function(){return post('/api/groups',{name:f('gname'),advisorId:f('gadv')||null,secondEmail:f('gsecond'),projectTitle:f('gtitle'),projectDescription:f('gdesc')})})};
    var sf=document.getElementById('slotForm');
    if(sf)sf.onsubmit=function(e){e.preventDefault();act(function(){return post('/api/slots',{startsAt:iso('sstart'),endsAt:iso('send')})})};
    d.groups.forEach(function(g){
      var pf=document.getElementById('proj-'+g.id);
      if(pf)pf.onsubmit=function(e){e.preventDefault();act(function(){return post('/api/groups/'+g.id+'/project',{title:f('pt-'+g.id),description:f('pd-'+g.id)})})};
      var tf=document.getElementById('task-'+g.id);
      if(tf)tf.onsubmit=function(e){e.preventDefault();act(function(){return post('/api/tasks',{groupId:g.id,title:f('tt-'+g.id),description:f('td-'+g.id),dueAt:iso('tdu-'+g.id)})})};
    });
  }catch(e){ if(!me)loginPage(e.message); else showMsg(e.message,false); }
}
function requestMeeting(gid){
  var slot=document.getElementById('slot-'+gid).value, note=f('mnote-'+gid);
  if(!note){showMsg('Görüşme notu yazın.',false);return}
  act(function(){return post('/api/meetings',{groupId:gid,slotId:slot,note:note})});
}
api('/api/me').then(function(u){me=u;load()}).catch(function(){loginPage('')});
</script></body></html>`;
