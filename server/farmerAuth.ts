import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export interface FarmerProfile {
  farmerId: string;
  name: string;
  mobile: string;
  aadhaarLast4?: string;
  hasFaceEnrolled: boolean;
  state: string;
  preferredLanguage: string;
  createdAt: string;
}

interface StoredFarmerRecord extends FarmerProfile {
  aadhaarHash: string;
  pinHash: string;
  faceDescriptor: number[] | null;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const FARMERS_CSV = path.join(DATA_DIR, 'farmers.csv');
const CSV_HEADER =
  'farmer_id,name,mobile,aadhaar_hash,aadhaar_last4,pin_hash,face_descriptor,state,preferred_language,created_at';

function hashPin(pin: string, salt?: string): string {
  const actualSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(pin, actualSalt, 32).toString('hex');
  return `${actualSalt}:${derived}`;
}

function verifyPin(pin: string, storedHash: string): boolean {
  const [salt, expectedHex] = storedHash.split(':');
  if (!salt || !expectedHex) return false;
  const derivedHex = crypto.scryptSync(pin, salt, 32).toString('hex');
  const a = Buffer.from(derivedHex, 'hex');
  const b = Buffer.from(expectedHex, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function hashAadhaar(aadhaarDigits: string, salt?: string): string {
  const actualSalt = salt || crypto.randomBytes(16).toString('hex');
  const digest = crypto
    .createHmac('sha256', actualSalt)
    .update(aadhaarDigits)
    .digest('hex');
  return `${actualSalt}:${digest}`;
}

function verifyAadhaarHash(aadhaarDigits: string, storedHash: string): boolean {
  const [salt, expectedHex] = storedHash.split(':');
  if (!salt || !expectedHex) return false;
  const computedHex = crypto
    .createHmac('sha256', salt)
    .update(aadhaarDigits)
    .digest('hex');
  const a = Buffer.from(computedHex, 'hex');
  const b = Buffer.from(expectedHex, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function parseDescriptor(raw: string): number[] | null {
  if (!raw || raw === 'none') return null;
  const nums = raw.split('|').map((v) => Number(v));
  if (nums.length < 16 || nums.some((n) => !Number.isFinite(n))) return null;
  return nums;
}

function serializeDescriptor(desc?: number[] | null): string {
  if (!desc || desc.length < 16) return 'none';
  return desc.map((n) => Number(n.toFixed(5))).join('|');
}

function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length === 0) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom > 0 ? dot / denom : 0;
}

function ensureFarmersCsv(): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(FARMERS_CSV)) {
    fs.writeFileSync(FARMERS_CSV, `${CSV_HEADER}\n`, 'utf8');
  }
}

function readFarmers(): StoredFarmerRecord[] {
  ensureFarmersCsv();
  const raw = fs.readFileSync(FARMERS_CSV, 'utf8');
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length === 0) return [];

  const headerCols = lines[0].split(',').map((h) => h.trim());
  const isLegacySchema = headerCols.length === 7;

  const records: StoredFarmerRecord[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(',').map((c) => c.trim());
    if (isLegacySchema && cols.length >= 7) {
      records.push({
        farmerId: cols[0],
        name: cols[1],
        mobile: cols[2],
        aadhaarHash: '',
        aadhaarLast4: '',
        pinHash: cols[3],
        faceDescriptor: null,
        hasFaceEnrolled: false,
        state: cols[4],
        preferredLanguage: cols[5] || 'en',
        createdAt: cols[6],
      });
    } else if (cols.length >= 10) {
      const desc = parseDescriptor(cols[6]);
      records.push({
        farmerId: cols[0],
        name: cols[1],
        mobile: cols[2],
        aadhaarHash: cols[3],
        aadhaarLast4: cols[4],
        pinHash: cols[5],
        faceDescriptor: desc,
        hasFaceEnrolled: desc !== null,
        state: cols[7],
        preferredLanguage: cols[8] || 'en',
        createdAt: cols[9],
      });
    }
  }
  return records;
}

function writeFarmers(records: StoredFarmerRecord[]): void {
  const rows = records.map(
    (r) =>
      `${r.farmerId},${r.name.replace(/,/g, ' ')},${r.mobile},${r.aadhaarHash},${r.aadhaarLast4 || ''},${r.pinHash},${serializeDescriptor(r.faceDescriptor)},${r.state.replace(/,/g, ' ')},${r.preferredLanguage},${r.createdAt}`
  );
  fs.writeFileSync(FARMERS_CSV, `${CSV_HEADER}\n${rows.join('\n')}\n`, 'utf8');
}

function toPublicProfile(rec: StoredFarmerRecord): FarmerProfile {
  return {
    farmerId: rec.farmerId,
    name: rec.name,
    mobile: rec.mobile,
    aadhaarLast4: rec.aadhaarLast4 || undefined,
    hasFaceEnrolled: rec.hasFaceEnrolled,
    state: rec.state,
    preferredLanguage: rec.preferredLanguage,
    createdAt: rec.createdAt,
  };
}

