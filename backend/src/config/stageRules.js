// One entry per stage. The engine reads this table and has no per-stage if/else.
//   role           who may act here
//   scope          'DEPARTMENT' = the student's department must match req.user.department_id
//   requiredStatus application.status must be this for any action to work
//   actions        which of the 4 actions are offered here
//   approveTo      stage after APPROVE (null = stay)
//   approveStatus  status after APPROVE (null = unchanged)
//   approveLog     activity type to log for APPROVE (default 'APPROVE')
//   sendBackTo     target of SEND_BACK, decided by the server and never by the client
//   approveRequires  condition for APPROVE: ISSUED_DOCUMENT, VERIFIED or SIGNED
//   approveStamp   who/when to record on the issued document at APPROVE: VERIFIED, SIGNED or COLLECTED
//   resubmitTo     stage the application resumes at after the student corrects it
//                  (default: the stage that asked for the correction)

export const REMARK_REQUIRED = new Set(['REJECT', 'SEND_BACK', 'EDIT_REQUEST']);

export const STAGE_RULES = {
    SCRUTINY_FRONT: {
        role: 'SCRUTINY_OFFICER',
        scope: null,
        requiredStatus: 'IN_PROGRESS',
        actions: ['APPROVE', 'REJECT', 'EDIT_REQUEST'],
        approveTo: 'DEPT_HEAD',
    },
    DEPT_HEAD: {
        role: 'DEPT_HEAD',
        scope: 'DEPARTMENT',
        requiredStatus: 'IN_PROGRESS',
        actions: ['APPROVE', 'REJECT', 'EDIT_REQUEST'],
        approveTo: 'CENTRAL_AUDIT',
    },
    CENTRAL_AUDIT: {
        role: 'SCRUTINY_OFFICER',
        scope: null,
        requiredStatus: 'IN_PROGRESS',
        actions: ['APPROVE', 'REJECT', 'SEND_BACK', 'EDIT_REQUEST'],
        approveTo: 'DOC_GENERATION',
        sendBackTo: 'DEPT_HEAD',
    },
    DOC_GENERATION: {
        role: 'DOC_GENERATION_OFFICER',
        scope: null,
        requiredStatus: 'IN_PROGRESS',
        actions: ['APPROVE', 'REJECT', 'SEND_BACK', 'EDIT_REQUEST'],
        approveTo: 'DOC_VERIFICATION',
        approveRequires: 'ISSUED_DOCUMENT',
        sendBackTo: 'CENTRAL_AUDIT',
    },
    DOC_VERIFICATION: {
        role: 'DOC_VERIFICATION_OFFICER',
        scope: null,
        requiredStatus: 'IN_PROGRESS',
        actions: ['APPROVE', 'REJECT', 'SEND_BACK', 'EDIT_REQUEST'],
        approveTo: 'SIGNING',
        approveStamp: 'VERIFIED',
        resubmitTo: 'DOC_GENERATION',
        sendBackTo: 'DOC_GENERATION',
    },
    SIGNING: {
        role: 'SIGNING_OFFICER',
        scope: null,
        requiredStatus: 'IN_PROGRESS',
        actions: ['APPROVE', 'REJECT', 'SEND_BACK', 'EDIT_REQUEST'],
        approveTo: 'COUNTER_DELIVERY',
        approveStatus: 'READY_FOR_COLLECTION',
        approveRequires: 'VERIFIED',
        approveStamp: 'SIGNED',
        resubmitTo: 'DOC_GENERATION',
        sendBackTo: 'DOC_VERIFICATION',
    },
    COUNTER_DELIVERY: {
        role: 'COUNTER_OFFICER',
        scope: null,
        requiredStatus: 'READY_FOR_COLLECTION',
        actions: ['APPROVE'],                          // APPROVE here means "mark collected"
        approveTo: null,
        approveStatus: 'COLLECTED',
        approveLog: 'COLLECTED',
        approveRequires: 'SIGNED',                     // only a signed document can be handed over
        approveStamp: 'COLLECTED',                     // records who received it, how they were identified, what they surrendered
    },
};

export function getStageRule(stage) {
    return STAGE_RULES[stage] ?? null;
}