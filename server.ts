import express, { type Request, type Response, type NextFunction } from 'express';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import { createInitialState } from './src/lib/seedData.ts';
import type {
  AlertItem,
  Batch,
  Cohort,
  Department,
  Institution,
  Intervention,
  PlatformConfig,
  PlatformState,
  RawAssessmentRecord,
  UserProfile,
  UserRole,
} from './src/lib/types.ts';
import { computeReadinessScore } from './src/lib/scoring.ts';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env['PORT'] || 3000);
const isProduction = process.env['NODE_ENV'] === 'production';

// Ephemeral in-memory fallback avoids hardcoded secrets while allowing local signing.
const JWT_SECRET = process.env['JWT_SECRET'] || crypto.randomBytes(32).toString('hex');

interface StoredUser extends UserProfile {
  salt: string;
  passwordHash: string;
}

interface ResetTokenRecord {
  email: string;
  expiresAt: number;
}

interface JwtPayload {
  sub: string;
  email: string;
  role: UserRole;
  name: string;
  title: string;
  institutionId: string;
  iat: number;
  exp: number;
}

function hashPassword(password: string, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, passwordHash: hash };
}

function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function base64UrlDecode(input: string): string {
  const pad = 4 - (input.length % 4 || 4);
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat(pad === 4 ? 0 : pad);
  return Buffer.from(normalized, 'base64').toString('utf8');
}

function signJwt(payload: Omit<JwtPayload, 'iat' | 'exp'>, ttlSeconds = 8 * 3600): string {
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const now = Math.floor(Date.now() / 1000);
  const body = base64UrlEncode(JSON.stringify({ ...payload, iat: now, exp: now + ttlSeconds }));
  const sig = base64UrlEncode(
    crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${body}`).digest()
  );
  return `${header}.${body}.${sig}`;
}

function verifyJwt(token: string): JwtPayload | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const expectedSig = base64UrlEncode(
    crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${body}`).digest()
  );
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(base64UrlDecode(body)) as JwtPayload;
    if (typeof parsed.exp !== 'number' || parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function sanitizeText(input: unknown, maxLen = 200): string {
  if (typeof input !== 'string') return '';
  return input.trim().slice(0, maxLen);
}

// In-memory store initialized with realistic institutional data
let state: PlatformState = createInitialState();

const usersByEmail = new Map<string, StoredUser>();
const resetTokens = new Map<string, ResetTokenRecord>();

function seedDefaultProfiles() {
  // Accounts are created without hardcoded login passphrases; demo access issues scoped workspace tokens
  // and users can also register/claim custom scrypt-hashed credentials from the login screen.
  const adminProfile: UserProfile = {
    id: 'usr-admin-1',
    name: 'Dr. Vikram Sethi',
    email: 'admin@vanguard.edu',
    role: 'TPO_ADMIN',
    title: 'Director, Training & Placement',
    institutionId: 'inst-1',
  };
  const instructorProfile: UserProfile = {
    id: 'usr-inst-1',
    name: 'Elena Rostova',
    email: 'elena.rostova@vanguard.edu',
    role: 'INSTRUCTOR',
    title: 'Lead Technical Instructor',
    institutionId: 'inst-1',
  };
  // Seed unreachable random hashes initially until claimed via register or reset-password
  const randA = hashPassword(crypto.randomBytes(24).toString('hex'));
  const randB = hashPassword(crypto.randomBytes(24).toString('hex'));
  usersByEmail.set(adminProfile.email, { ...adminProfile, ...randA });
  usersByEmail.set(instructorProfile.email, { ...instructorProfile, ...randB });
}

seedDefaultProfiles();

function toPublicUser(u: UserProfile): UserProfile {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    title: u.title,
    institutionId: u.institutionId,
  };
}

interface AuthReq extends Request {
  authUser?: JwtPayload;
}

function requireAuth(req: AuthReq, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const payload = verifyJwt(token);
  if (!payload) {
    res.status(401).json({ error: 'Invalid or expired session token' });
    return;
  }
  req.authUser = payload;
  next();
}

