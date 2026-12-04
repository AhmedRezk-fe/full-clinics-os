import { scoreCriterion, scoreEvaluation, suggestQaScores, DEFAULT_CRITERIA } from './qa.service';

// Pure QA scoring — Wittify rules: YES/NO full/zero, SCALE 1-5 →
// 0/25/50/75/100%, N/A leaves the sum, critical fail → whole 0.
describe('QA scoring (pure)', () => {
  it('scores YES_NO and SCALE_1_5 per Wittify rules', () => {
    expect(scoreCriterion('YES_NO', 1)).toBe(100);
    expect(scoreCriterion('YES_NO', 0)).toBe(0);
    expect(scoreCriterion('SCALE_1_5', 1)).toBe(0);
    expect(scoreCriterion('SCALE_1_5', 2)).toBe(25);
    expect(scoreCriterion('SCALE_1_5', 3)).toBe(50);
    expect(scoreCriterion('SCALE_1_5', 4)).toBe(75);
    expect(scoreCriterion('SCALE_1_5', 5)).toBe(100);
    expect(() => scoreCriterion('SCALE_1_5', 6)).toThrow();
  });

  it('weights criteria and rounds to one decimal', () => {
    const criteria = [
      { id: 'a', key: 'greeting', kind: 'YES_NO' as const, weight: 1, isCritical: false },
      { id: 'b', key: 'understanding', kind: 'SCALE_1_5' as const, weight: 2, isCritical: false },
    ];
    // greeting yes (100*1) + understanding 4 (75*2) = 250 / 3 = 83.3
    const s = scoreEvaluation(criteria, [{ criterionId: 'a', value: 1 }, { criterionId: 'b', value: 4 }], 80);
    expect(s.scorePct).toBe(83.3);
    expect(s.passed).toBe(true);
    expect(s.autoFailed).toBe(false);
  });

  it('N/A answers leave the sum (only answered criteria count)', () => {
    const criteria = [
      { id: 'a', key: 'greeting', kind: 'YES_NO' as const, weight: 1, isCritical: false },
      { id: 'b', key: 'booking', kind: 'YES_NO' as const, weight: 2, isCritical: false },
    ];
    const s = scoreEvaluation(criteria, [{ criterionId: 'a', value: 1 }, { criterionId: 'b', na: true }], 80);
    expect(s.scorePct).toBe(100);
    expect(s.passed).toBe(true);
  });

  it('a failed critical question auto-fails the whole evaluation to 0', () => {
    const criteria = [
      { id: 'a', key: 'greeting', kind: 'YES_NO' as const, weight: 1, isCritical: false },
      { id: 'b', key: 'correct_info', kind: 'YES_NO' as const, weight: 2, isCritical: true },
    ];
    const s = scoreEvaluation(criteria, [{ criterionId: 'a', value: 1 }, { criterionId: 'b', value: 0 }], 80);
    expect(s.scorePct).toBe(0);
    expect(s.autoFailed).toBe(true);
    expect(s.passed).toBe(false);
  });

  it('below the pass mark does not pass (no critical failure)', () => {
    const criteria = [{ id: 'a', key: 'greeting', kind: 'YES_NO' as const, weight: 1, isCritical: false }];
    const s = scoreEvaluation(criteria, [{ criterionId: 'a', value: 0 }], 80);
    expect(s.scorePct).toBe(0);
    expect(s.passed).toBe(false);
    expect(s.autoFailed).toBe(false);
  });

  it('no answered criteria → 0, not passed', () => {
    const criteria = [{ id: 'a', key: 'greeting', kind: 'YES_NO' as const, weight: 1, isCritical: false }];
    const s = scoreEvaluation(criteria, [{ criterionId: 'a', na: true }], 80);
    expect(s.scorePct).toBe(0);
    expect(s.passed).toBe(false);
  });

  it('default form has 6 criteria with exactly one critical', () => {
    expect(DEFAULT_CRITERIA).toHaveLength(6);
    expect(DEFAULT_CRITERIA.filter((c) => c.isCritical)).toHaveLength(1);
    expect(DEFAULT_CRITERIA.find((c) => c.isCritical)?.key).toBe('correct_info');
  });
});

describe('AI-Judge suggestion (rule-based, suggestion only)', () => {
  it('suggests greeting yes + booking yes + closing yes on a good conversation', () => {
    const out = suggestQaScores([
      { sender: 'PATIENT', body: 'عايز أحجز أسنان بكرة' },
      { sender: 'AI', body: 'أهلاً بيك، تحت أمرك — اختار الوقت المناسب' },
      { sender: 'PATIENT', body: 'الساعة 10' },
      { sender: 'AI', body: 'تم الحجز الساعة 10، شكراً ليك' },
    ]);
    const byKey = Object.fromEntries(out.suggested.map((s) => [s.key, s]));
    expect(byKey.greeting.value).toBe(1);
    expect(byKey.booking.value).toBe(1);
    expect(byKey.closing.value).toBe(1);
    expect(byKey.dialect.value).toBe(5);
    expect(out.flags).toEqual([]);
  });

  it('flags an unanswered patient message (last message is the patient)', () => {
    const out = suggestQaScores([
      { sender: 'AI', body: 'أهلاً بيك' },
      { sender: 'PATIENT', body: 'العيادة فاتحة بكرة؟' },
    ]);
    expect(out.flags.some((f) => f.flag === 'Unanswered patient message')).toBe(true);
  });

  it('flags a booking request with no booking confirmation', () => {
    const out = suggestQaScores([
      { sender: 'PATIENT', body: 'عايز أحجز' },
      { sender: 'AI', body: 'أهلاً، إيه الخدمة؟' },
      { sender: 'PATIENT', body: 'كشف أسنان' },
    ]);
    expect(out.flags.some((f) => f.flag === 'Booking request not completed')).toBe(true);
    const byKey = Object.fromEntries(out.suggested.map((s) => [s.key, s]));
    expect(byKey.booking.na).toBe(false);
    expect(byKey.booking.value).toBe(0);
  });

  it('booking criterion is N/A when nobody asked to book', () => {
    const out = suggestQaScores([
      { sender: 'PATIENT', body: 'فين عنوان العيادة؟' },
      { sender: 'AI', body: 'أهلاً، العنوان شارع الملك فهد، شكراً' },
    ]);
    const byKey = Object.fromEntries(out.suggested.map((s) => [s.key, s]));
    expect(byKey.booking.na).toBe(true);
  });

  it('dialect: patient Arabic + agent English → low dialect score', () => {
    const out = suggestQaScores([
      { sender: 'PATIENT', body: 'عايز أحجز' },
      { sender: 'AI', body: 'Hello, how can I help?' },
    ]);
    const byKey = Object.fromEntries(out.suggested.map((s) => [s.key, s]));
    expect(byKey.dialect.value).toBe(2);
  });
});
