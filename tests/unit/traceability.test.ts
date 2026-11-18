import { expect, test } from "bun:test";
import { epics, requirements, questions, sprint4 } from "../../planning/catalog";
test("gereksinimler benzersizdir ve her biri epic, kabul kriteri ve teste bağlıdır",()=>{
  expect(new Set(requirements.map(r=>r.id)).size).toBe(requirements.length);
  for(const r of requirements) {
    expect(epics.some(e=>e.id===r.epic)).toBe(true);
    expect(r.acceptance.length).toBeGreaterThan(0);
    expect(r.tests.some(t=>/^TC-\d+$/.test(t))).toBe(true);
  }
});
test("belirsiz kurallar karar kayıtlarında, altyapı işleri Sprint 4 kapsamındadır",()=>{
  expect(questions.length).toBe(8);
  expect(sprint4.some(t=>t.id==='S4-03' && t.title.includes('bağlantı'))).toBe(true);
  expect(sprint4.some(t=>t.id==='S4-06' && t.title.includes('GitHub'))).toBe(true);
});
test("gereksinimlerdeki test kimliklerinin taslak veya çalışan karşılığı vardır",async()=>{
  const systemPlan=await Bun.file(new URL("../../docs/testing.md",import.meta.url)).text();
  const dbTests=await Bun.file(new URL("../database/integrity.test.ts",import.meta.url)).text();
  for(const requirement of requirements) for(const id of requirement.tests) {
    expect((id.startsWith('TC-')?systemPlan:dbTests).includes(id)).toBe(true);
  }
});