function requireRole(roles: UserRole[]) {
  return (req: AuthReq, res: Response, next: NextFunction) => {
    if (!req.authUser || !roles.includes(req.authUser.role)) {
      res.status(403).json({ error: 'Insufficient role permissions for this action' });
      return;
    }
    next();
  };
}

const app = express();
app.use(express.json({ limit: '4mb' }));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

// Auth endpoints
app.post('/api/auth/demo-session', (req, res) => {
  const role: UserRole = req.body?.role === 'INSTRUCTOR' ? 'INSTRUCTOR' : 'TPO_ADMIN';
  const email = role === 'INSTRUCTOR' ? 'elena.rostova@vanguard.edu' : 'admin@vanguard.edu';
  const existing = usersByEmail.get(email);
  if (!existing) {
    res.status(404).json({ error: 'Workspace profile unavailable' });
    return;
  }
  const user = toPublicUser(existing);
  const token = signJwt({
    sub: user.id,
    email: user.email,
    role: user.role,
    name: user.name,
    title: user.title,
    institutionId: user.institutionId,
  });
  res.json({ token, user });
});

app.post('/api/auth/register', (req, res) => {
  const name = sanitizeText(req.body?.name, 80);
  const email = sanitizeText(req.body?.email, 120).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const role: UserRole = req.body?.role === 'INSTRUCTOR' ? 'INSTRUCTOR' : 'TPO_ADMIN';

  if (!name || !email.includes('@') || password.length < 8) {
    res.status(400).json({ error: 'Provide a valid name, email, and password (8+ characters).' });
    return;
  }
  if (usersByEmail.has(email)) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  const { salt, passwordHash } = hashPassword(password);
  const newUser: StoredUser = {
    id: `usr-${crypto.randomUUID().slice(0, 8)}`,
    name,
    email,
    role,
    title: role === 'TPO_ADMIN' ? 'Training & Placement Officer' : 'Training Instructor',
    institutionId: state.institutions[0]?.id ?? 'inst-1',
    salt,
    passwordHash,
  };
  usersByEmail.set(email, newUser);
  const token = signJwt({
    sub: newUser.id,
    email: newUser.email,
    role: newUser.role,
    name: newUser.name,
    title: newUser.title,
    institutionId: newUser.institutionId,
  });
  res.status(201).json({ token, user: toPublicUser(newUser) });
});

app.post('/api/auth/login', (req, res) => {
  const email = sanitizeText(req.body?.email, 120).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }
  const user = usersByEmail.get(email);
  if (!user || !verifyPassword(password, user.salt, user.passwordHash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }
  const token = signJwt({
    sub: user.id,
    email: user.email,
    role: user.role,
    name: user.name,
    title: user.title,
    institutionId: user.institutionId,
  });
  res.json({ token, user: toPublicUser(user) });
});

app.post('/api/auth/forgot-password', (req, res) => {
  const email = sanitizeText(req.body?.email, 120).toLowerCase();
  if (!email || !email.includes('@')) {
    res.status(400).json({ error: 'Enter a valid email address.' });
    return;
  }
  const user = usersByEmail.get(email);
  let resetToken: string | undefined;
  if (user) {
    resetToken = crypto.randomBytes(12).toString('hex');
    resetTokens.set(resetToken, { email, expiresAt: Date.now() + 15 * 60 * 1000 });
  }
  res.json({
    ok: true,
    message: 'If the account exists, a password reset code has been generated.',
    // Returned only for interactive preview testing of the Reset Password workflow
    previewResetCode: resetToken,
  });
});

app.post('/api/auth/reset-password', (req, res) => {
  const token = sanitizeText(req.body?.token, 128);
  const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
  if (!token || newPassword.length < 8) {
    res.status(400).json({ error: 'Reset code and new password (8+ characters) are required.' });
    return;
  }
  const record = resetTokens.get(token);
  if (!record || record.expiresAt < Date.now()) {
    res.status(400).json({ error: 'Reset code is invalid or expired.' });
    return;
  }
  const user = usersByEmail.get(record.email);
  if (!user) {
    res.status(404).json({ error: 'Account not found.' });
    return;
  }
  const { salt, passwordHash } = hashPassword(newPassword);
  user.salt = salt;
  user.passwordHash = passwordHash;
  resetTokens.delete(token);
  res.json({ ok: true, message: 'Password updated. You can now sign in.' });
});

