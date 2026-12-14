import client from './api/client';

// axios throws on non-2xx, with the server's message inside err.response.data.
// Convert it to a plain Error so the modal can just show err.message.
async function post(path, body) {
    try {
        const { data } = await client.post(path, body);
        return data;
    } catch (err) {
        throw new Error(err.response?.data?.message ?? 'Network error. Check your connection and try again.');
    }
}

export const createPaymentAttempt = (body) => post('/payments/attempts', body);
export const payPaymentAttempt = (id, body) => post(`/payments/attempts/${id}/pay`, body);