// Super Admin Excel imports. Mounted by admin.js (already behind requireAuth + SUPER_ADMIN).
//   GET  /students/bulk-template       POST /students/bulk?dryRun=1   (multipart: file + images[])
//   GET  /results/bulk-template        POST /results/bulk?dryRun=1    (multipart: file)
import { Router } from 'express';
import multer from 'multer';
import {
  studentTemplate, resultTemplate, indexImages, validateStudentRows, commitStudentRows,
  validateResultRows, commitResultRows,
} from '../services/bulkImport.js';
import { ImportError, looksLikeXlsx } from '../services/sheet.js';
import { ResultError } from '../services/results.js';

const router = Router();

// Everything stays in memory: nothing touches the upload folder until a row is committed.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 401 },
}).fields([{ name: 'file', maxCount: 1 }, { name: 'images', maxCount: 400 }]);

function receive(req, res, next) {
  upload(req, res, (err) => {
    if (!err) return next();
    if (err instanceof multer.MulterError) {
      const message = err.code === 'LIMIT_FILE_SIZE' ? 'A file is too large (max 5 MB)' : err.message;
      return res.status(400).json({ message });
    }
    next(err);
  });
}

const handle = (fn) => async (req, res, next) => {
  try { await fn(req, res); } catch (e) {
    if (e instanceof ImportError || e instanceof ResultError) return res.status(e.httpStatus).json({ message: e.message });
    next(e);
  }
};

const sendXlsx = (res, name, buffer) => {
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="${name}"`);
  res.send(buffer);
};
const sheetFile = (req) => {
  const f = req.files?.file?.[0];
  if (!f) throw new ImportError('Choose an Excel (.xlsx) file');
  if (!looksLikeXlsx(f.buffer)) throw new ImportError('The file is not a valid .xlsx Excel file');
  return f.buffer;
};
const strip = ({ row, label, errors, warnings }) => ({ row, label, errors, warnings });

router.get('/students/bulk-template', handle(async (_req, res) => sendXlsx(res, 'student-import-template.xlsx', await studentTemplate())));
router.get('/results/bulk-template', handle(async (_req, res) => sendXlsx(res, 'result-import-template.xlsx', resultTemplate())));

router.post('/students/bulk', receive, handle(async (req, res) => {
  const buffer = sheetFile(req);
  const images = indexImages(req.files?.images ?? []);
  const items = await validateStudentRows(buffer, images);
  const notes = [];
  const known = new Set(items.map((i) => i.registrationNo));
  for (const reg of images.map.keys()) if (!known.has(reg)) notes.push(`Image(s) for ${reg} were ignored: that registration number is not in the sheet`);
  notes.push(...images.unmatched.map((u) => `Ignored image: ${u}`));

  if (req.query.dryRun === '1') {
    return res.json({
      dryRun: true, rows: items.map(strip), notes,
      validCount: items.filter((i) => !i.errors.length).length,
      errorCount: items.filter((i) => i.errors.length).length,
    });
  }
  const { created, failed } = await commitStudentRows(items);
  res.json({ dryRun: false, createdCount: created.length, created, failed, notes });
}));

router.post('/results/bulk', receive, handle(async (req, res) => {
  const parsed = await validateResultRows(sheetFile(req));
  if (req.query.dryRun === '1') {
    const semesters = [...parsed.groups.values()].filter((g) => !g.some((r) => r.errors.length)).length;
    return res.json({
      dryRun: true, rows: parsed.items.map(strip), notes: [],
      validCount: parsed.items.filter((i) => !i.errors.length && !i.warnings.length).length,
      errorCount: parsed.items.filter((i) => i.errors.length || i.warnings.length).length,
      semesters,
    });
  }
  const out = await commitResultRows(parsed);
  res.json({ dryRun: false, ...out, notes: [] });
}));

export default router;