app.get('/api/auth/me', requireAuth, (req: AuthReq, res) => {
  const u = req.authUser!;
  res.json({
    user: {
      id: u.sub,
      name: u.name,
      email: u.email,
      role: u.role,
      title: u.title,
      institutionId: u.institutionId,
    },
  });
});

// Workspace state
app.get('/api/state', requireAuth, (_req, res) => {
  res.json(state);
});

app.post('/api/state/reset', requireAuth, requireRole(['TPO_ADMIN']), (_req, res) => {
  state = createInitialState();
  res.json(state);
});

// Configurable scoring & alert thresholds
app.put('/api/config', requireAuth, requireRole(['TPO_ADMIN']), (req, res) => {
  const body = req.body as Partial<PlatformConfig>;
  const t = body.thresholds;
  const w = body.weights;
  const a = body.alertRules;

  if (t) {
    const readyMin = Math.max(55, Math.min(98, Number(t.readyMin)));
    const almostReadyMin = Math.max(40, Math.min(readyMin - 5, Number(t.almostReadyMin)));
    const needsImprovementMin = Math.max(20, Math.min(almostReadyMin - 5, Number(t.needsImprovementMin)));
    state.config.thresholds = { readyMin, almostReadyMin, needsImprovementMin };
  }
  if (w) {
    state.config.weights = {
      dsa: Math.max(0, Math.min(100, Number(w.dsa))),
      java: Math.max(0, Math.min(100, Number(w.java))),
      sql: Math.max(0, Math.min(100, Number(w.sql))),
      aptitude: Math.max(0, Math.min(100, Number(w.aptitude))),
      communication: Math.max(0, Math.min(100, Number(w.communication))),
    };
  }
  if (a) {
    state.config.alertRules = {
      lowReadinessThreshold: Math.max(25, Math.min(80, Number(a.lowReadinessThreshold))),
      scoreDropThreshold: Math.max(2, Math.min(30, Number(a.scoreDropThreshold))),
      cohortSkillFloor: Math.max(30, Math.min(85, Number(a.cohortSkillFloor))),
    };
  }

  state.activities.unshift({
    id: `act-${Date.now()}`,
    type: 'alert',
    title: 'Scoring configuration updated',
    detail: `Thresholds set to Ready ≥${state.config.thresholds.readyMin}%, Almost Ready ≥${state.config.thresholds.almostReadyMin}%.`,
    timestamp: new Date().toISOString(),
    actor: sanitizeText((req as AuthReq).authUser?.name ?? 'Admin', 60),
  });

  res.json({ config: state.config, activities: state.activities.slice(0, 20) });
});

// Institution Management mutations
app.post('/api/institutions', requireAuth, requireRole(['TPO_ADMIN']), (req: AuthReq, res) => {
  const name = sanitizeText(req.body?.name, 120);
  const code = sanitizeText(req.body?.code, 20).toUpperCase();
  const city = sanitizeText(req.body?.city, 60);
  const stateName = sanitizeText(req.body?.state, 60);
  const deanName = sanitizeText(req.body?.deanName, 80);
  if (!name || !code) {
    res.status(400).json({ error: 'Institution name and code are required.' });
    return;
  }
  const inst: Institution = {
    id: `inst-${Date.now()}`,
    name,
    code,
    city: city || 'Bengaluru',
    state: stateName || 'Karnataka',
    deanName: deanName || 'Pending Assignment',
    academicYears: ['2025-26'],
  };
  state.institutions.push(inst);
  res.status(201).json(inst);
});

app.post('/api/departments', requireAuth, requireRole(['TPO_ADMIN']), (req: AuthReq, res) => {
  const institutionId = sanitizeText(req.body?.institutionId, 40);
  const code = sanitizeText(req.body?.code, 16);
  const name = sanitizeText(req.body?.name, 100);
  const hodName = sanitizeText(req.body?.hodName, 80);
  if (!institutionId || !code || !name) {
    res.status(400).json({ error: 'Institution, department code, and name are required.' });
    return;
  }
  const dept: Department = {
    id: `dept-${Date.now()}`,
    institutionId,
    code,
    name,
    hodName: hodName || 'Pending Assignment',
  };
  state.departments.push(dept);
  res.status(201).json(dept);
});

