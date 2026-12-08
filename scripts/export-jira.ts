import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { root } from "../src/db/client";
import { epics, requirements, sprint1, sprint2, sprint3, sprint4, questions } from "../planning/catalog";

const backlog = [
  ...epics.map((e) => ({ id:e.id,type:"Epic",parent:"",summary:e.title,description:e.goal,acceptance:[e.goal],tests:[],sprint:"" })),
  ...requirements.map((r) => ({ id:r.id,type:"Story",parent:r.epic,summary:`${r.id} | ${r.title}`,description:`${r.story}\nKaynak: ${r.source}. Tasarım varsayımları paydaş onayı bekler.`,acceptance:r.acceptance,tests:r.tests,sprint:"" })),
  ...questions.map((q) => ({ id:q.id,type:"Task",parent:"E-08",summary:`${q.id} | ${q.title}`,description:`${q.question}\nÖneri (onaylanmadı): ${q.proposal}`,acceptance:["Paydaş görüşü, karar tarihi ve gerekçesi kaydedilir; etkilenen gereksinim ve testler güncellenir."],tests:[],sprint:"" })),
  ...sprint1.map((t) => ({ id:t.id,type:"Task",parent:"E-08",summary:`${t.id} | ${t.title}`,description:`Sprint 1 analiz teslimi. Kanıt: ${t.evidence}`,acceptance:t.acceptance,tests:[],sprint:"Sprint 1" })),
  ...sprint4.map((t) => ({ id:t.id,type:"Task",parent:"E-07",summary:`${t.id} | ${t.title}`,description:`Sprint 4 teslimi. Kanıt: ${t.evidence}`,acceptance:t.acceptance,tests:[],sprint:"Sprint 4" })),
  ...sprint2.map((t) => ({ id:t.id,type:"Task",parent:"E-09",summary:`${t.id} | ${t.title}`,description:`Sprint 2 teslimi. Kanıt: ${t.evidence}`,acceptance:t.acceptance,tests:[],sprint:"Sprint 2" })),
  ...sprint3.map((t) => ({ id:t.id,type:"Task",parent:"E-10",summary:`${t.id} | ${t.title}`,description:`Sprint 3 teslimi. Kanıt: ${t.evidence}`,acceptance:t.acceptance,tests:[],sprint:"Sprint 3" })),
  {id:"AN-01",type:"Task",parent:"E-08",summary:"Amaç, kapsam, roller ve LLM kullanım kaydı",description:"Ödevin problemi: görüşme, görev, teslim ve geri bildirimlerin farklı kanallarda dağılması. Amaç: bu kayıtları tek ortamda izlemek. Roller: öğrenci ve danışman. Kapsam: grup/proje, danışman eşleştirmesi, görüşmeler, görevler, sürümlü teslimler ve yetkilendirme. Kapsam dışı: notlandırma, görüntülü görüşme, üniversite SSO/OBS, ödeme, yönetici arayüzü. LLM: Codex gereksinim, şema, kod ve test taslağı üretti; varsayımlar kesin kuraldan ayrıldı, PostgreSQL testleriyle kod doğrulandı; paydaş kabulü yapılmadı. Ayrıntı: docs/requirements.md.",acceptance:["Amaç, kapsam, roller, iş kuralları ve açık sorular JIRA üzerinde erişilebilir.","Öğretim üyesi projeyi görüntüleme yetkisiyle davet edilir."],tests:[],sprint:"Sprint 1"},
  {id:"QA-01",type:"Task",parent:"E-06",summary:"Test tasarımı, hata yönetimi ve kullanıcı kabul planı",description:"docs/testing.md ve planning/traceability.csv üzerinden gereksinim–test ilişkilerini takip et. Hata kaydı: sürüm/ortam, ön koşul, yeniden üretme adımları, beklenen/gerçek sonuç, önem, kanıt ve yeniden test. UAT: grup oluşturma → görüşme → görev → teslim → düzeltme → yeni sürüm → onay. Birim, entegrasyon, sistem ve kabul testlerini her story ile birlikte planla.",acceptance:["Her gereksinim testle eşleştirilir; çalıştırılmayan testler taslak olarak işaretlenir.","UAT ve yük testi yapılmadan karşılandı olarak raporlanmaz."],tests:requirements.flatMap((r)=>r.tests),sprint:""},
];
const escape = (v: unknown) => `"${String(v ?? "").replaceAll('"','""')}"`;
const csv = (rows: unknown[][]) => "\ufeff" + rows.map((row)=>row.map(escape).join(",")).join("\n")+"\n";
const linksFile = Bun.file(resolve(root,"planning/jira-links.json"));
const links = await linksFile.exists() ? (await linksFile.json()).issues as Record<string,string> : {};
await mkdir(resolve(root,"planning"),{recursive:true});
await Bun.write(resolve(root,"planning/backlog.json"),JSON.stringify(backlog,null,2)+"\n");
await Bun.write(resolve(root,"planning/jira-import.csv"),csv([
  ["Work item ID","Work type","Summary","Description","Parent","Labels"],
  ...backlog.map((b,i)=>[i+1,b.type,b.summary,`${b.description}\n\nKabul kriterleri:\n${b.acceptance.map((a,n)=>`${n+1}. ${a}`).join("\n")}\nTestler: ${b.tests.join(", ") || "inceleme/kanıt"}\nYerel kimlik: ${b.id}\nPlanlanan sprint: ${b.sprint || "Backlog"}`,b.parent ? backlog.findIndex((p)=>p.id===b.parent)+1 : "",`odpt-${b.id.toLowerCase()}`]),
]));
await Bun.write(resolve(root,"planning/traceability.csv"),csv([
  ["Requirement","Jira key","Jira URL","Epic","Tests","Source","Implementation"],
  ...requirements.map((r)=>[r.id,links[r.id]??"",links[r.id]?`https://aed-proje.atlassian.net/browse/${links[r.id]}`:"",r.epic,r.tests.join(";"),r.source,r.tests.some(t=>t.startsWith("DB-"))?"DB kısıtları kısmen hazır; API/UI ve UAT planlandı":"Planlandı; ürün doğrulaması yürütülmedi"]),
]));
console.log(`${backlog.length} kayıt: ${epics.length} epic, ${requirements.length} story, ${questions.length} açık karar, ${sprint1.length} Sprint 1 doğrulama işi, ${sprint4.length} Sprint 4 işi, 2 analiz/test kaydı. AN-01 Sprint 1 kapsamındadır.`);
