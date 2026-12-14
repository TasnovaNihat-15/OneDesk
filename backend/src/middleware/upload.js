import multer from 'multer';
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';

// Production: point UPLOAD_DIR at the Railway volume so files survive restarts.
export const UPLOAD_DIR = process.env.UPLOAD_DIR
    ? path.resolve(process.env.UPLOAD_DIR)
    : fileURLToPath(new URL('../../uploads/', import.meta.url));
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const IMAGES = ['image/jpeg', 'image/png'];
const PDF = ['application/pdf'];

// Multipart field name -> allowed mimetypes. A field not listed here is rejected by multer.
const ALLOWED = {
    photo: IMAGES,
    signature: IMAGES,
    paymentReceipt: IMAGES,
    certificateScan: PDF,
    gradesheetScan: PDF,
    nomineePhoto: IMAGES,
    nomineeId: [...IMAGES, ...PDF],
};
const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'application/pdf': '.pdf' };

const storage = multer.diskStorage({
    destination: UPLOAD_DIR,
    // The stored name is generated. The client's filename is never used on disk.
    filename: (req, file, cb) => cb(null, randomUUID() + EXT[file.mimetype]),
});

function fileFilter(req, file, cb) {
    if (ALLOWED[file.fieldname]?.includes(file.mimetype)) return cb(null, true);
    const err = new Error(`${file.fieldname}: unsupported file type`);
    err.httpStatus = 400;
    cb(err);
}

const upload = multer({
    storage,
    fileFilter,
    limits: { fileSize: 10 * 1024 * 1024, files: 7 },
}).fields(Object.keys(ALLOWED).map((name) => ({ name, maxCount: 1 })));

const SIGNATURES = {
    'image/jpeg': (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
    'image/png': (b) => b.equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
    'application/pdf': (b) => b.subarray(0, 5).toString('latin1') === '%PDF-',
};

async function hasValidSignature(file) {
    const handle = await fs.promises.open(file.path, 'r');
    try {
        const buf = Buffer.alloc(8);
        await handle.read(buf, 0, 8, 0);
        return SIGNATURES[file.mimetype]?.(buf) ?? false;
    } finally {
        await handle.close();
    }
}

// Express middleware: turns multer errors into 400s. Multer deletes its own files on error.
export function handleApplicationUpload(req, res, next) {
    upload(req, res, async (err) => {
        if (err) {
            if (err instanceof multer.MulterError || err.httpStatus === 400) {
                const message = err.code === 'LIMIT_FILE_SIZE' ? 'File too large (max 10 MB)' : err.message;
                return res.status(400).json({ message });
            }
            console.error(err);
            return res.status(500).json({ message: 'Server error' });
        }
        try {
            const files = Object.values(req.files ?? {}).flat();
            const results = await Promise.all(files.map(hasValidSignature));
            if (results.includes(false)) {
                await removeFiles(files);
                return res.status(400).json({ message: 'One of the uploaded files is not a valid JPG, PNG, or PDF' });
            }
            next();
        } catch (e) {
            console.error(e);
            res.status(500).json({ message: 'Server error' });
        }
    });
}

export async function removeFiles(files) {
    await Promise.all(files.map((f) => fs.promises.unlink(f.path).catch(() => { })));
}

// ---------------------------------------------------------------------
// Super Admin: student profile photo + signature (images only, 2 MB each).
// Same generated filenames and magic-byte check as the application upload.
// ---------------------------------------------------------------------
const profileImageUpload = multer({
    storage,
    fileFilter: (req, file, cb) => {
        if (['photo', 'signature'].includes(file.fieldname) && IMAGES.includes(file.mimetype)) return cb(null, true);
        const err = new Error(`${file.fieldname}: only JPG or PNG images are allowed`);
        err.httpStatus = 400;
        cb(err);
    },
    limits: { fileSize: 2 * 1024 * 1024, files: 2 },
}).fields([{ name: 'photo', maxCount: 1 }, { name: 'signature', maxCount: 1 }]);

export function handleProfileImageUpload(req, res, next) {
    profileImageUpload(req, res, async (err) => {
        if (err) {
            if (err instanceof multer.MulterError || err.httpStatus === 400) {
                const message = err.code === 'LIMIT_FILE_SIZE' ? 'Image too large (max 2 MB)' : err.message;
                return res.status(400).json({ message });
            }
            console.error(err);
            return res.status(500).json({ message: 'Server error' });
        }
        try {
            const files = Object.values(req.files ?? {}).flat();
            const results = await Promise.all(files.map(hasValidSignature));
            if (results.includes(false)) {
                await removeFiles(files);
                return res.status(400).json({ message: 'Photo and signature must be real JPG or PNG images' });
            }
            next();
        } catch (e) {
            console.error(e);
            res.status(500).json({ message: 'Server error' });
        }
    });
}
