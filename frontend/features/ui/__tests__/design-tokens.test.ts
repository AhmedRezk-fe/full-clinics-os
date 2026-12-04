// Design-language tokens — R1 (§4, CLADE-New-Slice-Division.md).
// Guards the rules from the studies (Spotify motion/hover/glass, Wittify
// visual, Charts) so a later slice cannot silently drop them: the tokens
// and utilities must exist in globals.css / tailwind.config.js, and the
// no-lift rule must hold in the primitives. CSS is asserted by reading
// the source files — no DOM renderer in this repo.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ICON_SIZES } from '../components/icons';

const root = join(__dirname, '..', '..', '..');
const css = readFileSync(join(root, 'app', 'globals.css'), 'utf8');
const tailwind = readFileSync(join(root, 'tailwind.config.js'), 'utf8');
const statCard = readFileSync(join(root, 'features', 'ui', 'components', 'StatCard.tsx'), 'utf8');

describe('motion tokens (§4 Spotify)', () => {
  it('defines hover durations 150–250ms ease-out + slow marketing motion', () => {
    for (const token of ['--motion-fast: 150ms ease-out', '--motion-hover: 200ms ease-out', '--motion-slow: 250ms ease-out', '--motion-marketing: 700ms ease-out']) {
      expect(css, token).toContain(token);
    }
    expect(css).toContain('--motion-scale-btn: 1.02');
  });
  it('tailwind maps the motion durations', () => {
    expect(tailwind).toContain("hover: '200ms'");
    expect(tailwind).toContain("marketing: '700ms'");
  });
});

describe('hover rules (§4 Spotify — no lift, no image scale)', () => {
  it('buttons brighten + scale only, never lift', () => {
    expect(css).not.toContain('translateY(-1px)');
    expect(css).toMatch(/\.btn:hover\s*\{[^}]*transform: scale\(var\(--motion-scale-btn\)\)/);
    expect(css).toMatch(/\.btn:hover\s*\{[^}]*filter: brightness\(1\.06\)/);
  });
  it('stat cards lighten on hover without lifting', () => {
    expect(statCard).toContain('hover-card');
    expect(statCard).not.toContain('translate-y');
  });
  it('card hover utility lightens one step; action-fab appears on group hover', () => {
    expect(css).toContain('.hover-card:hover');
    expect(css).toContain('.action-fab');
    expect(css).toContain('.group:hover .action-fab');
    expect(css).toContain('width: 48px');
  });
  it('links grey → foreground/green; icon buttons rest grey → hover foreground', () => {
    expect(css).toContain('.hover-link');
    expect(css).toContain('.hover-link-green:hover');
    expect(css).toContain('.icon-btn');
  });
});

describe('glass treatment (§4 — deliberate CLADE glass, overlays only)', () => {
  it('defines glass tokens in light + dark', () => {
    expect(css).toContain('--glass-bg: rgba(255, 255, 255, 0.72)');
    expect(css).toContain('--glass-bg: rgba(15, 23, 42, 0.6)');
    expect(css).toContain('--glass-blur: 16px');
  });
  it('provides the .glass utility (translucent + blur + light border + shadow)', () => {
    expect(css).toMatch(/\.glass\s*\{[^}]*backdrop-filter: blur\(var\(--glass-blur\)\)/);
    expect(css).toMatch(/\.glass\s*\{[^}]*border: 1px solid var\(--glass-border\)/);
  });
  it('tailwind maps glass shadow + blur', () => {
    expect(tailwind).toContain("glass: 'var(--glass-shadow)'");
    expect(tailwind).toContain("glass: 'var(--glass-blur)'");
  });
});

describe('icon sizes (§4 Spotify)', () => {
  it('control icons 16–24px, feature icons 48px', () => {
    expect(ICON_SIZES.controlSm).toBe(16);
    expect(ICON_SIZES.control).toBe(20);
    expect(ICON_SIZES.controlLg).toBe(24);
    expect(ICON_SIZES.feature).toBe(48);
  });
});

describe('radii / gaps / bento (§4)', () => {
  it('defines 8–16px small radii + 8px grid gap', () => {
    expect(css).toContain('--radius-sm: 8px');
    expect(css).toContain('--radius-md: 12px');
    expect(css).toContain('--radius-lg: 16px');
    expect(css).toContain('--gap-grid: 8px');
    expect(css).toContain('.bento-grid');
  });
});

describe('chart tokens (§5 Charts)', () => {
  it('defines area/line series colours + good/bad delta colours', () => {
    expect(css).toContain('--chart-line:');
    expect(css).toContain('--chart-line-2:');
    expect(css).toContain('--chart-area:');
    expect(css).toContain('--chart-good:');
    expect(css).toContain('--chart-bad:');
  });
  it('provides KPI + delta + previous-value utilities', () => {
    for (const util of ['.kpi-label', '.kpi-value', '.delta-good', '.delta-bad', '.chart-prev']) {
      expect(css, util).toContain(util);
    }
  });
});
