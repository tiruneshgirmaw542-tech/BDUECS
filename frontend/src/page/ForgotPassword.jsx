import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, KeyRound, MessageSquareText, Send, UserRound } from 'lucide-react';
import API from '../utils/api.jsx';
import { useApp } from '../context/AppContext.jsx';
import bduLogo from '../assets/bdu-logo.png';

export default function ForgotPassword() {
  const { t, lang } = useApp();
  const translations = t.ui.login;
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [otp, setOtp] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [stage, setStage] = useState('identifier');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const clearFeedback = () => {
    setError('');
    setMessage('');
  };

  const handleRequestOtp = async (event) => {
    event.preventDefault();
    clearFeedback();
    setLoading(true);

    try {
      const { data } = await API.post('/auth/forgot-password', {
        identifier: identifier.trim(),
        language: lang,
      });
      setMessage(data.message || translations.otpRequestReceived);
      setStage('otp');
    } catch (requestError) {
      const code = requestError.response?.data?.code;
      setError(code === 'EMAIL_NOT_CONFIGURED'
        ? translations.emailServiceUnavailable
        : code === 'RATE_LIMITED'
          ? translations.recoveryRateLimited
          : code === 'INVALID_IDENTIFIER'
            ? translations.invalidRecoveryIdentifier
            : translations.passwordRecoveryError);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (event) => {
    event.preventDefault();
    clearFeedback();
    setLoading(true);

    try {
      const { data } = await API.post('/auth/verify-reset-otp', {
        identifier: identifier.trim(),
        otp,
        language: lang,
      });
      setResetToken(data.resetToken);
      setOtp('');
      setMessage(data.message || translations.otpVerified);
      setStage('password');
    } catch (requestError) {
      const code = requestError.response?.data?.code;
      setError(code === 'OTP_INVALID'
        ? translations.invalidOtp
        : code === 'RATE_LIMITED'
          ? translations.recoveryRateLimited
          : translations.passwordRecoveryError);
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (event) => {
    event.preventDefault();
    clearFeedback();
    if (newPassword !== confirmPassword) {
      setError(translations.passwordsDoNotMatch);
      return;
    }

    setLoading(true);
    try {
      await API.post('/auth/reset-password', {
        resetToken,
        newPassword,
        language: lang,
      });
      navigate('/login', { replace: true, state: { passwordResetSuccess: true } });
    } catch (requestError) {
      const code = requestError.response?.data?.code;
      setError(code === 'RESET_GRANT_INVALID'
        ? translations.invalidOtp
        : code === 'PASSWORD_POLICY'
          ? translations.passwordRequirements
          : code === 'RATE_LIMITED'
            ? translations.recoveryRateLimited
            : translations.passwordRecoveryError);
    } finally {
      setLoading(false);
    }
  };

  const restartRecovery = () => {
    setStage('identifier');
    setOtp('');
    setResetToken('');
    setNewPassword('');
    setConfirmPassword('');
    clearFeedback();
  };

  return (
    <main className="flex min-h-[calc(100dvh-5rem)] items-center justify-center bg-slate-100 px-4 py-10">
      <section className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 shadow-xl sm:p-9">
        <header className="mb-7 flex flex-col items-center text-center">
          <img src={bduLogo} alt="" className="mb-4 h-16 w-16 rounded-full border border-slate-200 p-2" />
          <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-slate-500">{t.universityName}</p>
          <h1 className="mt-2 text-2xl font-extrabold text-slate-900">{translations.forgotPasswordTitle}</h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">{translations.forgotPasswordDescription}</p>
        </header>

        {error && <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
        {message && <p role="status" className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{message}</p>}

        {stage === 'identifier' && (
          <form onSubmit={handleRequestOtp} className="space-y-5">
            <label htmlFor="recovery-identifier" className="block text-sm font-bold text-slate-700">
              {translations.recoveryIdentifier}
            </label>
            <div className="relative -mt-3">
              <UserRound size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                id="recovery-identifier"
                type="text"
                autoComplete="username"
                placeholder="Employee ID / username / Gmail"
                required
                maxLength={100}
                value={identifier}
                onChange={(event) => setIdentifier(event.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 py-3.5 pl-11 pr-4 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3.5 text-sm font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Send size={16} aria-hidden="true" />
              {loading ? translations.sendingOtp : translations.requestOtp}
            </button>
          </form>
        )}

        {stage === 'otp' && (
          <form onSubmit={handleVerifyOtp} className="space-y-5">
            <label htmlFor="recovery-otp" className="block text-sm font-bold text-slate-700">
              {translations.otpLabel}
            </label>
            <div className="relative -mt-3">
              <MessageSquareText size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                id="recovery-otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                required
                value={otp}
                onChange={(event) => setOtp(event.target.value.replace(/\D/g, '').slice(0, 6))}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 py-3.5 pl-11 pr-4 text-sm tracking-[0.35em] text-slate-900 outline-none focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100"
              />
            </div>
            <button
              type="submit"
              disabled={loading || otp.length !== 6}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3.5 text-sm font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <KeyRound size={16} aria-hidden="true" />
              {loading ? translations.verifyingOtp : translations.verifyOtp}
            </button>
            <button type="button" onClick={restartRecovery} className="w-full text-sm font-semibold text-blue-700 hover:text-blue-800">
              {translations.changeRecoveryIdentifier}
            </button>
          </form>
        )}

        {stage === 'password' && (
          <form onSubmit={handleResetPassword} className="space-y-5">
            <label htmlFor="new-password" className="block text-sm font-bold text-slate-700">
              {translations.newPassword}
            </label>
            <div className="relative -mt-3">
              <KeyRound size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                id="new-password"
                type="password"
                autoComplete="new-password"
                minLength={8}
                maxLength={128}
                required
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 py-3.5 pl-11 pr-4 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100"
              />
            </div>
            <label htmlFor="confirm-new-password" className="block text-sm font-bold text-slate-700">
              {translations.confirmNewPassword}
            </label>
            <input
              id="confirm-new-password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              maxLength={128}
              required
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3.5 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100"
            />
            <p className="text-xs leading-5 text-slate-500">{translations.passwordRequirements}</p>
            <button
              type="submit"
              disabled={loading || !resetToken}
              className="w-full rounded-xl bg-blue-600 px-4 py-3.5 text-sm font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? translations.resettingPassword : translations.resetPassword}
            </button>
          </form>
        )}

        <Link to="/login" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-blue-700 hover:text-blue-800">
          <ArrowLeft size={16} aria-hidden="true" />
          {translations.backToLogin}
        </Link>
      </section>
    </main>
  );
}
