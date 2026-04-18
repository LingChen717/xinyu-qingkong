import { useState, useEffect, useRef } from 'react';
import { Send, Bot, User } from 'lucide-react';
import { chatWithQingkong } from '../../services/ai';
import { store } from '../../store';
import { db, ChatMsg as Message } from '../../store/db';

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const QUICK_REPLIES = ['我今天压力好大', '我有点害怕人际交往', '我最近总是失眠', '我觉得自己什么都做不好'];

  useEffect(() => {
    const profile = store.get('student_profile');
    if (!profile) return;
    const allChats = db.getChats();
    const myChats = allChats.filter(c => c.studentId === profile.studentId);

    if (myChats.length > 0) {
      setMessages(myChats);
    } else {
      setMessages([{
        id: 'init',
        studentId: profile.studentId,
        role: 'model',
        text: '你好，我是晴空。今天过得怎么样？如果你愿意，可以和我说说最近的感受。',
        timestamp: Date.now()
      }]);
    }
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (forcedText?: string) => {
    const textToSend = forcedText || input;
    if (!textToSend.trim() || isLoading) return;

    const profile = store.get('student_profile');
    if (!profile) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      studentId: profile.studentId,
      role: 'user',
      text: textToSend.trim(),
      timestamp: Date.now()
    };

    db.addChat(userMsg);
    setMessages(prev => [...prev, userMsg]);
    if (!forcedText) setInput('');
    setIsLoading(true);

    try {
      const history = messages.map(m => ({
        role: m.role,
        parts: [{ text: m.text }]
      }));

      const response = await chatWithQingkong(history, userMsg.text);

      const modelMsg: Message = {
        id: (Date.now() + 1).toString(),
        studentId: profile.studentId,
        role: 'model',
        text: response.reply,
        timestamp: Date.now()
      };

      db.addChat(modelMsg);
      setMessages(prev => [...prev, modelMsg]);

      if (response.risk_level === 'high' || response.risk_level === 'medium') {
        db.addAlert({
          id: Date.now().toString(),
          timestamp: Date.now(),
          trigger_text: userMsg.text,
          reason: response.risk_reason || 'AI判定存在潜在风险',
          status: 'unread',
          studentName: profile.name,
          studentId: profile.studentId,
          risk_level: response.risk_level as any
        });
      }

      if (response.risk_level === 'high') {
        const crisisMsg: Message = {
          id: (Date.now() + 2).toString(),
          studentId: profile.studentId,
          role: 'model',
          text: '【重要提醒】如果你此刻有伤害自己或他人的打算，请立刻联系身边可信任的人，尽快前往学校心理中心，必要时直接拨打当地 120 或 110。请不要独处。',
          timestamp: Date.now()
        };
        db.addChat(crisisMsg);
        setMessages(prev => [...prev, crisisMsg]);
      }

    } catch (error: any) {
      console.error(error);
      const errorMessage = error instanceof Error ? error.message : '未知网络异常';
      const isConfigError = errorMessage.includes('fetch') ||
                            errorMessage.includes('API') ||
                            errorMessage.includes('401') ||
                            errorMessage.includes('400') ||
                            errorMessage.includes('超时') ||
                            errorMessage.includes('配置');

      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        studentId: profile.studentId,
        role: 'model',
        text: isConfigError
          ? `[系统提示] 模型接口连接失败，请检查 .env.local 中的模型配置。
详细报错: ${errorMessage}`
          : '抱歉，当前服务暂时繁忙，请稍后重试。',
        timestamp: Date.now()
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-bg-body">
      <header className="bg-bg-card border-b border-border px-6 py-4 flex items-center justify-between z-10">
        <div>
          <h2 className="text-base font-semibold text-text-main">心理对话</h2>
          <p className="text-sm text-text-muted">陪伴式心理支持</p>
        </div>
        <div className="flex items-center gap-2 text-xs font-semibold text-primary bg-primary-light px-2 py-1 rounded">
          <Bot className="w-4 h-4" />
          <span>对话中</span>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex gap-4 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 font-bold ${msg.role === 'user' ? 'bg-primary text-white' : 'bg-primary-light text-primary'}`}>
              {msg.role === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
            </div>
            <div className={`max-w-[70%] rounded-xl px-4 py-3 border ${msg.role === 'user' ? 'bg-primary text-white border-primary rounded-tr-none' : 'bg-bg-card text-text-main border-border rounded-tl-none'}`}>
              <p className="whitespace-pre-wrap leading-relaxed text-sm">{msg.text}</p>
            </div>
          </div>
        ))}
        {messages.length === 1 && !isLoading && (
          <div className="flex flex-wrap gap-2 mt-4 ml-12 lg:max-w-[70%]">
            {QUICK_REPLIES.map((qr, i) => (
              <button
                key={i}
                onClick={() => handleSend(qr)}
                className="bg-bg-body text-text-main border border-border text-xs px-3 py-1.5 rounded-full hover:bg-primary-light hover:text-primary hover:border-primary/30 transition-colors shadow-sm"
              >
                {qr}
              </button>
            ))}
          </div>
        )}
        {isLoading && (
          <div className="flex gap-4">
            <div className="w-8 h-8 rounded-full bg-primary-light text-primary flex items-center justify-center shrink-0">
              <Bot className="w-4 h-4" />
            </div>
            <div className="bg-bg-card rounded-xl rounded-tl-none px-4 py-3 border border-border flex gap-1 h-[46px] items-center">
              <div className="w-2 h-2 bg-text-muted rounded-full animate-bounce" />
              <div className="w-2 h-2 bg-text-muted rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
              <div className="w-2 h-2 bg-text-muted rounded-full animate-bounce" style={{ animationDelay: '0.4s' }} />
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="p-4 bg-bg-card border-t border-border">
        <div className="max-w-4xl mx-auto flex gap-3">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder="请输入想交流的内容"
            className="flex-1 bg-bg-body border border-border rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all text-text-main placeholder:text-text-muted"
          />
          <button
            onClick={() => handleSend()}
            disabled={isLoading || !input.trim()}
            className="bg-primary text-white rounded-lg px-4 py-2 flex items-center justify-center hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed shrink-0 font-semibold text-sm"
          >
            <Send className="w-4 h-4 mr-2" />
            发送内容
          </button>
        </div>
      </div>
    </div>
  );
}
