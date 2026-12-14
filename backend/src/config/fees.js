// Server-side fee rules. The client never sends an amount.
// REGULAR is shown as "Normal" and URGENT as "Express" (label map lives in the frontend).

export const FEE_RATES = {
    TRANSCRIPT: { REGULAR: 250, URGENT: 450 },
    GRADE_SHEET: { REGULAR: 30, URGENT: 230 },
    // Per copy, from the manual form (FRD Appendix A). Express = Normal + 200.
    CERTIFICATE: {
        PROVISIONAL: { REGULAR: 25, URGENT: 225 },
        ORIGINAL: { REGULAR: 700, URGENT: 900 },
        DUPLICATE: { REGULAR: 400, URGENT: 600 },
    },
};

export const FEE_UNIT = {
    TRANSCRIPT: 'COPIES',
    GRADE_SHEET: 'SEMESTERS',
    CERTIFICATE: 'COPIES',
};

// Calendar days from submission to the tentative delivery date.
export const DELIVERY_DAYS = {
    GRADE_SHEET: { REGULAR: 39, URGENT: 7 },
    TRANSCRIPT: { REGULAR: 40, URGENT: 11 },
};

// Certificate: working days from the manual form (D-1 until the Exam Office confirms).
export const WORKING_DAYS = { CERTIFICATE: { REGULAR: 15, URGENT: 7 } };

// Friday and Saturday are the weekend. Public holidays are not modelled.
export function addWorkingDays(from, n) {
    const d = new Date(from);
    let added = 0;
    while (added < n) {
        d.setDate(d.getDate() + 1);
        const day = d.getDay();
        if (day !== 5 && day !== 6) added += 1;
    }
    return d;
}

export function toDateString(d) {
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export const MAX_COPIES = 10;   // PLACEHOLDER, real limit not known

export function calculateFee({ documentType, certificateType, serviceTier, copies, semesterCount }) {
    const rate = documentType === 'CERTIFICATE'
        ? FEE_RATES.CERTIFICATE[certificateType]?.[serviceTier]
        : FEE_RATES[documentType]?.[serviceTier];
    if (rate === undefined) {
        throw new Error(`No fee configured for ${documentType}/${certificateType ?? '-'}/${serviceTier}`);
    }
    const units = FEE_UNIT[documentType] === 'SEMESTERS' ? semesterCount : copies;
    if (!Number.isInteger(units) || units < 1) {
        throw new Error(`Invalid quantity for ${documentType}: ${units}`);
    }
    return { rate, units, amount: rate * units };
}