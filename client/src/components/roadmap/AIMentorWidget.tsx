import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bot, Send, X, LoaderCircle } from 'lucide-react';
import { sendAssistantQuery } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export const AIMentorWidget: React.FC = () => {
  const { student } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<Array<{ sender: 'ai' | 'user'; text: string }>>([
    {
      sender: 'ai',
      text: 'Hello! I am your AI Placement Mentor. Select a quick action below or ask any question about your roadmap.',
    },
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isThinking, setIsThinking] = useState(false);

  const askMentor = async (question: string) => {
    const trimmed = question.trim();
    if (!trimmed || isThinking) return;

    const historySnapshot = chatMessages.slice(-6);
    setChatMessages((prev) => [...prev, { sender: 'user', text: trimmed }]);
    setIsThinking(true);

    try {
      const response = await sendAssistantQuery(trimmed, historySnapshot, {
        name: student?.name,
        targetCareer: student?.targetCareer,
        employabilityScore: student?.employabilityScore,
      });

      const reply = response?.success && (response.text || response.answer)
        ? String(response.text || response.answer)
        : (response?.error || 'SkillBridge AI is temporarily unavailable. Check your connection or try again shortly.');

      setChatMessages((prev) => [...prev, { sender: 'ai', text: reply }]);
    } catch {
      setChatMessages((prev) => [
        ...prev,
        { sender: 'ai', text: 'Unable to reach SkillBridge AI right now. Please try again.' },
      ]);
    } finally {
      setIsThinking(false);
    }
  };

  const handleQuickAction = (actionPrompt: string) => {
    setIsOpen(true);
    void askMentor(actionPrompt);
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || isThinking) return;
    const userText = inputValue;
    setInputValue('');
    void askMentor(userText);
  };

  return (
    <>
      <div className="rounded-3xl border border-blue-100 bg-gradient-to-r from-[#0c1e3d] via-[#152a4d] to-[#1e3a8a] p-6 text-white shadow-md relative overflow-hidden">
        <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-blue-400/20 blur-2xl" />

        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-500/30 text-cyan-300 border border-blue-400/30 shadow-inner">
              <Bot className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-base tracking-tight">AI Placement Assistant</h3>
                <span className="px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 text-[10px] font-bold border border-cyan-400/30">
                  Gemini Ready
                </span>
              </div>
              <p className="text-xs text-blue-200 mt-0.5">
                Concept explanations, study planning &amp; technical interview prep grounded in your target role.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => handleQuickAction(`Explain one core concept I should master next for ${student?.targetCareer || 'Software Engineering'}.`)}
              className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-white transition-colors border border-white/15 cursor-pointer"
            >
              Explain Concept
            </button>
            <button
              type="button"
              onClick={() => handleQuickAction(`Ask me one realistic technical interview question for ${student?.targetCareer || 'Software Engineering'}.`)}
              className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-white transition-colors border border-white/15 cursor-pointer"
            >
              Interview Question
            </button>
            <button
              type="button"
              onClick={() => setIsOpen(true)}
              className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-xs font-extrabold text-slate-950 transition-colors shadow-sm cursor-pointer"
            >
              Open AI Chat
            </button>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 40, scale: 0.95 }}
            className="fixed bottom-6 right-6 z-50 w-full max-w-md bg-white rounded-3xl border border-blue-100 shadow-2xl overflow-hidden flex flex-col h-[520px]"
          >
            <div className="bg-[#0c1e3d] text-white p-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Bot className="w-5 h-5 text-cyan-400" />
                <div>
                  <h4 className="font-bold text-sm">SkillBridge AI Mentor</h4>
                  <p className="text-[10px] text-blue-200">Live Assistant ({student?.targetCareer || 'Career Track'})</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1 rounded-full hover:bg-white/10 text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-blue-50/70 p-2.5 border-b border-blue-100 flex gap-1.5 overflow-x-auto text-[11px]">
              <button
                type="button"
                disabled={isThinking}
                onClick={() => handleQuickAction(`Suggest one concrete 45-minute study task for ${student?.targetCareer || 'my target role'} today.`)}
                className="px-2.5 py-1 rounded-lg bg-white border border-blue-200 text-blue-800 font-bold shrink-0 hover:bg-blue-100/50 cursor-pointer disabled:opacity-50"
              >
                Today&apos;s Task
              </button>
              <button
                type="button"
                disabled={isThinking}
                onClick={() => handleQuickAction(`What core topic should I revise next for ${student?.targetCareer || 'technical interviews'}?`)}
                className="px-2.5 py-1 rounded-lg bg-white border border-blue-200 text-blue-800 font-bold shrink-0 hover:bg-blue-100/50 cursor-pointer disabled:opacity-50"
              >
                Revise Topic
              </button>
              <button
                type="button"
                disabled={isThinking}
                onClick={() => handleQuickAction(`What measurable project proof should I build for ${student?.targetCareer || 'Software Engineering'}?`)}
                className="px-2.5 py-1 rounded-lg bg-white border border-blue-200 text-blue-800 font-bold shrink-0 hover:bg-blue-100/50 cursor-pointer disabled:opacity-50"
              >
                Next Project Proof
              </button>
            </div>

            <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-slate-50/40">
              {chatMessages.map((msg, i) => (
                <div
                  key={i}
                  className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[82%] p-3 rounded-2xl text-xs leading-relaxed whitespace-pre-wrap ${
                      msg.sender === 'user'
                        ? 'bg-blue-600 text-white rounded-br-none font-medium'
                        : 'bg-white text-slate-800 border border-blue-100 shadow-2xs rounded-bl-none font-medium'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              ))}
              {isThinking && (
                <div className="flex justify-start">
                  <div className="bg-white text-slate-500 border border-blue-100 px-3 py-2 rounded-2xl rounded-bl-none text-xs inline-flex items-center gap-2">
                    <LoaderCircle className="w-3.5 h-3.5 animate-spin text-blue-600" />
                    <span>Thinking...</span>
                  </div>
                </div>
              )}
            </div>

            <form onSubmit={handleSend} className="p-3 bg-white border-t border-slate-100 flex items-center gap-2">
              <input
                type="text"
                placeholder="Ask AI Mentor anything..."
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                disabled={isThinking}
                className="flex-1 bg-slate-50 text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500 font-medium text-slate-800"
              />
              <button
                type="submit"
                disabled={isThinking || !inputValue.trim()}
                className="p-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold cursor-pointer disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
