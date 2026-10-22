import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

function ForgotPassword() {
    const [email, setEmail] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        if (!email) {
            setError('Please enter your email address');
            return;
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            setError('Please enter a valid email address');
            return;
        }

        setIsLoading(true);
        try {
            const response = await fetch('https://cancer-research-backend.onrender.com/api/forgot-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email })
            });
            const data = await response.json();

            if (response.ok && data.success) {
                setSuccess(data.message || 'Password reset link has been sent to your email.');
                setEmail('');
            } else {
                setError(data.message || 'Something went wrong. Please try again.');
            }
        } catch (err) {
            setError('Unable to connect to the server. Please try again later.');
        }
        setIsLoading(false);
    };

    return (
        <div className="flex-center" style={{ minHeight: 'calc(100vh - 220px)', padding: '2rem' }}>
            <div className="glass-card" style={{ maxWidth: '500px', width: '100%' }}>
                <div className="text-center mb-4">
                    <h1 style={{ fontSize: '1.75rem', fontWeight: '800', marginBottom: '0.5rem', color: 'var(--text-primary)', letterSpacing: '-0.025em' }}>
                        Reset Password
                    </h1>
                    <p style={{ color: 'var(--text-secondary)', fontWeight: '500' }}>
                        Enter your registered email address and we'll send you a reset link.
                    </p>
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                        <label htmlFor="reset-email" className="form-label">Email Address</label>
                        <input
                            type="email"
                            id="reset-email"
                            className="form-input"
                            placeholder="doctor@cancer-research.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            disabled={isLoading}
                        />
                    </div>

                    {error && (
                        <div className="form-error" style={{ marginBottom: '1rem', padding: '0.75rem', background: 'rgba(239, 68, 68, 0.1)', borderRadius: 'var(--radius-md)', border: '1px solid var(--danger-color)' }}>
                            {error}
                            {error.includes('register first') && (
                                <span
                                    onClick={() => navigate('/registration-form')}
                                    style={{ marginLeft: '0.5rem', color: 'var(--primary-color)', cursor: 'pointer', fontWeight: '600' }}
                                >
                                    Register here
                                </span>
                            )}
                        </div>
                    )}

                    {success && (
                        <div style={{ marginBottom: '1rem', padding: '0.75rem', background: 'rgba(34, 197, 94, 0.1)', borderRadius: 'var(--radius-md)', border: '1px solid #22c55e', color: '#15803d' }}>
                            {success}
                        </div>
                    )}

                    <button
                        type="submit"
                        className="btn btn-primary"
                        style={{ width: '100%' }}
                        disabled={isLoading}
                    >
                        {isLoading ? 'Sending...' : 'Send Reset Link'}
                    </button>
                </form>

                <div className="text-center mt-3">
                    <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                        Remember your password?{' '}
                        <span
                            onClick={() => navigate('/login')}
                            style={{ color: 'var(--primary-color)', cursor: 'pointer', fontWeight: '600' }}
                        >
                            Back to login
                        </span>
                    </p>
                </div>
            </div>
        </div>
    );
}

export default ForgotPassword;