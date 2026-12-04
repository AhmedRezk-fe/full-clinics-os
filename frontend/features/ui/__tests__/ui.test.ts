// Shared UI primitives — R1 redesign.
// Node-env tests (no DOM renderer in this repo): class helpers + icon set
// + chat reply picker. Component rendering is verified by `next build` +
// screenshots (see the R1 plan), not by jsdom.
import { describe, expect, it } from 'vitest';
import { ALL_LOCALES } from '@/lib/i18n';
import { buttonClasses, pillClasses, cardClasses, statTint, STAT_TINTS, chatBotReply } from '../components/classes';
import { ICON_NAMES } from '../components/icons';
import { LOCALE_LABELS } from '../components/LanguageSelector';
import { uiAr, uiEn } from '../i18n/ui.i18n';

describe('buttonClasses', () => {
  it('primary is the gradient pill button', () => {
    expect(buttonClasses('primary')).toBe('btn btn-primary');
    expect(buttonClasses('primary', 'lg')).toBe('btn btn-primary btn-lg');
  });
  it('secondary has no variant class, ghost/danger map correctly', () => {
    expect(buttonClasses('secondary')).toBe('btn');
    expect(buttonClasses('ghost', 'sm')).toBe('btn btn-ghost btn-sm');
    expect(buttonClasses('danger')).toBe('btn btn-danger');
  });
});

describe('pillClasses', () => {
  it('every tone maps to a badge class', () => {
    expect(pillClasses('success')).toBe('badge badge-success');
    expect(pillClasses('warning')).toBe('badge badge-warning');
    expect(pillClasses('danger')).toBe('badge badge-danger');
    expect(pillClasses('info')).toBe('badge badge-info');
    expect(pillClasses('violet')).toBe('badge badge-violet');
    expect(pillClasses('muted')).toBe('badge badge-muted');
  });
});

describe('cardClasses', () => {
  it('plain card and every tint', () => {
    expect(cardClasses()).toBe('card');
    expect(cardClasses('lav')).toBe('card card-tint-lav');
    expect(cardClasses('pink')).toBe('card card-tint-pink');
    expect(cardClasses('green')).toBe('card card-tint-green');
    expect(cardClasses('amber')).toBe('card card-tint-amber');
    expect(cardClasses('blue')).toBe('card card-tint-blue');
    expect(cardClasses('wash')).toBe('card card-tint-wash');
  });
});

describe('statTint', () => {
  it('rotates lav → pink → green → amber → blue and wraps', () => {
    expect(STAT_TINTS).toEqual(['lav', 'pink', 'green', 'amber', 'blue']);
    expect(statTint(0)).toBe('lav');
    expect(statTint(4)).toBe('blue');
    expect(statTint(5)).toBe('lav');
    expect(statTint(-1)).toBe('blue');
  });
});

describe('icons', () => {
  it('the set covers every nav/action icon the shell needs', () => {
    for (const name of ['home', 'inbox', 'calendar', 'users', 'stethoscope', 'settings', 'search', 'bell', 'sun', 'moon', 'globe', 'check', 'x', 'chevron-down', 'phone', 'message', 'star', 'map-pin', 'clock', 'sparkles', 'plus', 'arrow', 'wallet', 'megaphone', 'shield', 'file-text', 'logout', 'menu', 'paperclip', 'mic', 'send']) {
      expect(ICON_NAMES, name).toContain(name);
    }
    expect(ICON_NAMES.length).toBeGreaterThan(25);
  });
});

describe('LOCALE_LABELS', () => {
  it('covers all 6 locales with non-empty labels', () => {
    expect(Object.keys(LOCALE_LABELS).sort()).toEqual([...ALL_LOCALES].sort());
    for (const l of ALL_LOCALES) {
      expect(LOCALE_LABELS[l].trim().length, l).toBeGreaterThan(0);
    }
  });
});

describe('chatBotReply', () => {
  it('booked only when the backend actually created an appointment', () => {
    expect(chatBotReply({ intent: 'book', executed: true, appointment: { id: 'a1' } })).toBe('booked');
    expect(chatBotReply({ intent: 'book', executed: true })).toBe('reply');
    expect(chatBotReply({ intent: 'info', executed: false, reason: 'no_slot' })).toBe('reply');
  });
  it('the reply keys exist in both locales', () => {
    expect(uiAr['ui.chat_booked']).toBeTruthy();
    expect(uiEn['ui.chat_booked']).toBeTruthy();
    expect(uiAr['ui.chat_reply']).toBeTruthy();
    expect(uiEn['ui.chat_reply']).toBeTruthy();
    expect(uiAr['ui.chat_offline']).toBeTruthy();
    expect(uiEn['ui.chat_offline']).toBeTruthy();
  });
});
