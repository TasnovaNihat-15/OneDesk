import { STAGE_NAME } from '../../services/documentApplications.js'
import { label } from '../../utils/applicationLabels.js'

const stageName = (stage) => STAGE_NAME[stage] ?? label(stage)

function Note({ title, children }) {
    return (
        <div className="mt-5 rounded-xl border border-[#F0D9A8] bg-[#FFF8EA] px-4 py-3">
            <p className="text-xs font-black uppercase tracking-wide text-[#8A6416]">{title}</p>
            <p className="mt-1 text-sm text-[#6B4E10]">{children}</p>
        </div>
    )
}

export default function StageNotes({ request }) {
    const stage = request.currentStage
    const log = request.timeline
    const last = log.at(-1)

    const returned = last?.type === 'SEND_BACK' && last.toStage === stage
    const resubmitted = last?.type === 'RESUBMIT'
    const forwarded = last?.type === 'APPROVE' && last.toStage === stage && last.remark

    // Earlier return or correction request made from this same stage.
    const ownReturn = [...log]
        .reverse()
        .find((l) => (l.type === 'SEND_BACK' || l.type === 'EDIT_REQUEST') && l.fromStage === stage)

    return (
        <>
            {returned && (
                <Note title={`Returned from ${stageName(last.fromStage)}`}>{last.remark}</Note>
            )}

            {resubmitted && (
                <Note title="Student resubmitted">{last.remark || 'No note.'}</Note>
            )}

            {forwarded && (
                <Note title={`Note from ${stageName(last.fromStage)}`}>{last.remark}</Note>
            )}

            {ownReturn && !returned && (
                <Note
                    title={
                        ownReturn.type === 'SEND_BACK'
                            ? 'Previously sent back from this stage'
                            : 'Previously requested correction'
                    }
                >
                    {ownReturn.remark}
                </Note>
            )}
        </>
    )
}