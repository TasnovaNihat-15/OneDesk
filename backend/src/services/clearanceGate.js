// A student has one clearance in their life. db can be the pool or a transaction connection.
// Returns { state: 'NONE' | 'IN_PROGRESS' | 'EDIT_REQUESTED' | 'REJECTED' | 'CLEARED', clearanceNo }
export async function getClearanceState(db, studentId) {
    const [rows] = await db.execute(
        `SELECT clearance_no, status FROM clearance_applications
         WHERE student_id = ?
         ORDER BY (status = 'CLEARED') DESC, id DESC LIMIT 1`,
        [studentId]);
    if (!rows[0]) return { state: 'NONE', clearanceNo: null };
    return { state: rows[0].status, clearanceNo: rows[0].clearance_no };
}