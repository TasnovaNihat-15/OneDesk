// The seed copies the demo students' photo and signature into UPLOAD_DIR on whichever machine runs it.
// For a hosted site that is usually your laptop, not the server's volume, so the images would be missing
// online. This puts them back at startup. It only touches the seeded files (profile-<10 digits>-photo.png /
// -signature.jpg) and never overwrites anything; students created by the Super Admin are not affected.
import { access, copyFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool } from '../config/db.js';
import { UPLOAD_DIR } from '../middleware/upload.js';

const ASSET_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../db/demo-assets');

const SOURCES = [
    { pattern: /^profile-\d{10}-photo\.png$/, asset: 'student-photo.png' },
    { pattern: /^profile-\d{10}-signature\.jpg$/, asset: 'student-signature.jpg' },
];

export async function restoreDemoImages() {
    const [rows] = await pool.query(
        "SELECT photo_path, signature_path FROM students WHERE photo_path LIKE 'profile-%' OR signature_path LIKE 'profile-%'",
    );

    let restored = 0;

    for (const name of rows.flatMap((r) => [r.photo_path, r.signature_path]).filter(Boolean)) {
        const source = SOURCES.find((s) => s.pattern.test(name));
        if (!source) continue;

        const target = path.join(UPLOAD_DIR, name);

        try {
            await access(target);
        } catch {
            await copyFile(path.join(ASSET_DIR, source.asset), target);
            restored += 1;
        }
    }

    if (restored) console.log(`Restored ${restored} demo image file(s) in ${UPLOAD_DIR}`);
}