app.post('/api/batches', requireAuth, requireRole(['TPO_ADMIN']), (req: AuthReq, res) => {
  const institutionId = sanitizeText(req.body?.institutionId, 40);
  const departmentId = sanitizeText(req.body?.departmentId, 40);
  const name = sanitizeText(req.body?.name, 60);
  const academicYear = sanitizeText(req.body?.academicYear, 20) || '2025-26';
  const graduationYear = Number(req.body?.graduationYear) || 2026;
  if (!institutionId || !departmentId || !name) {
    res.status(400).json({ error: 'Institution, department, and batch name are required.' });
    return;
  }
  const batch: Batch = {
    id: `batch-${Date.now()}`,
    institutionId,
    departmentId,
    name,
    graduationYear,
    academicYear,
  };
  state.batches.push(batch);
  res.status(201).json(batch);
});

app.post('/api/cohorts', requireAuth, requireRole(['TPO_ADMIN']), (req: AuthReq, res) => {
  const institutionId = sanitizeText(req.body?.institutionId, 40);
  const departmentId = sanitizeText(req.body?.departmentId, 40);
  const batchId = sanitizeText(req.body?.batchId, 40);
  const name = sanitizeText(req.body?.name, 80);
  const section = sanitizeText(req.body?.section, 10).toUpperCase() || 'A';
  const coordinator = sanitizeText(req.body?.coordinator, 80) || 'TBD';
  const capacity = Math.max(10, Math.min(200, Number(req.body?.capacity) || 60));
  if (!institutionId || !departmentId || !batchId || !name) {
    res.status(400).json({ error: 'All cohort fields are required.' });
    return;
  }
  const cohort: Cohort = {
    id: `coh-${Date.now()}`,
    institutionId,
    departmentId,
    batchId,
    name,
    section,
    coordinator,
    capacity,
  };
  state.cohorts.push(cohort);
  res.status(201).json(cohort);
});

