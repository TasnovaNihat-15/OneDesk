// What the Delivery Counter officer records when a document is handed over.
// Values are stored in issued_documents.collected_id_method. The frontend keeps the same list in utils/collection.js.
export const COLLECTION_ID_METHODS = {
    STUDENT_ID_CARD: 'Student ID card',
    NATIONAL_ID: 'National ID card',
    PASSPORT: 'Passport',
    AUTHORIZATION_LETTER: 'Authorization letter (other recipient)',
};

export const isCollectionIdMethod = (v) => Object.hasOwn(COLLECTION_ID_METHODS, v);

// Who can receive a document. The name is never typed in: the server takes it from the application,
// so it always matches the student or the nominee the student named when applying.
export const COLLECTION_RECEIVERS = ['STUDENT', 'NOMINEE'];

// An authorization letter only makes sense for someone collecting on the student's behalf.
export const NOMINEE_ONLY_ID_METHODS = ['AUTHORIZATION_LETTER'];
