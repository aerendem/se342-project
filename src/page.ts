// Single-page MVP UI (dead simple, no framework).
// Design goal for the midterm demo: every screen says (1) where you are,
// (2) what this section is for, (3) what to do next. API lives in src/server.ts.
export const PAGE = `<!doctype html>
<html lang="tr"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Öğrenci–Danışman Proje Takip Sistemi</title>
<style>
*{box-sizing:border-box}
body{font-family:ui-sans-serif,system-ui,sans-serif;margin:0;background:#f3f4f1;color:#1d2420;font-size:16px;line-height:1.55}
header.top{background:#205c4b;color:#fff;padding:18px 20px}
header.top h1{font-size:21px;margin:0;font-weight:700}
header.top p{margin:4px 0 0;font-size:14px;opacity:.9}
.headrow{max-width:980px;margin:0 auto;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
main{max-width:980px;margin:20px auto;padding:0 16px 48px}
.card{background:#fff;border:1px solid #dfe3dd;border-radius:10px;padding:20px;margin:0 0 16px}
h2{font-size:20px;margin:0 0 6px} h3{font-size:17px;margin:20px 0 8px} h3:first-child{margin-top:0}
.help{color:#4c564f;font-size:14px;margin:0 0 10px}
label{display:block;font-size:14px;font-weight:650;margin:12px 0 4px}
input,textarea,select{width:100%;padding:11px;border:1px solid #aeb8ab;border-radius:7px;font:inherit;background:#fff}
button{background:#205c4b;color:#fff;border:0;border-radius:7px;padding:12px 18px;font:inherit;font-weight:650;cursor:pointer;margin:10px 8px 0 0;min-height:46px}
button.secondary{background:#eef2ee;color:#205c4b;border:1px solid #aeb8ab}
button.danger{background:#8a3324}
button.big{width:100%;font-size:17px;padding:14px;margin-top:14px}
:focus-visible{outline:3px solid #d99a2b;outline-offset:2px}
.badge{display:inline-block;padding:3px 10px;border-radius:99px;background:#e7ece7;font-size:13px;font-weight:700}
.badge.warn{background:#f6e3c5}.badge.ok{background:#d7ecd9}.badge.bad{background:#f3d2cb}
.muted{color:#4c564f;font-size:14px}.small{font-size:13px}
.error{background:#f3d2cb;border-radius:8px;padding:12px 16px;margin:0 0 12px}
.okmsg{background:#d7ecd9;border-radius:8px;padding:12px 16px;margin:0 0 12px;font-weight:600}
.nextstep{background:#fff8e6;border:2px solid #d99a2b;border-radius:10px;padding:16px 20px;margin:0 0 16px}
.nextstep strong{font-size:17px}
.item{border:1px solid #dfe3dd;border-radius:8px;padding:14px 16px;margin:0 0 10px;background:#fbfcfb}
.item.attention{border:2px solid #d99a2b;background:#fffbf2}
.steps{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0;font-size:13px}
.steps span{padding:4px 10px;border-radius:99px;background:#eef2ee}
.steps span.on{background:#205c4b;color:#fff;font-weight:700}
.row{display:flex;gap:10px;flex-wrap:wrap}.row>*{flex:1;min-width:200px}
ul{margin:6px 0;padding-left:20px} li{margin:5px 0}
.demo{background:#fdf6e3;border:1px solid #d9c27a;border-radius:8px;padding:14px 16px;margin-top:14px}
code{background:#eef0ee;padding:1px 5px;border-radius:4px}
.stepnum{display:inline-block;background:#205c4b;color:#fff;border-radius:99px;width:28px;height:28px;line-height:28px;text-align:center;font-weight:700;margin-right:8px;font-size:15px}
.reviewbox{border-radius:8px;padding:12px 14px;margin-top:10px}
.reviewbox.ok{background:#d7ecd9}.reviewbox.fix{background:#f6e3c5}
hr.sep{border:0;border-top:1px solid #dfe3dd;margin:18px 0}
</style></head><body>
<header class="top"><div class="headrow"><div><h1>Öğrenci–Danışman Proje Takip Sistemi</h1><p>Görüşme • Görev • Teslim • Geri bildirim — hepsi tek sayfada</p></div><span id="who"></span></div></header>
<main id="app"><p>Yükleniyor…</p></main>
<script>
var me=null, okMsg='';
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function fmt(d){return d?new Date(d).toLocaleString('tr-TR',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):''}
function daysLeft(due){var ms=new Date(due)-Date.now();var g=Math.ceil(Math.abs(ms)/864e5);if(ms>=0)return g==0?'Bugün son gün!':g+' gün kaldı';return g+' gün geçti (geç teslim kabul edilir)'}
function statusInfo(s){
  return {
    todo:['Yapılacak','Henüz başlamadınız. Başlamak için aşağıdaki düğmeye basın.'],
    in_progress:['Devam ediyor','Çalışıyorsunuz. Tesliminizi aşağıdaki bölümden gönderebilirsiniz.'],
    submitted:['Teslim edildi, danışman bakıyor','Yeni sürüm yüklenemez. Danışmanın değerlendirmesi bekleniyor.'],
    revision_requested:['Düzeltme istendi','Danışmanın notunu okuyup yeni sürüm yükleyin.'],
    approved:['Onaylandı','Tamamlandı. Yapılacak bir şey kalmadı.'],
    pending:['Onay bekliyor','Danışmanın cevabı bekleniyor. Yapacak bir şey yok.'],
    rejected:['Reddedildi','Bu saat onaylanmadı. Başka bir uygun saat seçebilirsiniz.'],
    cancelled:['İptal edildi','Bu görüşme iptal oldu. Gerekirse yeni talep oluşturun.']
  }[s]||[s,''];
}
function badge(s){var i=statusInfo(s);var c=(s=='approved')?'ok':((s=='revision_requested'||s=='pending')?'warn':((s=='rejected'||s=='cancelled')?'bad':''));return '<span class="badge '+c+'">'+esc(i[0])+'</span>'}
async function api(path,opts){
  var r=await fetch(path,opts);
  if(r.status==401){me=null;render();throw new Error('Oturumunuz kapandı. Tekrar giriş yapın.')}
  var d=await r.json().catch(function(){return{}});
  if(!r.ok)throw new Error(d.error||('Hata '+r.status));
  return d;
}
function post(path,body){return api(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})}
async function act(fn,msg){try{await fn();okMsg=msg||'İşleminiz tamamlandı.';load();}catch(e){showMsg(e.message,false)}}
function f(id){var el=document.getElementById(id);return el?el.value.trim():''}
function iso(id){var v=f(id);return v?new Date(v).toISOString():''}
function showMsg(text,ok){document.getElementById('app').innerHTML='<div class="'+(ok?'okmsg':'error')+'">'+esc(text)+'</div><p><button onclick="load()">Panele dön</button></p>'}
function loginPage(err){
  document.getElementById('who').textContent='';
  document.getElementById('app').innerHTML=
  '<div class="card"><h2>Hoş geldiniz — hesabınızla giriş yapın</h2>'+
  '<p class="help">Öğrenciyseniz kendi grubunuzu, danışmansanız sorumlu olduğunuz grupları görürsünüz.</p>'+
  (err?'<div class="error">'+esc(err)+'</div>':'')+
  '<button class="big" onclick="demoLogin(\\'ogrenci1@example.test\\')">Öğrenci olarak gir (demo)</button>'+
  '<button class="big secondary" onclick="demoLogin(\\'danisman1@example.test\\')">Danışman olarak gir (demo)</button>'+
  '<hr class="sep"><p class="help">veya kendi hesabınızla:</p>'+
  '<form id="loginForm"><label for="email">E-posta adresiniz</label><input id="email" type="email" required autocomplete="username" placeholder="ornek@okul.edu.tr">'+
  '<label for="password">Parolanız</label><input id="password" type="password" required autocomplete="current-password">'+
  '<button type="submit" class="big">Giriş yap</button></form>'+
  '<div class="demo"><strong>Sınav demosu için hazır hesaplar</strong> (parola hepsinde: <code>123456</code>)<br>'+
  'Danışman: <code>danisman1@example.test</code><br>Öğrenci: <code>ogrenci1@example.test</code>, <code>ogrenci2@example.test</code><br>'+
  '<span class="muted">Diğer demo hesapları: danisman2@, ogrenci3@, ogrenci4@ (aynı etki alanı).</span></div></div>'+
  '<div class="card"><h2>Sistem nasıl çalışır?</h2><ul>'+
  '<li><strong>1.</strong> Danışman uygun görüşme saatlerini açar, öğrenci grup adına görüşme talep eder.</li>'+
  '<li><strong>2.</strong> Danışman görevi (açıklama + son teslim tarihi) ile birlikte atar.</li>'+
  '<li><strong>3.</strong> Öğrenci dosyasını teslim eder; danışman onaylar veya düzeltme isteyip not yazar. Eski sürümler silinmez.</li></ul></div>';
  document.getElementById('loginForm').onsubmit=async function(e){e.preventDefault();tryLogin(f('email'),f('password'))};
}
async function tryLogin(email,password){
  try{me=await api('/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:email,password:password})});okMsg='Giriş başarılı. Hoş geldiniz!';load();}
  catch(ex){loginPage(ex.message)}
}
function demoLogin(email){tryLogin(email,'123456')}
async function logout(){await fetch('/api/logout',{method:'POST'});me=null;okMsg='';loginPage('')}
function render(){ if(me) load(); else loginPage(''); }
function meetingHtml(m){
  var i=statusInfo(m.status), att=(me.role=='advisor'&&m.status=='pending')?' attention':'';
  var s='<div class="item'+att+'"><strong>'+esc(fmt(m.starts_at))+' – '+esc(fmt(m.ends_at))+'</strong> '+badge(m.status)+
  '<div>'+esc(m.note)+' — <span class="muted">'+esc(m.group_name)+'</span></div><div class="muted">'+esc(i[1])+'</div>';
  if(me.role=='advisor'&&m.status=='pending')
    s+='<button onclick="decideMeeting(\\''+m.id+'\\',\\'approved\\')">Bu görüşmeyi onayla</button><button class="danger" onclick="decideMeeting(\\''+m.id+'\\',\\'rejected\\')">Reddet</button>';
  if(m.status=='pending'||m.status=='approved')
    s+='<button class="secondary" onclick="decideMeeting(\\''+m.id+'\\',\\'cancelled\\')">Görüşmeyi iptal et</button>';
  return s+'</div>';
}
function decideMeeting(id,d){var msg=d=='approved'?'Görüşme onaylandı. Öğrenci bunu panelinde görecek.':(d=='rejected'?'Görüşme reddedildi. Öğrenci başka saat seçebilir.':'Görüşme iptal edildi.');act(function(){return post('/api/meetings/'+id+'/decision',{decision:d})},msg)}
function progressSteps(t){
  var order=['todo','in_progress','submitted','approved'];
  var cur=t.status=='revision_requested'?'submitted':t.status;
  var labels={todo:'Başlanmadı',in_progress:'Çalışıyorum',submitted:'Teslim ettim',approved:'Danışman onayladı'};
  var idx=order.indexOf(cur);
  return '<div class="steps">'+order.map(function(s,i){return '<span class="'+(i<=idx?'on':'')+'">'+labels[s]+'</span>'}).join('')+(t.status=='revision_requested'?'<span class="on" style="background:#8a5a1d">Düzeltme bekleniyor</span>':'')+'</div>';
}
function submissionHtml(sub,t){
  var s='<div class="item"><strong>Sürüm '+sub.version+'</strong> — '+esc(fmt(sub.submitted_at))+' · '+esc(sub.uploader_name);
  if(sub.is_late)s+=' <span class="badge bad">Geç teslim</span>';
  if(sub.note)s+='<div class="muted">Notunuz: '+esc(sub.note)+'</div>';
  s+='<ul>'+(sub.files||[]).map(function(fl,i){return '<li>Dosya '+(i+1)+': <a href="/api/files/'+fl.id+'">'+esc(fl.original_name)+' dosyasını indir</a> <span class="muted">('+Math.round(fl.size_bytes/1024)+' KB)</span></li>'}).join('')+'</ul>';
  if(sub.review){
    var ok=sub.review.decision=='approved';
    s+='<div class="reviewbox '+(ok?'ok':'fix')+'"><strong>Danışmanın değerlendirmesi:</strong> '+(ok?'Onaylandı':'Düzeltme istendi')+'<br>'+esc(sub.review.feedback)+'</div>';
  }
  if(me.role=='advisor'&&sub.version==t.latest_version&&!sub.review){
    s+='<label for="fb-'+sub.id+'">Değerlendirme notunuz (zorunlu — öğrenciye aynen görünür)</label>'+
    '<textarea id="fb-'+sub.id+'" rows="3" placeholder="Örn. Giriş bölümü iyi; kaynakçayı ekleyip gönderin."></textarea>'+
    '<button onclick="review(\\''+sub.id+'\\',\\'approved\\')">Onayla ve bitir</button>'+
    '<button class="danger" onclick="review(\\''+sub.id+'\\',\\'revision_requested\\')">Düzeltme iste (öğrenci yeni sürüm yükleyebilsin)</button>';
  }
  return s+'</div>';
}
function taskHtml(t){
  var i=statusInfo(t.status);
  var s='<div class="item'+(t.status=='revision_requested'?' attention':'')+'"><strong style="font-size:17px">'+esc(t.title)+'</strong> '+badge(t.status)+
  '<div>'+esc(t.description)+'</div><div class="muted">Son teslim: <strong>'+esc(fmt(t.due_at))+'</strong> — '+esc(daysLeft(t.due_at))+'</div>'+
  progressSteps(t)+'<div class="muted">'+esc(i[1])+'</div>';
  if(me.role=='student'&&t.status=='todo')s+='<button onclick="startTask(\\''+t.id+'\\')">Çalışmaya başladım</button>';
  (t.submissions||[]).forEach(function(sub){s+=submissionHtml(sub,t)});
  if(me.role=='student'&&(t.status=='todo'||t.status=='in_progress'||t.status=='revision_requested')){
    s+='<form onsubmit="submitWork(event,\\''+t.id+'\\')"><h3 style="margin-top:16px">Teslim et</h3>'+
    '<p class="help">PDF, ZIP veya DOCX dosyası seçin (en fazla 5 dosya, her biri en fazla 20 MB). Dosyanız kaydedilir; danışmanınız panelinde görür.</p>'+
    '<label for="files-'+t.id+'">1) Dosyalarınızı seçin</label><input id="files-'+t.id+'" type="file" multiple required accept=".pdf,.zip,.docx">'+
    '<label for="note-'+t.id+'">2) Varsa kısa bir not yazın (isteğe bağlı)</label><input id="note-'+t.id+'" placeholder="Örn. İlk taslak, kaynakça sonra eklenecek">'+
    '<button type="submit" class="big">Teslimi gönder</button></form>';
  }
  if(me.role=='student'&&t.status=='submitted')s+='<p class="help" style="margin-top:10px">Tesliminiz danışmanınızda. Danışman karar verince burada görünecek; düzeltme isterse aynı yerden yeni sürüm yükleyebilirsiniz.</p>';
  if(me.role=='student'&&t.status=='approved')s+='<p class="help" style="margin-top:10px">Bu görev onaylandı, yapacak bir şey kalmadı.</p>';
  return s+'</div>';
}
function startTask(id){act(function(){return post('/api/tasks/'+id+'/start',{})},'Görev "devam ediyor" olarak işaretlendi. Artık teslim edebilirsiniz.')}
function review(subId,decision){act(function(){return post('/api/reviews',{submissionId:subId,decision:decision,feedback:f('fb-'+subId)})},decision=='approved'?'Teslim onaylandı, görev bitti olarak işaretlendi.':'Düzeltme isteğiniz öğrenciye iletildi; öğrenci yeni sürüm yükleyebilir.')}
function submitWork(e,taskId){e.preventDefault();act(async function(){
  var fd=new FormData();fd.append('taskId',taskId);fd.append('note',f('note-'+taskId));
  var files=document.getElementById('files-'+taskId).files;
  for(var i=0;i<files.length;i++)fd.append('files',files[i]);
  await api('/api/submissions',{method:'POST',body:fd});
},'Tesliminiz alındı. Danışmanınız değerlendirdiğinde burada görünecek.')}
function nextStepHtml(d){
  var msg='';
  if(me.role=='student'){
    if(d.groups.length==0)msg='Önce grubunuzu oluşturun. Grup adını yazın, danışmanınızı ve varsa grup arkadaşınızı seçin.';
    else{
      var g=d.groups[0], revision=(g.tasks||[]).find(function(t){return t.status=='revision_requested'});
      var todo=(g.tasks||[]).find(function(t){return t.status=='todo'||t.status=='in_progress'});
      var pending=(g.meetings||[]).some(function(m){return m.status=='pending'});
      if(!g.project)msg='Grubunuz hazır. Şimdi proje başlığınızı ve kısa açıklamanızı yazın (aşağıdaki formdan).';
      else if(revision)msg='Önce düzeltme bekleyen görevle başlayın: “'+revision.title+'” — danışmanın notunu okuyup yeni sürüm yükleyin.';
      else if(todo)msg='Sıradaki görev: “'+todo.title+'”. '+(todo.status=='todo'?'Önce “Çalışmaya başladım”a basın, sonra dosyanızı teslim edin.':'Dosyanızı aşağıdaki “Teslim et” bölümünden gönderin.');
      else if(!pending&&g.free_slots&&g.free_slots.length)msg='İsterseniz danışmanınızdan görüşme talep edebilirsiniz (aşağıda uygun saatler var).';
      else msg='Şu an sizden beklenen bir işlem yok. Yeni görev veya görüşme cevabı geldiğinde burada belirecektir.';
    }
  } else {
    var needsReview=0, pendingMeetings=0;
    d.groups.forEach(function(g){ (g.meetings||[]).forEach(function(m){if(m.status=='pending')pendingMeetings++}); (g.tasks||[]).forEach(function(t){ if(t.status=='submitted')needsReview++; }); });
    if(d.groups.length==0)msg='Henüz sorumlu olduğunuz bir grup yok. Bir öğrenci grup oluşturup sizi seçtiğinde grubunuz burada görünecektir.';
    else if(pendingMeetings>0)msg=pendingMeetings+' görüşme talebi onayınızı bekliyor (aşağıda sarı işaretli). Önce onlara karar verin.';
    else if(needsReview>0)msg=needsReview+' teslim değerlendirme bekliyor. Teslim kartının altına notunuzu yazıp onaylayın veya düzeltme isteyin.';
    else msg='Bekleyen iş yok. Dilerseniz uygun saat ekleyin veya grubunuza yeni görev atayın.';
  }
  return '<div class="nextstep"><strong>Sıradaki adımınız:</strong><br>'+esc(msg)+'</div>';
}
function groupCreateHtml(d){
  var opts=(d.advisors||[]).map(function(a){return '<option value="'+a.id+'">'+esc(a.full_name)+' ('+esc(a.email)+')</option>'}).join('');
  return '<div class="card"><span class="stepnum">1</span><h2 style="display:inline">Önce grubunuzu oluşturun</h2>'+
  '<p class="help">En fazla 2 kişi olursunuz. Tek başınıza da grup kurabilirsiniz; danışmanınızı seçin. Bir öğrenci yalnızca bir grupta olabilir.</p>'+
  '<form id="groupForm"><label for="gname">Grup adı</label><input id="gname" required placeholder="Örn. Yıldız Grubu">'+
  '<label for="gadv">Danışmanınız</label><select id="gadv">'+opts+'</select>'+
  '<label for="gsecond">Grup arkadaşınızın e-postası (yoksa boş bırakın)</label><input id="gsecond" type="email" placeholder="ogrenci3@example.test">'+
  '<label for="gtitle">Proje başlığı</label><input id="gtitle" placeholder="Örn. Kütüphane Rezervasyon Sistemi">'+
  '<label for="gdesc">Proje açıklaması (birkaç cümle)</label><textarea id="gdesc" rows="3" placeholder="Projeniz ne yapacak, kimin için?"></textarea>'+
  '<button type="submit" class="big">Grubumu oluştur</button></form></div>';
}
function groupHtml(g){
  var h='<div class="card"><span class="stepnum">1</span><h2 style="display:inline">'+esc(g.name)+' grubu — '+esc(g.project?g.project.title:'(proje henüz girilmedi)')+'</h2>';
  if(g.project)h+='<p>'+esc(g.project.description)+'</p>';
  h+='<p class="muted">Danışman: <strong>'+esc(g.advisor_name||'henüz seçilmedi')+'</strong> · Grup arkadaşlarınız: '+g.members.map(function(m){return esc(m.full_name)+(m.student_id==me.id||m.email==me.email?' (siz)':'')}).join(', ')+'</p>';
  if(me.role=='student'&&!g.project){
    h+='<form id="proj-'+g.id+'"><h3>Projenizi yazın</h3><p class="help">Başlık ve kısa açıklama yeterlidir; sonra her zaman değiştirebilirsiniz.</p>'+
    '<label>Proje başlığı</label><input id="pt-'+g.id+'" required placeholder="Örn. Öğrenci–Danışman Proje Takip Sistemi">'+
    '<label>Proje açıklaması</label><textarea id="pd-'+g.id+'" rows="3" required placeholder="Projeniz neyi çözecek?"></textarea>'+
    '<button type="submit">Projeyi kaydet</button></form>';
  }
  h+='<h3><span class="stepnum">2</span>Görüşmeler</h3><p class="help">Danışmanınızın açtığı saatlerden birini seçip notunuzu yazın. Danışmanınız onaylayınca görüşme kesinleşir.</p>';
  h+=(g.meetings.map(meetingHtml).join('')||'<p class="muted">Henüz görüşme talebiniz yok.</p>');
  if(me.role=='student'){
    if(g.free_slots&&g.free_slots.length){
      h+='<div class="item"><label for="slot-'+g.id+'">Uygun saat seçin</label><select id="slot-'+g.id+'">'+g.free_slots.map(function(s){return '<option value="'+s.id+'">'+esc(fmt(s.starts_at))+' – '+esc(fmt(s.ends_at))+'</option>'}).join('')+'</select>'+
      '<label for="mnote-'+g.id+'">Ne konuşmak istiyorsunuz? (zorunlu)</label><input id="mnote-'+g.id+'" placeholder="Örn. Gereksinim taslağını göstereceğiz">'+
      '<button onclick="requestMeeting(\\''+g.id+'\\')">Görüşme talebi gönder</button></div>';
    } else if(!g.advisor_id) h+='<p class="muted">Grubunuza danışman seçilmediği için görüşme talep edemezsiniz.</p>';
    else h+='<p class="muted">Danışmanınız henüz uygun saat açmadı. Saat açınca burada görünecek.</p>';
  }
  h+='<h3><span class="stepnum">3</span>Görevler ve teslimler</h3><p class="help">Danışmanınızın verdiği görevler burada listelenir. Durumunuz her kartta yazmaktadır; sırasıyla: başlayın → teslim edin → danışman değerlendirsin.</p>';
  if(me.role=='advisor'){
    h+='<form id="task-'+g.id+'" class="item"><strong>Bu gruba yeni görev ata</strong>'+
    '<label>Görev başlığı</label><input id="tt-'+g.id+'" required placeholder="Örn. Gereksinim analizini hazırlayın">'+
    '<label>Açıklama (öğrenci bunu okuyacak)</label><textarea id="td-'+g.id+'" rows="2" required placeholder="Ne yapılacak, hangi dosyalar teslim edilecek?"></textarea>'+
    '<label>Son teslim tarihi</label><input id="tdu-'+g.id+'" type="datetime-local" required>'+
    '<button type="submit">Görevi ata</button></form>';
  }
  h+=(g.tasks.map(taskHtml).join('')||'<p class="muted">Henüz görev yok. '+(me.role=='student'?'Danışmanınız görev atadığında burada görünecek.':'Yukarıdaki formu kullanarak ilk görevi atayın.')+'</p>');
  return h+'</div>';
}
async function load(){
  try{
    var d=await api('/api/dashboard');
    me=d.user;
    document.getElementById('who').innerHTML='<span style="margin-right:10px">'+esc(me.full_name)+' ('+(me.role=='advisor'?'Danışman':'Öğrenci')+')</span><button class="secondary" onclick="logout()">Çıkış yap</button>';
    var h=(okMsg?'<div class="okmsg">'+esc(okMsg)+'</div>':''); okMsg='';
    h+='<div class="card" style="padding:14px 20px"><strong style="font-size:18px">Merhaba '+esc(me.full_name.split(' ')[0])+', hoş geldiniz.</strong> <span class="muted">Rolünüz: '+(me.role=='advisor'?'Danışman':'Öğrenci')+'</span></div>';
    h+=nextStepHtml(d);
    if(me.role=='student'&&d.groups.length==0)h+=groupCreateHtml(d);
    if(me.role=='advisor'){
      h+='<div class="card"><span class="stepnum">0</span><h2 style="display:inline">Uygun saat ekleyin</h2>'+
      '<p class="help">Öğrencilerinizin sizden görüşme isteyebilmesi için önce müsait olduğunuz bir aralık yazın. Çakışan saatler kabul edilmez.</p>'+
      '<form id="slotForm"><div class="row"><div><label for="sstart">Başlangıç</label><input id="sstart" type="datetime-local" required></div>'+
      '<div><label for="send">Bitiş</label><input id="send" type="datetime-local" required></div></div>'+
      '<button type="submit">Bu saati ekle</button></form></div>';
    }
    h+=d.groups.map(groupHtml).join('');
    if(me.role=='advisor'&&d.groups.length==0)h+='<div class="card"><p class="muted">Henüz sorumlu olduğunuz grup yok. Bir öğrenci grup oluşturup sizi danışman seçtiğinde grubunuz burada görünecektir.</p></div>';
    document.getElementById('app').innerHTML=h;
    var gf=document.getElementById('groupForm');
    if(gf)gf.onsubmit=function(e){e.preventDefault();act(function(){return post('/api/groups',{name:f('gname'),advisorId:f('gadv')||null,secondEmail:f('gsecond'),projectTitle:f('gtitle'),projectDescription:f('gdesc')})},'Grubunuz oluşturuldu. Artık görüşme talep edebilir ve görevleri takip edebilirsiniz.')};
    var sf=document.getElementById('slotForm');
    if(sf)sf.onsubmit=function(e){e.preventDefault();act(function(){return post('/api/slots',{startsAt:iso('sstart'),endsAt:iso('send')})},'Uygun saatiniz öğrencilerinize açıldı. Artık görüşme talep edebilirler.')};
    d.groups.forEach(function(g){
      var pf=document.getElementById('proj-'+g.id);
      if(pf)pf.onsubmit=function(e){e.preventDefault();act(function(){return post('/api/groups/'+g.id+'/project',{title:f('pt-'+g.id),description:f('pd-'+g.id)})},'Projeniz kaydedildi.')};
      var tf=document.getElementById('task-'+g.id);
      if(tf)tf.onsubmit=function(e){e.preventDefault();act(function(){return post('/api/tasks',{groupId:g.id,title:f('tt-'+g.id),description:f('td-'+g.id),dueAt:iso('tdu-'+g.id)})},'Görev öğrenciye atandı; öğrenci panelinde görebilir.')};
    });
  }catch(e){ if(!me)loginPage(e.message); else showMsg(e.message,false); }
}
function requestMeeting(gid){
  var slot=document.getElementById('slot-'+gid).value, note=f('mnote-'+gid);
  if(!note){showMsg('Görüşme notu yazın: ne konuşmak istiyorsunuz?',false);return}
  act(function(){return post('/api/meetings',{groupId:gid,slotId:slot,note:note})},'Görüşme talebiniz gönderildi. Danışmanınız onaylayınca burada görünecek.');
}
api('/api/me').then(function(u){me=u;load()}).catch(function(){loginPage('')});
</script></body></html>`;
