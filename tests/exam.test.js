const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
function sandbox(extra = {}) {
  const storage = {};
  const sb = {
    window: {}, console, URLSearchParams, setInterval() { return 0 }, clearInterval() {},
    location: { search: '' }, confirm: () => true,
    localStorage: { getItem: k => storage[k] ?? null, setItem: (k, v) => { storage[k] = String(v) }, removeItem: k => { delete storage[k] } },
    ...extra
  };
  sb.window = sb; vm.createContext(sb);
  return sb;
}
function load(sb, files) { for (const f of files) vm.runInContext(read(f), sb, { filename: f }); return sb }
const base = ['data/exambank.js', 'data/exams/exam-r401-v1.js', 'js/export.js', 'js/exam.js'];
const sb = load(sandbox(), base);
const E = sb.window.Exam;
const exam = E.get('R4.01-tests-v1');
const plain = x => JSON.parse(JSON.stringify(x));

test('exam bank covers the three sections with enough parametrised templates', () => {
  const bank = sb.window.EXAM_BANK;
  assert.ok(bank.length >= 20);
  assert.equal(new Set(bank.map(t => t.id)).size, bank.length);
  for (const sec of exam.sections) assert.ok(bank.filter(t => t.section === sec.id).length >= sec.count, sec.id);
  const questions = E.build(exam, 'R401-G2-A');
  assert.equal(questions.length, exam.sections.reduce((n, s) => n + s.count, 0));
  for (const seed of ['A', 'B', 'C', 'R401-G2-A'])
    for (const q of E.build(exam, seed)) {
      assert.ok(q.choices.some(c => c.ok), q.id);
      assert.equal(new Set(q.choices.map(c => c.id)).size, q.choices.length);
    }
});

test('same seed gives the same exam, a different seed gives another one', () => {
  const a = plain(E.build(exam, 'R401-G2-A')), b = plain(E.build(exam, 'R401-G2-A')), c = plain(E.build(exam, 'R401-G2-B'));
  assert.deepEqual(a, b);
  assert.notDeepEqual(a, c);
  const e2 = { ...exam, perStudentSeed: true };
  assert.notEqual(E.effectiveSeed(e2, 'S', { lastName: 'Dupont', firstName: 'Jean' }), E.effectiveSeed(e2, 'S', { lastName: 'Martin', firstName: 'Léa' }));
  assert.equal(E.effectiveSeed(exam, 'S', { lastName: 'Dupont', firstName: 'Jean' }), 'S|dupont|jean');
  assert.equal(E.effectiveSeed({ ...exam, perStudentSeed: false }, 'S', { lastName: 'Dupont', firstName: 'Jean' }), 'S');
});

test('equivalence classes accept any representative per class and penalise redundancy', () => {
  const q = E.build({ ...exam, sections: [{ id: 'specification', count: 20 }] }, 'X').find(x => x.id === 'spec-equivalence');
  const by = g => q.choices.filter(c => c.group === g);
  const pick = (i, j, k) => [by('bas')[i], by('valide')[j], by('haut')[k]].map(c => c.id);
  assert.equal(E.scoreQuestion(q, pick(0, 0, 0)), q.points);
  assert.equal(E.scoreQuestion(q, pick(1, 2, 1)), q.points);
  const redundant = [...pick(0, 0, 0), by('valide')[1].id];
  assert.ok(E.scoreQuestion(q, redundant) < q.points);
  assert.equal(E.scoreQuestion(q, []), 0);
});

test('multi-choice scoring is partial, penalises wrong picks, never goes below zero and is configurable', () => {
  const q = E.build({ ...exam, sections: [{ id: 'specification', count: 20 }] }, 'X').find(x => x.id === 'spec-boundary');
  const ok = q.choices.filter(c => c.ok).map(c => c.id), bad = q.choices.filter(c => !c.ok).map(c => c.id);
  assert.equal(E.scoreQuestion(q, ok), q.points);
  assert.equal(E.scoreQuestion(q, ok.slice(0, 2)), Math.round(q.points * 2 / 3 * 100) / 100);
  assert.equal(E.scoreQuestion(q, [...ok, bad[0]]), Math.round(q.points * (3 - 0.25) / 3 * 100) / 100);
  assert.equal(E.scoreQuestion(q, [...ok, bad[0]], { wrongPenalty: 1 }), Math.round(q.points * 2 / 3 * 100) / 100);
  assert.equal(E.scoreQuestion(q, bad), 0);
});

