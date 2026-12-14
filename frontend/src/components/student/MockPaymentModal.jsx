import { useEffect, useRef, useState } from 'react';
import { createPaymentAttempt, payPaymentAttempt } from '../../services/paymentApi';

const DEMO = import.meta.env.VITE_DEMO_PAYMENT === 'true';
const METHOD_LABEL = { MFS: 'bKash / MFS', ONLINE_GATEWAY: 'Online gateway' };

const RESULT_TEXT = {
    SUCCESS: 'Payment confirmed.',
    TIMEOUT: 'The payment did not confirm in time. The Exam Office will check it manually.',
    MISMATCH: 'We could not match the payment automatically. The Exam Office will check it manually.',
};

// attemptRequest: what the server needs to price the application.
//   New application: the fee fields (documentType, certificateType, serviceTier, copies, semesterIds)
//   Pay again:       { applicationId }
// onComplete({ attemptId, status, gatewayRef }) runs when the student clicks Continue
// on a SUCCESS / TIMEOUT / MISMATCH result. The parent then submits the application.
export default function MockPaymentModal({ method, attemptRequest, onComplete, onCancel }) {
    const [phase, setPhase] = useState('creating'); // creating | ready | paying | done | failed | error
    const [attempt, setAttempt] = useState(null);
    const [wallet, setWallet] = useState('');
    const [pin, setPin] = useState('');
    const [result, setResult] = useState(null);
    const [message, setMessage] = useState('');
    const started = useRef(false);

    async function start() {
        setPhase('creating');
        setMessage('');
        setPin('');
        try {
            const a = await createPaymentAttempt({ ...attemptRequest, paymentMethod: method });
            setAttempt(a);
            setPhase('ready');
        } catch (err) {
            setMessage(err.message);
            setPhase('error');
        }
    }

    // The ref stops React 18 StrictMode (dev) from creating two attempts.
    useEffect(() => {
        if (started.current) return;
        started.current = true;
        start();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const busy = phase === 'creating' || phase === 'paying';

    useEffect(() => {
        const onKey = (e) => { if (e.key === 'Escape' && !busy) onCancel(); };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [busy, onCancel]);

    async function pay() {
        if (!/^01\d{9}$/.test(wallet)) return setMessage('Enter an 11-digit wallet number starting with 01');
        if (!/^\d{4,6}$/.test(pin)) return setMessage('Enter your 4 to 6 digit PIN');

        setMessage('');
        setPhase('paying');
        try {
            const r = await payPaymentAttempt(attempt.attemptId, { walletNo: wallet, pin });
            setResult(r);
            setPhase(r.status === 'FAILED' ? 'failed' : 'done');
        } catch (err) {
            setMessage(err.message);
            setPhase('error');
        }
    }

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Payment"
        >
            <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-xl">
                <div className="mb-4 flex items-center justify-between">
                    <h2 className="text-lg font-semibold">{METHOD_LABEL[method] ?? 'Payment'}</h2>
                    <span className="rounded bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
                        Demo payment
                    </span>
                </div>

                {phase === 'creating' && <p className="py-6 text-center text-sm text-gray-600">Preparing payment…</p>}

                {(phase === 'ready' || phase === 'paying') && (
                    <div className="space-y-3">
                        <div className="rounded-lg bg-gray-50 p-3 text-center">
                            <p className="text-xs text-gray-500">Amount to pay</p>
                            <p className="text-2xl font-bold">৳{Number(attempt.amount).toLocaleString()}</p>
                        </div>

                        <label className="block text-sm">
                            Wallet number
                            <input
                                className="mt-1 w-full rounded border px-3 py-2"
                                inputMode="numeric"
                                maxLength={11}
                                placeholder="01XXXXXXXXX"
                                value={wallet}
                                onChange={(e) => setWallet(e.target.value.replace(/\D/g, ''))}
                                disabled={phase === 'paying'}
                            />
                        </label>

                        <label className="block text-sm">
                            PIN
                            <input
                                className="mt-1 w-full rounded border px-3 py-2"
                                type="password"
                                inputMode="numeric"
                                maxLength={6}
                                autoComplete="off"
                                value={pin}
                                onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                                disabled={phase === 'paying'}
                            />
                        </label>

                        {DEMO && (
                            <p className="rounded bg-gray-100 p-2 text-xs text-gray-600">
                                Demo PINs: 1234 success, 0000 fail, 9999 timeout, 5555 mismatch.
                            </p>
                        )}
                        {message && <p className="text-sm text-red-600">{message}</p>}

                        <div className="flex gap-2 pt-1">
                            <button
                                type="button"
                                className="flex-1 rounded border px-4 py-2 text-sm disabled:opacity-50"
                                onClick={onCancel}
                                disabled={phase === 'paying'}
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                className="flex-1 rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
                                onClick={pay}
                                disabled={phase === 'paying'}
                            >
                                {phase === 'paying' ? 'Processing…' : 'Pay'}
                            </button>
                        </div>
                    </div>
                )}

                {phase === 'done' && (
                    <div className="space-y-4">
                        <p className="text-sm">{RESULT_TEXT[result.status]}</p>
                        {result.gatewayRef && (
                            <p className="text-xs text-gray-500">Reference: {result.gatewayRef}</p>
                        )}
                        <button
                            type="button"
                            className="w-full rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white"
                            onClick={() => onComplete({
                                attemptId: attempt.attemptId,
                                status: result.status,
                                gatewayRef: result.gatewayRef,
                            })}
                        >
                            Continue
                        </button>
                    </div>
                )}

                {phase === 'failed' && (
                    <div className="space-y-4">
                        <p className="text-sm text-red-600">
                            Payment failed. You were not charged and nothing was submitted.
                        </p>
                        <div className="flex gap-2">
                            <button type="button" className="flex-1 rounded border px-4 py-2 text-sm" onClick={onCancel}>
                                Close
                            </button>
                            <button
                                type="button"
                                className="flex-1 rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white"
                                onClick={start}
                            >
                                Try again
                            </button>
                        </div>
                    </div>
                )}

                {phase === 'error' && (
                    <div className="space-y-4">
                        <p className="text-sm text-red-600">{message}</p>
                        <div className="flex gap-2">
                            <button type="button" className="flex-1 rounded border px-4 py-2 text-sm" onClick={onCancel}>
                                Close
                            </button>
                            <button
                                type="button"
                                className="flex-1 rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white"
                                onClick={start}
                            >
                                Start again
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}