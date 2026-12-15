import { useEffect, useRef, useState } from 'react';
import {
  Bot,
  Check,
  CircleHelp,
  LoaderCircle,
  MessageCircle,
  RotateCcw,
  Send,
  Sparkles,
  UserRound,
  X,
} from 'lucide-react';
import API from '../utils/api.jsx';
import bduLogo from '../assets/bdu-logo.png';
import { useApp } from '../context/AppContext.jsx';
import { useAuth } from '../context/authContext.jsx';

const renderAnswer = (answer) => answer.split('\n').map((line, index) => {
  const trimmedLine = line.trim();
  const bullet = trimmedLine.match(/^(?:[-*•]|\d+[.)])\s+(.+)$/);
  if (bullet) {
    return (
      <div key={`${index}-${trimmedLine}`} className="flex gap-2 pl-1">
        <span className="text-blue-600" aria-hidden="true">•</span>
        <span>{bullet[1]}</span>
      </div>
    );
  }
  if (!trimmedLine) return <div key={`space-${index}`} className="h-2" aria-hidden="true" />;
  return <p key={`${index}-${trimmedLine}`}>{trimmedLine.replace(/^#{1,3}\s+/, '')}</p>;
});

const getSourceLabel = (source, language) => {
  if (language === 'am') {
    if (source === 'AI answer') return 'የሰው ሰራሽ ብልህነት መልስ';
    if (source === 'System answer') return 'የስርዓት መልስ';
  }
  return source;
};

export default function AssistantChat() {
  const { lang, t } = useApp();
  const { user } = useAuth();
  const chat = t.ui.chat;
  const [isOpen, setIsOpen] = useState(false);
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState(() => [{ role: 'assistant', content: chat.welcome }]);
  const [isSending, setIsSending] = useState(false);
  const [isConfigured, setIsConfigured] = useState(null);
  const [serviceError, setServiceError] = useState('');
  const messagesContainerRef = useRef(null);
  const inputRef = useRef(null);
  const messageIdRef = useRef(0);

  useEffect(() => {
    setMessages((current) => (
      current.length === 1 && current[0].role === 'assistant'
        ? [{ role: 'assistant', content: chat.welcome }]
        : current
    ));
  }, [chat.welcome]);

  useEffect(() => {
    if (!user?._id) return undefined;
    let active = true;
    API.get('/assistant/dashboard/history')
      .then(({ data }) => {
        if (!active || !Array.isArray(data.messages)) return;
        setMessages(data.messages.length
          ? data.messages
          : [{ role: 'assistant', content: chat.welcome }]);
      })
      .catch((error) => {
        if (active) {
          setServiceError(error.response?.data?.error || chat.errors.connectionFailed);
        }
      });
    return () => {
      active = false;
    };
  }, [user?._id, chat.welcome, chat.errors.connectionFailed]);

  useEffect(() => {
    API.get('/assistant/status', { timeout: 8000 })
      .then(({ data }) => {
        setIsConfigured(Boolean(data.configured));
        if (!data.databaseConnected) setServiceError(chat.errors.databaseUnavailable);
      })
      .catch(() => {
        setServiceError(chat.errors.connectionFailed);
      });
  }, [chat.errors.connectionFailed, chat.errors.databaseUnavailable]);

  useEffect(() => {
    const container = messagesContainerRef.current;
    if (container) container.scrollTo({ top: container.scrollHeight, behavior: 'smooth' });
  }, [messages, isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    inputRef.current?.focus({ preventScroll: true });
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [isOpen]);

  const sendQuestion = async (questionText) => {
    const submittedQuestion = questionText.trim();
    if (!submittedQuestion || isSending) return;

    const conversationHistory = messages
      .filter((message) => !message.isError && !message.isPending)
      .slice(-12)
      .map(({ role, content }) => ({ role, content }));
    const responseId = `assistant-response-${messageIdRef.current++}`;

    setQuestion('');
    setMessages((current) => [
      ...current,
      { role: 'user', content: submittedQuestion },
      { id: responseId, role: 'assistant', content: '', question: submittedQuestion, isPending: true },
    ]);
    setIsSending(true);

    try {
      const { data } = await API.post(
        user?._id ? '/assistant/dashboard/ask' : '/assistant/ask',
        user?._id
          ? { question: submittedQuestion, language: lang }
          : { question: submittedQuestion, history: conversationHistory, language: lang },
        { timeout: 30000 },
      );
      if (!data.success || typeof data.answer !== 'string' || !data.answer.trim()) {
        throw new Error(chat.errors.invalidAnswer);
      }
      setMessages((current) => current.map((message) => (
        message.id === responseId
          ? {
              ...message,
              content: data.answer.trim(),
              source: data.source === 'ai' ? 'AI answer' : 'System answer',
              isPending: false,
            }
          : message
      )));
    } catch (error) {
      const errorCode = error.response?.data?.code;
      const status = error.response?.status;
      const message = lang === 'am'
        ? errorCode === 'AI_NOT_CONFIGURED'
          ? chat.errors.notConfigured
          : !error.response
            ? chat.errors.connectionFailed
            : status === 400
              ? chat.errors.invalidRequest
              : status >= 500
                ? chat.errors.assistantUnavailable
                : error.response?.data?.error || chat.errors.assistantUnavailable
        : error.response?.data?.error || error.message || chat.errors.assistantUnavailable;
      setMessages((current) => current.map((item) => (
        item.id === responseId
          ? { ...item, content: message, isError: true, isPending: false }
          : item
      )));
    } finally {
      setIsSending(false);
      inputRef.current?.focus({ preventScroll: true });
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const submittedQuestion = question.trim();
    if (!submittedQuestion || isSending) return;
    setQuestion('');
    void sendQuestion(submittedQuestion);
  };

  const startNewChat = async () => {
    if (user?._id) {
      try {
        await API.delete('/assistant/dashboard/history');
      } catch (error) {
        setServiceError(error.response?.data?.error || chat.errors.connectionFailed);
        return;
      }
    }
    setServiceError('');
    setMessages([{ role: 'assistant', content: chat.welcome }]);
    setQuestion('');
  };

  return (
    <div className="fixed bottom-5 right-5 z-[80] flex flex-col items-end gap-3">
      {isOpen && (
        <section
          aria-label="BDU assistant chat"
          style={{
            height: 'min(38rem, calc(100dvh - 6rem))',
            width: 'min(24rem, calc(100vw - 2rem))',
          }}
          className="flex min-h-0 w-96 max-w-full flex-col overflow-hidden rounded-3xl border border-white/80 bg-white text-slate-800 shadow-[0_24px_70px_rgba(0,20,50,0.3)]"
        >
          <header className="border-b border-slate-100 bg-white px-5 pb-4 pt-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white p-1.5 shadow-sm">
                  <img src={bduLogo} alt="Bahir Dar University logo" className="h-full w-full object-contain" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-slate-500">
                    BAHIR DAR UNIVERSITY
                  </p>
                  <h2 className="truncate text-base font-extrabold text-slate-900">{chat.title}</h2>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={startNewChat}
                  aria-label={chat.newChat}
                  title={chat.newChat}
                  className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 hover:text-blue-800"
                >
                  <RotateCcw size={17} />
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Close chat"
                  className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 hover:text-blue-800"
                >
                  <X size={19} />
                </button>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-800">
                <Sparkles size={13} aria-hidden="true" />
                {chat.askAnything}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                  isConfigured ? 'text-emerald-700' : isConfigured === false ? 'text-amber-700' : 'text-slate-500'
                }`}
                role="status"
              >
                {isConfigured
                  ? <Check size={14} aria-hidden="true" />
                  : <span className={`h-2 w-2 rounded-full bg-current ${isConfigured === null ? 'animate-pulse' : ''}`} aria-hidden="true" />}
                {isConfigured ? chat.aiConfigured : isConfigured === false ? chat.systemHelpReady : chat.connecting}
              </span>
            </div>
          </header>

          <div ref={messagesContainerRef} className="min-h-0 flex-1 space-y-4 overflow-y-auto bg-slate-50 px-4 py-5" aria-live="polite">
            {messages.map((message, index) => {
              const isUser = message.role === 'user';
              return (
                <div key={message.id || `${message.role}-${index}`} className={`flex gap-2.5 ${isUser ? 'justify-end' : 'justify-start'}`}>
                  {!isUser && (
                    <span className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-800">
                      <Bot size={17} aria-hidden="true" />
                    </span>
                  )}
                  <div
                    className={`max-w-[84%] min-w-0 rounded-2xl px-3.5 py-3 text-sm leading-6 ${
                      isUser
                        ? 'rounded-br-md bg-blue-700 text-white shadow-sm'
                        : message.isError
                          ? 'rounded-bl-md border border-red-200 bg-red-50 text-red-800'
                          : 'rounded-bl-md border border-slate-200 bg-white text-slate-800 shadow-sm'
                    }`}
                  >
                    {message.isPending ? (
                      <p className="flex items-center gap-2 text-slate-500" role="status">
                        <LoaderCircle size={15} className="animate-spin" />
                        {chat.thinking}
                      </p>
                    ) : (
                      <div className="space-y-1 whitespace-pre-wrap break-words">{renderAnswer(message.content)}</div>
                    )}
                    {message.source && (
                      <p className={`mt-1.5 text-[10px] ${isUser ? 'text-blue-100' : 'text-slate-400'}`}>
                        {getSourceLabel(message.source, lang)}
                      </p>
                    )}
                    {message.isError && message.question && (
                      <button
                        type="button"
                        disabled={isSending}
                        onClick={() => void sendQuestion(message.question)}
                        className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-2.5 py-1 text-xs font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-50"
                      >
                        <RotateCcw size={12} aria-hidden="true" />
                        {chat.tryAgain}
                      </button>
                    )}
                  </div>
                  {isUser && (
                    <span className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-200 text-slate-700">
                      <UserRound size={16} aria-hidden="true" />
                    </span>
                  )}
                </div>
              );
            })}

            {messages.length === 1 && (
              <div className="ml-10 space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">{chat.tryAsking}</p>
                {chat.suggestedQuestions.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => setQuestion(suggestion)}
                    className="block w-full rounded-xl border border-blue-100 bg-white px-3 py-2 text-left text-xs font-medium text-blue-800 transition hover:border-blue-300 hover:bg-blue-50"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            )}

            {isConfigured === false && messages.length === 1 && (
              <div className="ml-10 flex gap-2 rounded-xl border border-blue-100 bg-blue-50 p-3 text-xs leading-5 text-blue-900">
                <CircleHelp size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                <span>{chat.limitedHelp}</span>
              </div>
            )}

            {serviceError && (
              <div className="ml-10 rounded-xl border border-red-200 bg-red-50 p-3 text-xs leading-5 text-red-800" role="alert">
                {serviceError}
              </div>
            )}

          </div>

          <form onSubmit={handleSubmit} className="border-t border-slate-100 bg-white p-4">
            <label className="sr-only" htmlFor="assistant-question">{chat.questionLabel}</label>
            <div className="flex items-end gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-2 transition focus-within:border-blue-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-blue-100">
              <textarea
                ref={inputRef}
                id="assistant-question"
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault();
                    event.currentTarget.form?.requestSubmit();
                  }
                }}
                maxLength={2000}
                rows={1}
                placeholder={chat.questionPlaceholder}
                className="max-h-28 min-h-10 min-w-0 flex-1 resize-y bg-transparent px-2 py-2 text-sm text-slate-900 outline-none placeholder:text-slate-400"
              />
              <button
                type="submit"
                disabled={!question.trim() || isSending}
                aria-label={chat.sendQuestion}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-md shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Send size={17} />
              </button>
            </div>
            <p className="mt-2 text-center text-[10px] text-slate-400">
              {chat.answerSource}
            </p>
          </form>
        </section>
      )}

      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-label={isOpen ? 'Close assistant chat' : 'Open assistant chat'}
        aria-expanded={isOpen}
        className="flex h-14 w-14 items-center justify-center rounded-full bg-blue-700 text-white shadow-[0_8px_24px_rgba(29,78,216,0.45)] transition hover:scale-105 hover:bg-blue-800 focus:outline-none focus:ring-4 focus:ring-blue-300"
      >
        {isOpen ? <X size={23} /> : <MessageCircle size={24} />}
      </button>
    </div>
  );
}
