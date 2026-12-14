// Always pass the transaction connection (conn), never the pool.
// If this ran on its own connection, a log row could survive a rolled-back transition.
export async function logActivity(conn, {
    applicationId = null,
    clearanceApplicationId = null,
    clearanceTaskId = null,
    actorId,
    type,
    fromStage = null,
    toStage = null,
    remark = null,
}) {
    if (!actorId) throw new Error('logActivity: actorId is required');
    if (!type) throw new Error('logActivity: type is required');
    // Mirrors chk_logs_one_parent: exactly one parent, never both and never neither.
    if ((applicationId == null) === (clearanceApplicationId == null)) {
        throw new Error('logActivity: pass exactly one of applicationId / clearanceApplicationId');
    }

    const [result] = await conn.execute(
        `INSERT INTO activity_logs
       (application_id, clearance_application_id, clearance_task_id,
        actor_id, type, from_stage, to_stage, remark)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [applicationId, clearanceApplicationId, clearanceTaskId,
            actorId, type, fromStage, toStage, remark?.trim() || null]
    );
    return result.insertId;
}