// Shared pattern for "Action Required" queues used across staff stages.
// A single returnInfo object on a request answers: where did this come from,
// where should it go next, and has it been dealt with yet. Any stage that
// sends work back (Send Back to a previous stage, or Request Correction to
// the student) writes one of these; any stage that can receive work back
// reads it through isActionRequiredFor().

export function buildReturnInfo({
    type,        // 'sendBack' | 'correctionRequested'
    fromStage,   // stage key that returned it, e.g. 'controller'
    toStage,     // stage key (or 'student') that should act on it next
    reason,
    returnedAt = new Date().toISOString(),
}) {
    return {
        type,
        fromStage,
        toStage,
        reason,
        returnedAt,
        resolved: false,
    }
}

export function isActionRequiredFor(request, stageKey) {
    return Boolean(
        request?.returnInfo &&
        !request.returnInfo.resolved &&
        request.returnInfo.toStage === stageKey,
    )
}

export function resolveReturnInfo(request) {
    if (!request?.returnInfo) return request

    return {
        ...request,
        returnInfo: {
            ...request.returnInfo,
            resolved: true,
        },
    }
}

export function countActionRequired(requests, stageKey) {
    return requests.filter((request) => isActionRequiredFor(request, stageKey)).length
}