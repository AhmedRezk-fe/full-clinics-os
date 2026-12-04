// Architecture check — part of the DUAL TEST (Section 5 of the
// Full-Test Protocol). Pure filesystem checks, no DB, runs with the SAME
// `npm test` command locally and in CI. It enforces the feature-based
// architecture doc (docs/CLADE-Feature-Based-Architecture.md):
//   - no fetch/useQuery/useMutation inside components/ (UI only)
//   - no imports from one feature folder into another except via index.ts
//   - app/ pages import features only via their index.ts
//   - every feature folder has its own tests
//   - backend services never touch Prisma directly (repository layer owns it)
//   - no hardcoded hex colors in new pages/components (tokens / the single
//     DEFAULT_BRAND_COLOR constant only; globals.css holds the tokens)
//   - secrets: no .env file in the repo; frontend knows only
//     NEXT_PUBLIC_API_URL
import * as fs from 'fs';
import * as path from 'path';

const ROOT = path.resolve(__dirname, '..', '..');

function walk(dir: string, out: string[] = []): string[] {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === '.next' || entry.name === '.git') continue;
      walk(full, out);
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

function read(file: string): string {
  return fs.readFileSync(file, 'utf8');
}

function featureOf(file: string): string | null {
  const m = file.replace(/\\/g, '/').match(/frontend\/features\/([^/]+)\//);
  return m ? m[1] : null;
}

describe('Architecture check (feature-based, docs/CLADE-Feature-Based-Architecture.md)', () => {
  const frontendFeatures = fs
    .readdirSync(path.join(ROOT, 'frontend', 'features'), { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name);
  const backendFeatures = fs
    .readdirSync(path.join(ROOT, 'backend', 'src', 'features'), { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name);

  it('no fetch/useQuery/useMutation inside components/ (UI only, no data fetching)', () => {
    const violations: string[] = [];
    for (const f of frontendFeatures) {
      const compDir = path.join(ROOT, 'frontend', 'features', f, 'components');
      for (const file of walk(compDir)) {
        const src = read(file);
        if (/\bfetch\s*\(/.test(src)) violations.push(`${file}: fetch(`);
        if (/\buseQuery\s*\(/.test(src)) violations.push(`${file}: useQuery(`);
        if (/\buseMutation\s*\(/.test(src)) violations.push(`${file}: useMutation(`);
      }
    }
    expect(violations).toEqual([]);
  });

  it('no cross-feature imports except via the other feature index.ts', () => {
    const violations: string[] = [];
    for (const file of walk(path.join(ROOT, 'frontend', 'features'))) {
      const own = featureOf(file);
      if (!own) continue;
      const src = read(file);
      // Deep @/features/<other>/... imports.
      for (const m of src.matchAll(/from\s+['"]@\/features\/([^/'"]+)\/[^'"]*['"]/g)) {
        if (m[1] !== own) violations.push(`${file}: deep import of @/features/${m[1]}`);
      }
      // Relative imports that escape the feature folder (../.. from depth 2+).
      const dir = path.dirname(file);
      for (const m of src.matchAll(/from\s+['"](\.\.?\/[^'"]*)['"]/g)) {
        const resolved = path.resolve(dir, m[1]);
        const featureRoot = path.join(ROOT, 'frontend', 'features', own);
        const sharedOk = resolved.startsWith(path.join(ROOT, 'frontend', 'lib'));
        if (!resolved.startsWith(featureRoot) && !sharedOk) {
          violations.push(`${file}: relative import escapes feature (${m[1]})`);
        }
      }
    }
    expect(violations).toEqual([]);
  });

  it('app/ pages import features only via their index.ts (no deep imports)', () => {
    const violations: string[] = [];
    for (const file of walk(path.join(ROOT, 'frontend', 'app'))) {
      const src = read(file);
      for (const m of src.matchAll(/from\s+['"]@\/features\/([^/'"]+)\/[^'"]*['"]/g)) {
        violations.push(`${file}: deep import of @/features/${m[1]}`);
      }
    }
    expect(violations).toEqual([]);
  });

  it('every frontend feature folder has its own __tests__/', () => {
    const missing = frontendFeatures.filter(
      (f) => !fs.existsSync(path.join(ROOT, 'frontend', 'features', f, '__tests__')),
    );
    expect(missing).toEqual([]);
  });

  it('every backend feature folder has module/controller/service/repository/dto/spec', () => {
    const problems: string[] = [];
    for (const f of backendFeatures) {
      const dir = path.join(ROOT, 'backend', 'src', 'features', f);
      const files = fs.readdirSync(dir);
      const need = [`${f}.module.ts`, `${f}.controller.ts`, `${f}.service.ts`, `${f}.repository.ts`];
      for (const n of need) if (!files.includes(n)) problems.push(`${f}: missing ${n}`);
      if (!fs.existsSync(path.join(dir, 'dto'))) problems.push(`${f}: missing dto/`);
      if (!files.some((x) => x.endsWith('.spec.ts'))) problems.push(`${f}: missing *.spec.ts`);
    }
    // Slice 3 introduced features must exist (website + finance).
    expect(backendFeatures).toContain('website');
    expect(backendFeatures).toContain('finance');
    // Slice 4a introduced the EMR feature.
    expect(backendFeatures).toContain('emr');
    // Slice 5 introduced QA + insurance (nphies) + Google.
    expect(backendFeatures).toContain('qa');
    expect(backendFeatures).toContain('insurance');
    expect(backendFeatures).toContain('google');
    expect(problems).toEqual([]);
  });

  it('backend services never touch Prisma directly (repository layer owns it)', () => {
    // Scoped to backend/src/features/ — the feature-based layout. The older
    // top-level modules (auth/ai/billing/booking/campaigns/inbox/reminders)
    // predate the architecture rule and still inject PrismaService directly;
    // restructuring them into features/ is a follow-up slice, not Slice 3.
    // (prisma.service.ts itself defines PrismaService — not a consumer.)
    const violations: string[] = [];
    for (const file of walk(path.join(ROOT, 'backend', 'src', 'features'))) {
      if (!file.endsWith('.service.ts')) continue;
      const src = read(file);
      if (/PrismaService/.test(src) || /this\.prisma\./.test(src)) violations.push(file);
    }
    expect(violations).toEqual([]);
  });

  it('no hardcoded hex colors in new pages/components (tokens + one constant only)', () => {
    const hex = /#(?:[0-9a-fA-F]{3}){1,2}\b/;
    const violations: string[] = [];
    const dirs = [
      ...frontendFeatures.map((f) => path.join(ROOT, 'frontend', 'features', f, 'components')),
      path.join(ROOT, 'frontend', 'app', 'clinic'),
      path.join(ROOT, 'frontend', 'app', 'dashboard', 'finance'),
      path.join(ROOT, 'frontend', 'app', 'dashboard', 'emr'),
      path.join(ROOT, 'frontend', 'app', 'dashboard', 'qa'),
      path.join(ROOT, 'frontend', 'app', 'dashboard', 'insurance'),
      path.join(ROOT, 'frontend', 'app', 'dashboard', 'google'),
      path.join(ROOT, 'frontend', 'app', 'dashboard', 'settings'),
      path.join(ROOT, 'frontend', 'app', 'api', 'manifest'),
    ];
    for (const dir of dirs) {
      for (const file of walk(dir)) {
        if (hex.test(read(file))) violations.push(file);
      }
    }
    // The single allowed literal lives in the website feature types constant.
    expect(violations).toEqual([]);
  });

  it('secrets: no .env file anywhere in the repo (only .env.example)', () => {
    const found: string[] = [];
    const scan = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (entry.name === 'node_modules' || entry.name === '.next' || entry.name === '.git') continue;
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) scan(full);
        else if (entry.name === '.env' || entry.name.startsWith('.env.')) {
          if (entry.name !== '.env.example') found.push(full);
        }
      }
    };
    scan(ROOT);
    expect(found).toEqual([]);
  });

  it('frontend knows only ONE public URL (NEXT_PUBLIC_API_URL)', () => {
    const violations: string[] = [];
    for (const file of walk(path.join(ROOT, 'frontend'))) {
      const src = read(file);
      for (const m of src.matchAll(/NEXT_PUBLIC_[A-Z_]+/g)) {
        if (m[0] !== 'NEXT_PUBLIC_API_URL') violations.push(`${file}: ${m[0]}`);
      }
    }
    expect(violations).toEqual([]);
  });
});
