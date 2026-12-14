import PDFDocument from 'pdfkit';

const CERT_TYPE = { PROVISIONAL: 'Provisional', ORIGINAL: 'Original', DUPLICATE: 'Duplicate' };

const TITLE = {
    GRADE_SHEET: 'Grade Sheet',
    TRANSCRIPT: 'Transcript',
    CERTIFICATE: 'Certificate',
};

const COLS = [
    { key: 'courseCode', label: 'Course Code', width: 90, align: 'left' },
    { key: 'courseTitle', label: 'Course Title', width: 215, align: 'left' },
    { key: 'credits', label: 'Credits', width: 60, align: 'center' },
    { key: 'grade', label: 'Grade', width: 60, align: 'center' },
    { key: 'gradePoint', label: 'Grade Point', width: 70, align: 'center' },
];

const MARGIN = 50;
const ROW_H = 20;

const fmtDate = (value) => {
    const d = value instanceof Date ? value : new Date(String(value).replace(' ', 'T'));
    return Number.isNaN(d.getTime())
        ? String(value)
        : d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
};

// Streams the PDF to `out` (an Express response). Built on request from the stored draft.
export function streamDocumentPdf(out, { documentNo, generatedAt, content }) {
    const doc = new PDFDocument({ size: 'A4', margin: MARGIN, bufferPages: true });
    doc.pipe(out);

    const width = doc.page.width - MARGIN * 2;
    const bottom = () => doc.page.height - MARGIN - 30;

    // ---- header
    doc.font('Helvetica-Bold').fontSize(15).text('Shahjalal University of Science and Technology', { align: 'center' });
    doc.font('Helvetica').fontSize(10).fillColor('#444').text('Office of the Controller of Examinations', { align: 'center' });
    doc.moveDown(0.6);
    doc.moveTo(MARGIN, doc.y).lineTo(MARGIN + width, doc.y).lineWidth(1).strokeColor('#1D3F6E').stroke();
    doc.moveDown(0.8);

    let title = TITLE[content.documentType] ?? content.documentType;
    if (content.documentType === 'CERTIFICATE' && content.certificateType) {
        title = `${CERT_TYPE[content.certificateType] ?? content.certificateType} Certificate`;
    }
    doc.fillColor('#000').font('Helvetica-Bold').fontSize(16).text(title.toUpperCase(), { align: 'center' });
    doc.moveDown(0.8);

    // ---- student block
    const s = content.student;
    const info = [
        ['Name', s.name],
        ['Registration No', s.registrationNo],
        ["Father's Name", s.fatherName],
        ["Mother's Name", s.motherName],
        ['Department', s.departmentName],
        ['School', s.school],
        ['Session', s.sessionYear],
        ['Degree', s.degree],
    ];

    for (const [name, value] of info) {
        const y = doc.y;
        doc.font('Helvetica-Bold').fontSize(10).fillColor('#444').text(`${name}:`, MARGIN, y, { width: 120 });
        doc.font('Helvetica').fillColor('#000').text(value || '-', MARGIN + 125, y, { width: width - 125 });
    }

    // ---- certificate details
    const cert = content.certificate;
    if (cert) {
        doc.moveDown(0.8);
        const rows = [
            ['Examination', cert.examinationName],
            ['Examination Year', cert.examinationYear],
            ['Completed Credits', cert.completedCredits],
            ['CGPA', cert.cgpa == null ? null : Number(cert.cgpa).toFixed(2)],
        ];
        for (const [name, value] of rows) {
            const y = doc.y;
            doc.font('Helvetica-Bold').fontSize(10).fillColor('#444').text(`${name}:`, MARGIN, y, { width: 120 });
            doc.font('Helvetica').fillColor('#000').text(String(value ?? '-'), MARGIN + 125, y, { width: width - 125 });
        }
    }

    // ---- semesters
    const drawHeaderRow = () => {
        let x = MARGIN;
        const y = doc.y;
        doc.rect(MARGIN, y, width, ROW_H).fill('#EEF2F8');
        doc.fillColor('#222').font('Helvetica-Bold').fontSize(9);
        for (const c of COLS) {
            doc.text(c.label, x + 4, y + 6, { width: c.width - 8, align: c.align });
            x += c.width;
        }
        doc.y = y + ROW_H;
    };

    for (const sem of content.semesters) {
        if (doc.y + ROW_H * 3 > bottom()) doc.addPage();
        doc.moveDown(1);
        doc.font('Helvetica-Bold').fontSize(11).fillColor('#000').text(sem.name, MARGIN, doc.y);
        doc.moveDown(0.3);
        drawHeaderRow();

        for (const course of sem.courses) {
            if (doc.y + ROW_H > bottom()) {
                doc.addPage();
                drawHeaderRow();
            }
            const y = doc.y;
            let x = MARGIN;
            doc.font('Helvetica').fontSize(9).fillColor('#000');
            for (const c of COLS) {
                doc.text(String(course[c.key] ?? '-'), x + 4, y + 6, { width: c.width - 8, align: c.align, lineBreak: false });
                x += c.width;
            }
            doc.moveTo(MARGIN, y + ROW_H).lineTo(MARGIN + width, y + ROW_H).lineWidth(0.5).strokeColor('#D9E1EA').stroke();
            doc.y = y + ROW_H;
        }

        doc.font('Helvetica-Bold').fontSize(10).fillColor('#000')
            .text(`Semester GPA: ${sem.gpa == null ? '-' : Number(sem.gpa).toFixed(2)}`, MARGIN, doc.y + 6, { width, align: 'right' });
    }

    // ---- footer on every page
    const range = doc.bufferedPageRange();
    for (let i = 0; i < range.count; i += 1) {
        doc.switchToPage(i);
        doc.page.margins.bottom = 0; // footer sits in the bottom margin; avoids an automatic new page
        doc.font('Helvetica').fontSize(8).fillColor('#777').text(
            `Document no. ${documentNo}  |  Draft generated ${fmtDate(generatedAt)}  |  Page ${i + 1} of ${range.count}`,
            MARGIN,
            doc.page.height - MARGIN - 6,
            { width, align: 'center', lineBreak: false },
        );
    }

    doc.end();
}
