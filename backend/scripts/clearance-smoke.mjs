const BASE = process.env.BASE_URL ?? 'http://localhost:4000/api';
const PASSWORD = 'demo123';

let passed = 0;
let failed = 0;
function check(name, condition, detail = '') {
    if (condition) {
        passed += 1;
        console.log(`  PASS  ${name}`);
    } else {
        failed += 1;
        console.log(`  FAIL  ${name} ${detail}`);
    }
}

async function login(loginId) {
    let res;
    try {
        res = await fetch(`${BASE}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ loginId, password: PASSWORD }),
        });
    } catch {
        console.error(`\nCannot reach the backend at ${BASE}.`);
        console.error('Start it with "npm run dev" in another terminal and check that it keeps running:');
        console.error('the log must NOT say "Completed running" (that means the port is taken or the server crashed).');
        process.exit(1);
    }
    if (!res.ok) throw new Error(`Login failed for ${loginId} (${res.status}). Did you run npm run db:reset?`);
    const cookie = res.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
    return async (method, path, body) => {
        const r = await fetch(`${BASE}${path}`, {
            method,
            headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), Cookie: cookie },
            body: body ? JSON.stringify(body) : undefined,
        });
        let data = null;
        try { data = await r.json(); } catch { /* empty body */ }
        return { status: r.status, data };
    };
}

const OFFICES = {
    LIBRARY: ['LIB001', 'LIBH001'],
    PROVOST_HALL: ['HALL001', 'HALLH001'],
    STUDENT_WELFARE: ['SCG001', 'SCGH001'],
    TREASURER: ['SU001', 'SUH001'],
    MEDICAL: ['MED001', 'MEDH001'],
    PROCTOR: ['STORE001', 'STOREH001'],
};

const s = {}; // sessions by login id
for (const id of ['2022831101', '2022831102', '2022831103', '2022831104',
    'DO-CSE-01', 'DH-CSE-01', 'DO-SWE-01', 'DH-SWE-01',
    ...Object.values(OFFICES).flat()]) {
    s[id] = await login(id);
}

const taskOf = (clearance, office) => clearance.tasks.find((t) => t.office === office);
const officer = (office) => s[OFFICES[office][0]];
const head = (office) => s[OFFICES[office][1]];

async function officerNoDue(office, taskId) {
    return officer(office)('POST', `/clearance/tasks/${taskId}/actions`, { type: 'APPROVE', finding: 'NO_DUE' });
}
async function headApprove(office, taskId) {
    return head(office)('POST', `/clearance/tasks/${taskId}/actions`, { type: 'APPROVE' });
}

// ---------------------------------------------------------------------
console.log('\n[1] Student B (CSE, non-residential, still needs the Provost office): happy path');
// ---------------------------------------------------------------------
let r = await s['2022831102']('POST', '/clearance');
check('submit returns 201', r.status === 201, JSON.stringify(r));
const b = r.data;
check('a non-residential student also gets all 6 tasks (a hall seat is allotted to every student)', b.tasks?.length === 6);
check('the PROVOST_HALL task exists for a non-residential student', !!taskOf(b, 'PROVOST_HALL'));

r = await s['2022831102']('POST', '/clearance');
check('second active clearance is blocked (409)', r.status === 409, JSON.stringify(r));
r = await s['2022831101']('POST', '/clearance');
check('student with an approved clearance cannot apply again (409)', r.status === 409, JSON.stringify(r));

r = await s['2022831102']('GET', '/clearance/mine');
const bTasks = r.data[0].tasks;
const libTaskId = bTasks.find((t) => t.office === 'LIBRARY').id;
check('GET /mine lists the application with 6 tasks', r.data.length === 1 && bTasks.length === 6);
check('department phase is locked (no DEPARTMENT task yet)', r.data[0].departmentUnlocked === false);

r = await s['2022831102']('POST', `/clearance/tasks/${libTaskId}/actions`, { type: 'APPROVE', finding: 'NO_DUE' });
check('a student cannot act on a task (403)', r.status === 403);
r = await s.SCG001('POST', `/clearance/tasks/${libTaskId}/actions`, { type: 'APPROVE', finding: 'NO_DUE' });
check('officer of another office cannot act (403)', r.status === 403);
r = await head('LIBRARY')('POST', `/clearance/tasks/${libTaskId}/actions`, { type: 'APPROVE' });
check('head cannot approve a task still PENDING (409)', r.status === 409, JSON.stringify(r));
r = await officer('LIBRARY')('POST', `/clearance/tasks/${libTaskId}/actions`, { type: 'APPROVE' });
check('officer approve without a finding is rejected (400)', r.status === 400);
r = await officer('LIBRARY')('POST', `/clearance/tasks/${libTaskId}/actions`, { type: 'REJECT', remark: 'x' });
check('officer cannot REJECT (400)', r.status === 400);
for (const forbidden of ['EDIT_REQUEST', 'SEND_BACK']) {
    r = await officer('LIBRARY')('POST', `/clearance/tasks/${libTaskId}/actions`, { type: forbidden, remark: 'x' });
    check(`officer has no ${forbidden} button, the server refuses it (400)`, r.status === 400, JSON.stringify(r));
}
r = await officer('LIBRARY')('POST', `/clearance/tasks/${libTaskId}/actions`, { type: 'APPROVE', finding: 'DUE', dueReason: 'Books' });
check('DUE without dueAmount is rejected (400)', r.status === 400);
r = await officer('LIBRARY')('POST', `/clearance/tasks/${libTaskId}/actions`, { type: 'APPROVE', finding: 'DUE', dueAmount: 100 });
check('DUE without dueReason is rejected (400)', r.status === 400);

r = await officer('LIBRARY')('GET', '/clearance/queue');
check('library officer queue contains the task', r.data.some((t) => t.id === libTaskId));
r = await officer('STUDENT_WELFARE')('GET', '/clearance/queue');
check('student-welfare officer queue is scoped to its own office', r.data.every((t) => t.office === 'STUDENT_WELFARE'));
r = await s['DH-CSE-01']('GET', '/clearance/queue');
check('department queue is empty while phase 2 is locked', r.data.length === 0);

r = await officer('LIBRARY')('GET', `/clearance/${b.id}`);
check('officer viewer: level OFFICER, only the APPROVE (Due / No Due) action',
    r.data.viewer.level === 'OFFICER' && JSON.stringify(r.data.viewer.actions) === '["APPROVE"]' && r.data.viewer.taskId === libTaskId, JSON.stringify(r.data.viewer));
check('details include the student department name, session and degree',
    !!r.data.student.departmentName && !!r.data.student.session && !!r.data.student.degree, JSON.stringify(r.data.student));
r = await head('LIBRARY')('GET', `/clearance/${b.id}`);
check('head viewer before a finding: no actions and a reason', r.data.viewer.level === 'HEAD' && r.data.viewer.actions.length === 0 && !!r.data.viewer.reason);
r = await s['2022831102']('GET', `/clearance/${b.id}`);
check('student viewer: no actions while nothing is returned', r.data.viewer.level === 'STUDENT' && r.data.viewer.actions.length === 0);

// First three offices: officer then head.
for (const office of ['LIBRARY', 'PROVOST_HALL', 'STUDENT_WELFARE', 'TREASURER']) {
    const id = taskOf(b, office).id ?? bTasks.find((t) => t.office === office).id;
    const o = await officerNoDue(office, id);
    if (office === 'LIBRARY') {
        const v = await head('LIBRARY')('GET', `/clearance/${b.id}`);
        check('head viewer after NO_DUE: Approve, Reject, Send Back and Edit Request',
            ['APPROVE', 'REJECT', 'SEND_BACK', 'EDIT_REQUEST'].every((a) => v.data.viewer.actions.includes(a)) && v.data.viewer.actions.length === 4, JSON.stringify(v.data.viewer));
        const ov = await officer('LIBRARY')('GET', `/clearance/${b.id}`);
        check('officer viewer after recording: no actions, with a reason', ov.data.viewer.actions.length === 0 && !!ov.data.viewer.reason);
    }
    const h = await headApprove(office, id);
    check(`${office}: officer records NO_DUE -> HEAD_PENDING`, o.status === 200 && o.data.taskStatus === 'HEAD_PENDING', JSON.stringify(o));
    check(`${office}: head approves -> CLEARED, phase 2 still locked`, h.status === 200 && h.data.taskStatus === 'CLEARED' && h.data.phase2Unlocked === false, JSON.stringify(h));
}

// Last two offices: both heads approve at the same moment.
const medId = bTasks.find((t) => t.office === 'MEDICAL').id;
const proId = bTasks.find((t) => t.office === 'PROCTOR').id;
await officerNoDue('MEDICAL', medId);
await officerNoDue('PROCTOR', proId);
const [h1, h2] = await Promise.all([headApprove('MEDICAL', medId), headApprove('PROCTOR', proId)]);
check('both simultaneous approvals succeed', h1.status === 200 && h2.status === 200, JSON.stringify([h1, h2]));
check('exactly one of them unlocked phase 2', [h1, h2].filter((x) => x.data?.phase2Unlocked).length === 1, JSON.stringify([h1.data, h2.data]));

r = await s['2022831102']('GET', `/clearance/${b.id}`);
check('exactly one DEPARTMENT task exists', r.data.tasks.filter((t) => t.office === 'DEPARTMENT').length === 1);
check('departmentUnlocked is true', r.data.departmentUnlocked === true);
check('timeline has exactly one STAGE_CHANGED', r.data.timeline.filter((e) => e.type === 'STAGE_CHANGED').length === 1);
check('system event is shown as "System"', r.data.timeline.find((e) => e.type === 'STAGE_CHANGED')?.actorName === 'System');

r = await s['DO-SWE-01']('GET', '/clearance/queue');
check('SWE department officer does not see a CSE student', r.data.length === 0);
r = await s['DO-CSE-01']('GET', '/clearance/queue');
const deptTaskId = r.data[0]?.id;
check('CSE department officer sees the DEPARTMENT task', r.data.length === 1 && r.data[0].office === 'DEPARTMENT');
r = await s['DO-SWE-01']('POST', `/clearance/tasks/${deptTaskId}/actions`, { type: 'APPROVE', finding: 'NO_DUE' });
check('SWE department officer cannot act on a CSE student (403)', r.status === 403);
r = await s['DO-CSE-01']('POST', `/clearance/tasks/${deptTaskId}/actions`, { type: 'APPROVE', finding: 'NO_DUE' });
check('department officer records NO_DUE', r.status === 200 && r.data.taskStatus === 'HEAD_PENDING');
r = await s['DH-CSE-01']('POST', `/clearance/tasks/${deptTaskId}/actions`, { type: 'APPROVE' });
check('department head approves -> application CLEARED', r.status === 200 && r.data.clearanceStatus === 'CLEARED', JSON.stringify(r));
r = await s['2022831102']('GET', '/clearance/mine');
check('GET /mine shows CLEARED', r.data[0].status === 'CLEARED');
r = await head('LIBRARY')('POST', `/clearance/tasks/${libTaskId}/actions`, { type: 'REJECT', remark: 'late' });
check('a CLEARED application accepts no more actions (409)', r.status === 409);

// ---------------------------------------------------------------------
console.log('\n[2] Student C (CSE, residential): DUE, edit request, resubmit, send back, reject');
// ---------------------------------------------------------------------
r = await s['2022831103']('POST', '/clearance');
const c = r.data;
check('residential student gets the same 6 tasks', c.tasks?.length === 6 && !!taskOf(c, 'PROVOST_HALL'));
r = await s['2022831103']('GET', '/clearance/mine');
const cTasks = r.data[0].tasks;
const idOf = (office) => cTasks.find((t) => t.office === office).id;
const cLib = idOf('LIBRARY');

r = await officer('LIBRARY')('POST', `/clearance/tasks/${cLib}/actions`, { type: 'APPROVE', finding: 'DUE', dueAmount: 150, dueReason: 'Overdue books' });
check('officer records DUE with amount and reason', r.status === 200 && r.data.taskStatus === 'HEAD_PENDING');
r = await head('LIBRARY')('GET', `/clearance/${c.id}`);
check('head viewer after DUE: Reject, Send Back, Edit Request only (no Approve), with a reason',
    JSON.stringify(r.data.viewer.actions) === '["REJECT","SEND_BACK","EDIT_REQUEST"]' && !!r.data.viewer.reason, JSON.stringify(r.data.viewer));
r = await head('LIBRARY')('POST', `/clearance/tasks/${cLib}/actions`, { type: 'APPROVE' });
check('head cannot approve a DUE finding (409)', r.status === 409, JSON.stringify(r));
r = await head('LIBRARY')('POST', `/clearance/tasks/${cLib}/actions`, { type: 'EDIT_REQUEST' });
check('EDIT_REQUEST without a remark is rejected (400)', r.status === 400);
r = await head('LIBRARY')('POST', `/clearance/tasks/${cLib}/actions`, { type: 'EDIT_REQUEST', remark: 'Pay the fine, then resubmit' });
check('head returns it to the student -> EDIT_REQUESTED', r.status === 200 && r.data.clearanceStatus === 'EDIT_REQUESTED', JSON.stringify(r));

r = await s['2022831103']('GET', `/clearance/${c.id}`);
check('student viewer after an edit request: RESUBMIT is offered', r.data.viewer.actions.includes('RESUBMIT'));
r = await s['2022831103']('GET', '/clearance/mine');
const libView = r.data[0].tasks.find((t) => t.office === 'LIBRARY');
check('student sees the due amount, reason and head remark',
    libView.dueAmount === 150 && libView.dueReason === 'Overdue books' && libView.headRemark === 'Pay the fine, then resubmit', JSON.stringify(libView));
r = await officer('LIBRARY')('POST', `/clearance/tasks/${cLib}/actions`, { type: 'APPROVE', finding: 'NO_DUE' });
check('officer cannot act on an EDIT_REQUESTED task (409)', r.status === 409);

r = await officer('PROVOST_HALL')('POST', `/clearance/tasks/${idOf('PROVOST_HALL')}/actions`, { type: 'APPROVE', finding: 'NO_DUE' });
check('other offices keep working while one task is returned', r.status === 200, JSON.stringify(r));

r = await s['2022831104']('PATCH', `/clearance/${c.id}`, {});
check("another student cannot resubmit C's application (404)", r.status === 404);
r = await s['2022831103']('PATCH', `/clearance/${c.id}`, { remark: 'Fine paid' });
check('student resubmits -> application IN_PROGRESS', r.status === 200 && r.data.status === 'IN_PROGRESS', JSON.stringify(r));
r = await s['2022831103']('PATCH', `/clearance/${c.id}`, {});
check('resubmit with no pending edit request is rejected (409)', r.status === 409);
r = await s['2022831103']('GET', '/clearance/mine');
const libAfter = r.data[0].tasks.find((t) => t.office === 'LIBRARY');
check('only the returned task reset to PENDING, finding cleared', libAfter.status === 'PENDING' && libAfter.finding === null);
check('the Provost task was left alone', r.data[0].tasks.find((t) => t.office === 'PROVOST_HALL').status === 'HEAD_PENDING');

// Send back
await officerNoDue('LIBRARY', cLib);
r = await head('LIBRARY')('POST', `/clearance/tasks/${cLib}/actions`, { type: 'SEND_BACK' });
check('SEND_BACK without a remark is rejected (400)', r.status === 400);
r = await head('LIBRARY')('POST', `/clearance/tasks/${cLib}/actions`, { type: 'SEND_BACK', remark: 'Check the archive again' });
check('head sends it back to the officer -> SENT_BACK', r.status === 200 && r.data.taskStatus === 'SENT_BACK');
r = await officer('LIBRARY')('GET', '/clearance/queue');
check('SENT_BACK task is back in the officer queue', r.data.some((t) => t.id === cLib && t.status === 'SENT_BACK'));
r = await officerNoDue('LIBRARY', cLib);
check('officer can record the finding again', r.status === 200 && r.data.taskStatus === 'HEAD_PENDING');

// Reject
await officerNoDue('MEDICAL', idOf('MEDICAL'));
r = await head('MEDICAL')('POST', `/clearance/tasks/${idOf('MEDICAL')}/actions`, { type: 'REJECT', remark: 'Fraudulent record' });
check('head rejects -> application REJECTED', r.status === 200 && r.data.clearanceStatus === 'REJECTED', JSON.stringify(r));
r = await officerNoDue('PROCTOR', idOf('PROCTOR'));
check('a REJECTED application accepts no more actions (409)', r.status === 409);
r = await s['2022831103']('POST', '/clearance');
check('after a rejection the student can apply again (201)', r.status === 201, JSON.stringify(r));

// ---------------------------------------------------------------------
console.log('\n[3] Visibility');
// ---------------------------------------------------------------------
r = await s['2022831104']('POST', '/clearance');
const d = r.data;
r = await s['2022831102']('GET', `/clearance/${d.id}`);
check("a student cannot read another student's clearance (404)", r.status === 404);
r = await s['2022831104']('GET', `/clearance/${d.id}`);
check('a student can read their own clearance', r.status === 200 && r.data.timeline.length >= 1);
r = await officer('LIBRARY')('GET', `/clearance/${d.id}`);
check('office staff can read it, but only see their own task in full',
    r.status === 200 && r.data.tasks.find((t) => t.office === 'LIBRARY').finding !== undefined
    && r.data.tasks.find((t) => t.office === 'MEDICAL').finding === undefined);
r = await s['DO-SWE-01']('GET', `/clearance/${d.id}`);
check('department staff cannot read it while phase 2 is locked (404)', r.status === 404);
r = await officer('LIBRARY')('GET', '/clearance/history');
check('officer history lists their own findings (NO_DUE and DUE)',
    r.status === 200 && r.data.some((e) => e.type === 'FINDING_RECORDED' && e.finding === 'DUE') && r.data.some((e) => e.type === 'FINDING_RECORDED' && e.finding === 'NO_DUE'), JSON.stringify(r.data?.slice?.(0, 2)));
check('officer history contains only their own actions', r.data.every((e) => e.type === 'FINDING_RECORDED'));
r = await head('LIBRARY')('GET', '/clearance/history');
check('head history lists their decisions (approve, edit request, send back)',
    ['APPROVE', 'EDIT_REQUEST', 'SEND_BACK'].every((t) => r.data.some((e) => e.type === t)), JSON.stringify(r.data?.map?.((e) => e.type)));
r = await s['2022831104']('GET', '/clearance/history');
check('a student cannot read the staff history (403)', r.status === 403);
r = await officer('PROVOST_HALL')('GET', '/clearance/queue');
check('queue rows carry the student session', r.data.length === 0 || !!r.data[0].student.session);
r = await s['2022831104']('GET', '/clearance/queue');
check('a student cannot open the staff queue (403)', r.status === 403);
r = await s['2022831104']('GET', '/clearance/abc');
check('invalid id returns 400', r.status === 400);

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