// CSV Assessment Import — keeps raw records strictly separate from derived analytics
app.post('/api/assessments/import', requireAuth, (req: AuthReq, res) => {
  const fileName = sanitizeText(req.body?.fileName, 120) || 'assessment_upload.csv';
  const assessmentName = sanitizeText(req.body?.assessmentName, 100) || 'Uploaded Assessment';
  const institutionId = sanitizeText(req.body?.institutionId, 40) || state.institutions[0].id;
  const academicYear = sanitizeText(req.body?.academicYear, 20) || '2025-26';
  const rows = Array.isArray(req.body?.rows) ? req.body.rows : [];
  if (rows.length === 0) {
    res.status(400).json({ error: 'No assessment rows supplied.' });
    return;
  }

  const importId = `imp-${Date.now().toString().slice(-6)}`;
  const validRaw: RawAssessmentRecord[] = [];
  let failedRows = 0;
  const today = new Date().toISOString().slice(0, 10);

  for (let i = 0; i < Math.min(rows.length, 500); i++) {
    const r = rows[i] as Record<string, unknown>;
    const studentId = sanitizeText(r.studentId, 40);
    const studentName = sanitizeText(r.studentName, 100);
    const email = sanitizeText(r.email, 120);
    const deptCode = sanitizeText(r.departmentCode, 16) || 'CSE';
    const batchName = sanitizeText(r.batchName, 40) || 'Batch 2026';
    const section = sanitizeText(r.section, 10) || 'A';
    const dsa = Number(r.dsa);
    const java = Number(r.java);
    const sql = Number(r.sql);
    const aptitude = Number(r.aptitude);
    const communication = Number(r.communication);
    const attendancePct = Number(r.attendancePct ?? 85);

    const scoresValid = [dsa, java, sql, aptitude, communication].every(
      (n) => Number.isFinite(n) && n >= 0 && n <= 100
    );
    if (!studentId || !studentName || !email.includes('@') || !scoresValid) {
      failedRows++;
      continue;
    }

    const rawRecord: RawAssessmentRecord = {
      id: `raw-${importId}-${i}`,
      importId,
      studentId,
      studentName,
      email,
      departmentCode: deptCode,
      batchName,
      section,
      assessmentName,
      assessmentDate: today,
      dsa,
      java,
      sql,
      aptitude,
      communication,
      attendancePct: Number.isFinite(attendancePct) ? Math.max(0, Math.min(100, attendancePct)) : 85,
    };
    validRaw.push(rawRecord);

    const existing = state.students.find((s) => s.id === studentId);
    const overall = computeReadinessScore(
      { dsa, java, sql, aptitude, communication },
      state.config.weights
    );
    if (existing) {
      existing.previousReadiness = computeReadinessScore(existing.skills, state.config.weights);
      existing.skills = { dsa, java, sql, aptitude, communication };
      existing.attendancePct = rawRecord.attendancePct;
      existing.history.push({
        date: today,
        assessment: assessmentName,
        dsa,
        java,
        sql,
        aptitude,
        communication,
        overall,
      });
    } else {
      const dept =
        state.departments.find((d) => d.institutionId === institutionId && d.code === deptCode) ??
        state.departments.find((d) => d.institutionId === institutionId) ??
        state.departments[0];
      const batch =
        state.batches.find((b) => b.institutionId === institutionId && b.departmentId === dept.id) ??
        state.batches[0];
      const cohort =
        state.cohorts.find((c) => c.institutionId === institutionId && c.departmentId === dept.id) ??
        state.cohorts[0];
      state.students.unshift({
        id: studentId,
        institutionId,
        departmentId: dept.id,
        departmentCode: dept.code,
        batchId: batch.id,
        batchName,
        cohortId: cohort.id,
        section,
        academicYear,
        name: studentName,
        email,
        phone: '+91 9800000000',
        cgpa: 7.8,
        attendancePct: rawRecord.attendancePct,
        skills: { dsa, java, sql, aptitude, communication },
        previousReadiness: Math.max(0, overall - 3),
        history: [
          {
            date: today,
            assessment: assessmentName,
            dsa,
            java,
            sql,
            aptitude,
            communication,
            overall,
          },
        ],
      });
    }

    // Generate alert if below configured threshold
    if (overall < state.config.alertRules.lowReadinessThreshold) {
      const newAlert: AlertItem = {
        id: `al-${Date.now()}-${i}`,
        institutionId,
        academicYear,
        severity: 'Critical',
        entityType: 'Student',
        entityId: studentId,
        entityName: studentName,
        departmentCode: deptCode,
        reason: `Imported score (${overall}%) fell below ${state.config.alertRules.lowReadinessThreshold}% readiness threshold.`,
        recommendedAction: 'Review skill breakdown and assign to an active intervention.',
        generatedAt: new Date().toISOString(),
        status: 'Open',
      };
      state.alerts.unshift(newAlert);
    }
  }

  state.rawAssessments.unshift(...validRaw);
  state.importHistory.unshift({
    id: importId,
    fileName,
    assessmentName,
    uploadedBy: sanitizeText(req.authUser?.name ?? 'Admin', 80),
    uploadedAt: new Date().toISOString(),
    totalRows: rows.length,
    successRows: validRaw.length,
    failedRows,
    status: failedRows > 0 ? 'Partial' : 'Completed',
    notes: `${validRaw.length} raw assessment records preserved; derived readiness scores refreshed.`,
  });

  state.activities.unshift({
    id: `act-${Date.now()}`,
    type: 'assessment',
    title: `${assessmentName} imported`,
    detail: `${validRaw.length} of ${rows.length} rows processed from ${fileName}.`,
    timestamp: new Date().toISOString(),
    actor: sanitizeText(req.authUser?.name ?? 'Admin', 80),
  });

  res.status(201).json(state);
});