test('S1_M3 and S1_M4 accept every pedagogically valid combination', () => {
  const g = load(sandbox(), ['data/session1.js', 'js/scoring.js']).window;
  const m3 = g.SESSIONS[0].missions.find(m => m.id === 's1_m3'), m4 = g.SESSIONS[0].missions.find(m => m.id === 's1_m4');
  for (const v of ['q1', 'q5', 'q7', 'q10']) assert.equal(g.Scoring.evaluate(m3, ['q0', v, 'q11']).correct, true, v);
  assert.equal(g.Scoring.evaluate(m3, ['q0', 'q1', 'q5']).correct, false);
  assert.equal(g.Scoring.evaluate(m4, ['otherok', 'noat', 'empty']).correct, true);
  assert.equal(g.Scoring.evaluate(m4, ['mailok', 'spaces', 'empty']).correct, true);
  assert.equal(g.Scoring.evaluate(m4, ['mailok', 'otherok', 'noat']).correct, false);
  const m2 = g.SESSIONS[0].missions.find(m => m.id === 's1_m2');
  assert.equal(g.Scoring.evaluate(m2, ['p4999', 'p50', 'p5001']).correct, true);
  assert.equal(g.Scoring.evaluate(m2, ['p4999']).correct, false);
  assert.equal(g.Scoring.evaluate(m2, ['p50']).correct, false);
  assert.equal(g.Scoring.evaluate(m2, ['p0', 'p50', 'p100']).correct, false);
});

test('timer survives a reload and the exam is submitted automatically at zero', () => {
  const sb2 = load(sandbox(), base), X = sb2.window.Exam, ex = X.get('R4.01-tests-v1');
  const t0 = 1_000_000;
  const s = X.start(ex, { lastName: 'Dupont', firstName: 'Jean', group: 'G2' }, 'R401-G2-A', t0);
  X.store.save(s);
  const restored = JSON.parse(JSON.stringify(X.store.load()));
  assert.equal(restored.startedAt, t0);
  assert.equal(X.remainingMs(ex, restored, t0 + 10 * 60000), 35 * 60000);
  assert.equal(X.tick(ex, restored, t0 + 44 * 60000), false);
  assert.equal(restored.finished, false);
  assert.equal(X.answer(ex, restored, 'x', ['c1'], t0 + 46 * 60000), false);
  assert.equal(restored.finished, true);
  assert.equal(restored.autoSubmitted, true);
  assert.equal(restored.submittedAt, t0 + 45 * 60000);
  assert.equal(X.answer(ex, restored, 'x', ['c1'], t0 + 47 * 60000), false);
});

test('locked answers are final and results serialise with score, answers, code and integrity hash', () => {
  const s = E.start(exam, { lastName: 'Dupont', firstName: 'Jean', group: 'G2' }, 'R401-G2-A', 0);
  const qs = E.build(exam, s.seed), q = qs[0];
  const good = q.choices.filter(c => c.ok).map(c => c.id);
  assert.ok(E.answer(exam, s, q.id, good, 1000));
  E.lock(s, q.id);
  assert.equal(E.answer(exam, s, q.id, [], 2000), false);
  assert.deepEqual(plain(s.answers[q.id]), plain(good));
  E.finish(exam, s, 90_000);
  const r = JSON.parse(JSON.stringify(E.result(exam, s)));
  assert.equal(r.examId, 'R4.01-tests-v1');
  assert.equal(r.seed, 'R401-G2-A');
  assert.equal(r.student.lastName, 'Dupont');
  assert.equal(r.durationSeconds, 90);
  assert.equal(r.answers.length, qs.length);
  assert.equal(r.answered, 1);
  assert.equal(r.score, q.points);
  assert.equal(r.maxScore, E.maxScore(qs));
  assert.equal(r.code, `BF-R401-G2-A-${q.points}-${r.maxScore}`);
  assert.match(r.integrity, /^[0-9a-f]{64}$/);
});

test('exam UI gives no feedback and hides the score by default', () => {
  const app = { innerHTML: '', classList: { toggle() {} } }, header = { textContent: '' };
  const doc = { getElementById: id => id === 'app' ? app : { textContent: '', classList: { toggle() {} } }, addEventListener() {}, querySelectorAll: () => [] };
  const sb3 = load(sandbox({ document: doc, location: { search: '?exam=1' } }), [...base, 'js/examui.js']);
  const X = sb3.window.Exam, ex = X.get('R4.01-tests-v1');
  sb3.window.ExamUI.run();
  assert.match(app.innerHTML, /MODE EXAMEN/);
  assert.match(app.innerHTML, /exam-last/);
  const s = X.start(ex, { lastName: 'D', firstName: 'J', group: 'G1' }, 'S-1');
  X.store.save(s);
  sb3.window.ExamUI.render();
  sb3.window.ExamUI.run = () => {};
  const sb4 = load(sandbox({ document: doc, location: { search: '?exam=1' }, localStorage: sb3.localStorage }), [...base, 'js/examui.js']);
  sb4.window.ExamUI.run();
  assert.match(app.innerHTML, /QUESTION 1 \//);
  assert.match(app.innerHTML, /exam-timer/);
  assert.doesNotMatch(app.innerHTML, /Bonne réponse|Réessayer|À retenir|teacher-answer/);
  assert.match(app.innerHTML, /data-exam="finish"/);
  const loaded = X.store.load();
  X.finish(ex, loaded);
  X.store.save(loaded);
  sb4.window.ExamUI.run();
  assert.match(app.innerHTML, /EXAMEN TERMINÉ/);
  assert.doesNotMatch(app.innerHTML, /Note/);
});
