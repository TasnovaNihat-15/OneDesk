// Phase 1: the six central offices, in display order. They work in parallel, for every student.
export const PHASE1_OFFICES = [
    'LIBRARY',
    'PROVOST_HALL',
    'STUDENT_WELFARE',
    'TREASURER',
    'MEDICAL',
    'PROCTOR',
];

// Every student goes through all six central offices. A hall seat is allotted to every
// student, so the Provost / Hall office applies to non-residential students too.

// Who works a task, and how their scope is checked (always from req.user, never the body):
//   central office task -> user.clearance_office must equal task.office
//   DEPARTMENT task     -> user.department_id must equal the student's department
export const TASK_ROLES = {
    central: { officer: 'CLEARANCE_OFFICER', head: 'CLEARANCE_HEAD' },
    department: { officer: 'DEPT_CLEARANCE_OFFICER', head: 'DEPT_HEAD' },
};

// Task statuses each level works on (the staff queues).
export const OFFICER_QUEUE_STATUSES = ['PENDING', 'SENT_BACK'];
export const HEAD_QUEUE_STATUSES = ['HEAD_PENDING'];

// Actions each level may take. The officer's only action is APPROVE with a
// finding (NO_DUE or DUE), which forwards the task to the head.
export const OFFICER_ACTIONS = ['APPROVE'];
export const HEAD_ACTIONS = ['APPROVE', 'REJECT', 'SEND_BACK', 'EDIT_REQUEST'];

// A remark is mandatory for these actions.
export const REMARK_REQUIRED = new Set(['REJECT', 'SEND_BACK', 'EDIT_REQUEST']);

// Clearance application statuses that count as "active" (one per student).
export const ACTIVE_CLEARANCE_STATUSES = ['IN_PROGRESS', 'EDIT_REQUESTED'];

// ---------------------------------------------------------------------
// Which actions a staff member may take on a task RIGHT NOW. This is the single
// source of truth: the write service enforces it and GET /clearance/:id sends it to
// the frontend (viewer.actions), so the buttons on screen always match the rules.
//
//   OFFICER: only "Due" / "No Due" (APPROVE with a finding). No edit request, no reject.
//   HEAD:    Approve (only for a NO_DUE finding), Reject, Send Back (to the officer),
//            Edit Request (back to the student).
// ---------------------------------------------------------------------
export const DUE_APPROVE_BLOCKED =
    'A task with a DUE finding cannot be approved. Send it back, return it to the student, or reject it.';

// Why nothing can be done, shown to staff when actions is empty.
const WAITING_REASONS = {
    OFFICER: {
        HEAD_PENDING: 'Your finding was forwarded to the Office Head for review.',
        CLEARED: 'This office clearance has been approved by the Office Head.',
        EDIT_REQUESTED: 'This application was returned to the student and is waiting for their correction.',
        REJECTED: 'The Office Head rejected this clearance application.',
    },
    HEAD: {
        PENDING: 'This application will appear for your review after the Clearance Officer records a finding.',
        SENT_BACK: 'You sent this back to the officer. It will return to you after they record a new finding.',
        CLEARED: 'This office clearance has already been approved.',
        EDIT_REQUESTED: 'This application was returned to the student and is waiting for their correction.',
        REJECTED: 'This clearance application was rejected.',
    },
};

export function availableActions(level, task, applicationStatus) {
    if (applicationStatus === 'REJECTED' || applicationStatus === 'CLEARED') {
        return { actions: [], reason: `This clearance application is ${applicationStatus}.` };
    }
    const queue = level === 'OFFICER' ? OFFICER_QUEUE_STATUSES : HEAD_QUEUE_STATUSES;
    if (!queue.includes(task.status)) {
        return {
            actions: [],
            reason: WAITING_REASONS[level]?.[task.status] ?? 'No action is possible right now.',
        };
    }
    if (level === 'OFFICER') return { actions: OFFICER_ACTIONS, reason: '' };
    const actions = task.finding === 'DUE' ? HEAD_ACTIONS.filter((a) => a !== 'APPROVE') : HEAD_ACTIONS;
    return { actions, reason: task.finding === 'DUE' ? DUE_APPROVE_BLOCKED : '' };
}