export function loginFarmer(input: {
  mode: 'mobile' | 'aadhaar' | 'face';
  mobile?: string;
  aadhaar?: string;
  pin?: string;
  faceDescriptor?: number[];
}): FarmerProfile {
  const records = readFarmers();

  if (input.mode === 'face') {
    const queryDesc = input.faceDescriptor;
    if (!queryDesc || queryDesc.length < 16) {
      throw new Error('Could not read face features. Please look clearly at the camera.');
    }
    const enrolled = records.filter((r) => r.faceDescriptor && r.faceDescriptor.length === queryDesc.length);
    if (enrolled.length === 0) {
      throw new Error('No farmer has enrolled face recognition yet. Please register with face capture first.');
    }

    let bestMatch: StoredFarmerRecord | null = null;
    let bestScore = -1;
    for (const rec of enrolled) {
      const score = cosineSimilarity(queryDesc, rec.faceDescriptor!);
      if (score > bestScore) {
        bestScore = score;
        bestMatch = rec;
      }
    }

    if (!bestMatch || bestScore < 0.86) {
      throw new Error('Face did not match any registered farmer. Try again in good lighting or sign in with Mobile/Aadhaar.');
    }
    return toPublicProfile(bestMatch);
  }

  const cleanPin = (input.pin || '').trim();
  if (!/^\d{4}$/.test(cleanPin)) {
    throw new Error('Please enter your 4-digit PIN.');
  }

  if (input.mode === 'aadhaar') {
    const cleanAadhaar = (input.aadhaar || '').replace(/\D/g, '');
    if (!/^\d{12}$/.test(cleanAadhaar)) {
      throw new Error('Please enter a valid 12-digit Aadhaar number.');
    }
    const found = records.find(
      (r) => r.aadhaarHash && verifyAadhaarHash(cleanAadhaar, r.aadhaarHash)
    );
    if (!found || !verifyPin(cleanPin, found.pinHash)) {
      throw new Error('Invalid Aadhaar number or 4-digit PIN.');
    }
    return toPublicProfile(found);
  }

  // Default: mobile + PIN
  const cleanMobile = (input.mobile || '').replace(/\D/g, '');
  if (!/^\d{10}$/.test(cleanMobile)) {
    throw new Error('Please enter a valid 10-digit mobile number.');
  }
  const found = records.find((r) => r.mobile === cleanMobile);
  if (!found || !verifyPin(cleanPin, found.pinHash)) {
    throw new Error('Invalid mobile number or 4-digit PIN.');
  }
  return toPublicProfile(found);
}

export function registerFarmer(input: {
  name: string;
  registrationType: 'mobile' | 'aadhaar';
  mobile?: string;
  aadhaar?: string;
  pin: string;
  faceDescriptor?: number[] | null;
  state?: string;
  preferredLanguage?: string;
}): FarmerProfile {
  const cleanName = input.name.trim();
  const cleanMobile = (input.mobile || '').replace(/\D/g, '');
  const cleanAadhaar = (input.aadhaar || '').replace(/\D/g, '');
  const cleanPin = input.pin.trim();
  const cleanState = (input.state || 'Andhra Pradesh').trim();

  if (cleanName.length < 2) {
    throw new Error('Please enter your full name.');
  }
  if (!/^\d{4}$/.test(cleanPin)) {
    throw new Error('Please choose a 4-digit numeric PIN.');
  }

  if (input.registrationType === 'mobile') {
    if (!/^\d{10}$/.test(cleanMobile)) {
      throw new Error('Please enter a valid 10-digit mobile number.');
    }
  } else {
    if (!/^\d{12}$/.test(cleanAadhaar) || /^(\d)\1{11}$/.test(cleanAadhaar)) {
      throw new Error('Please enter a valid 12-digit Aadhaar number.');
    }
    if (cleanMobile && !/^\d{10}$/.test(cleanMobile)) {
      throw new Error('Optional mobile number must be 10 digits.');
    }
  }

  const records = readFarmers();
  if (cleanMobile && records.some((r) => r.mobile === cleanMobile)) {
    throw new Error('This mobile number is already registered. Please sign in.');
  }
  if (
    cleanAadhaar &&
    records.some((r) => r.aadhaarHash && verifyAadhaarHash(cleanAadhaar, r.aadhaarHash))
  ) {
    throw new Error('This Aadhaar number is already registered. Please sign in.');
  }

  const validDesc =
    input.faceDescriptor && input.faceDescriptor.length >= 16
      ? input.faceDescriptor
      : null;

  const newRec: StoredFarmerRecord = {
    farmerId: `FRM-${1001 + records.length}`,
    name: cleanName,
    mobile: cleanMobile,
    aadhaarHash: cleanAadhaar ? hashAadhaar(cleanAadhaar) : '',
    aadhaarLast4: cleanAadhaar ? cleanAadhaar.slice(-4) : '',
    pinHash: hashPin(cleanPin),
    faceDescriptor: validDesc,
    hasFaceEnrolled: validDesc !== null,
    state: cleanState,
    preferredLanguage: input.preferredLanguage || 'en',
    createdAt: new Date().toISOString(),
  };

  records.push(newRec);
  writeFarmers(records);
  return toPublicProfile(newRec);
}

export function updateFarmerLanguage(farmerId: string, language: string): void {
  const records = readFarmers();
  const target = records.find((r) => r.farmerId === farmerId || r.mobile === farmerId);
  if (!target) return;
  target.preferredLanguage = language;
  writeFarmers(records);
}