// Interventions
app.post('/api/interventions', requireAuth, (req: AuthReq, res) => {
  const title = sanitizeText(req.body?.title, 100);
  const targetSkill = sanitizeText(req.body?.targetSkill, 20) as Intervention['targetSkill'];
  const instructorName = sanitizeText(req.body?.instructorName, 80) || 'Elena Rostova';
  const instructorEmail = sanitizeText(req.body?.instructorEmail, 120) || 'elena.rostova@vanguard.edu';
  const startDate = sanitizeText(req.body?.startDate, 20) || new Date().toISOString().slice(0, 10);
  const endDate = sanitizeText(req.body?.endDate, 20) || startDate;
  const institutionId = sanitizeText(req.body?.institutionId, 40) || state.institutions[0].id;
  const academicYear = sanitizeText(req.body?.academicYear, 20) || '2025-26';
  const cohortIds = Array.isArray(req.body?.cohortIds) ? req.body.cohortIds.map(String) : [];
  const studentIds = Array.isArray(req.body?.studentIds) ? req.body.studentIds.map(String) : [];
  const objectives = Array.isArray(req.body?.objectives)
    ? req.body.objectives.map((o: unknown) => sanitizeText(o, 180)).filter(Boolean)
    : [];

  if (!title || !['dsa', 'java', 'sql', 'aptitude', 'communication'].includes(targetSkill)) {
    res.status(400).json({ error: 'Valid title and target skill are required.' });
    return;
  }

  const matchedStudents = state.students.filter(
    (s) =>
      studentIds.includes(s.id) || (studentIds.length === 0 && cohortIds.includes(s.cohortId))
  );

  const intervention: Intervention = {
    id: `int-${Date.now()}`,
    institutionId,
    academicYear,
    title,
    targetSkill,
    cohortIds,
    instructorName,
    instructorEmail,
    startDate,
    endDate,
    status: 'Planned',
    objectives: objectives.length > 0 ? objectives : ['Improve cohort mastery through guided labs.'],
    outcomeDataReady: false,
    participants: matchedStudents.map((s) => ({
      studentId: s.id,
      studentName: s.name,
      departmentCode: s.departmentCode,
      section: s.section,
      attendancePct: 0,
      completionPct: 0,
      beforeScore: s.skills[targetSkill],
      afterScore: null,
    })),
  };

  state.interventions.unshift(intervention);
  state.activities.unshift({
    id: `act-${Date.now()}`,
    type: 'intervention',
    title: `${title} created`,
    detail: `${intervention.participants.length} students assigned under ${instructorName}.`,
    timestamp: new Date().toISOString(),
    actor: sanitizeText(req.authUser?.name ?? 'Admin', 80),
  });

  res.status(201).json(state);
});

app.patch('/api/interventions/:id', requireAuth, (req: AuthReq, res) => {
  const intervention = state.interventions.find((i) => i.id === req.params.id);
  if (!intervention) {
    res.status(404).json({ error: 'Intervention not found' });
    return;
  }
  const status = req.body?.status;
  if (status === 'Planned' || status === 'Active' || status === 'Completed') {
    intervention.status = status;
  }
  if (typeof req.body?.participantUpdates === 'object' && Array.isArray(req.body.participantUpdates)) {
    for (const upd of req.body.participantUpdates) {
      const p = intervention.participants.find((item) => item.studentId === upd.studentId);
      if (!p) continue;
      if (typeof upd.completionPct === 'number') {
        p.completionPct = Math.max(0, Math.min(100, Math.round(upd.completionPct)));
      }
      if (typeof upd.attendancePct === 'number') {
        p.attendancePct = Math.max(0, Math.min(100, Math.round(upd.attendancePct)));
      }
      if (upd.afterScore === null || typeof upd.afterScore === 'number') {
        p.afterScore =
          upd.afterScore === null ? null : Math.max(0, Math.min(100, Math.round(upd.afterScore)));
      }
    }
    intervention.outcomeDataReady = intervention.participants.some((p) => p.afterScore !== null);
  }
  res.json(state);
});

// Alerts
app.patch('/api/alerts/:id', requireAuth, (req: AuthReq, res) => {
  const alert = state.alerts.find((a) => a.id === req.params.id);
  if (!alert) {
    res.status(404).json({ error: 'Alert not found' });
    return;
  }
  const status = req.body?.status;
  if (status === 'Open' || status === 'Acknowledged' || status === 'Resolved') {
    alert.status = status;
  }
  res.json(state);
});

// Frontend middleware / static serving
async function startServer() {
  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Cohort IQ server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Cohort IQ server:', err);
  process.exit(1);
});
