import React, { useState, useEffect, useRef } from 'react';
import { Database, Trash2, MessagesSquare, BookOpen, AlertTriangle, Activity, User, ShieldCheck, Download, Upload, Eye, EyeOff, FileText } from 'lucide-react';
import { store } from '../../store';
import { db } from '../../store/db';
import { format } from 'date-fns';
import { Toast, ToastType } from '../../components/ui/Feedback';

export default function DataDashboard() {
  const [data, setData] = useState({
    profile: null as any,
    chats: [] as any[],
    diaries: [] as any[],
    alerts: [] as any[],
    students: [] as any[],
    notes: [] as any[],
  });
  const [activeTab, setActiveTab] = useState<'overview'|'chats'|'diaries'|'notes'>('overview');
  const [confirmClear, setConfirmClear] = useState(false);
  const [isMasked, setIsMasked] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [toast, setToast] = useState<{msg: string, type: ToastType} | null>(null);

  const loadData = () => {
    let rawStudents = db.getStudents();
    let rawChats = db.getChats();
    let rawDiaries = db.getDiaries();
    let rawAlerts = db.getAlerts();
    let rawNotes = db.getNotes();

    if (isMasked) {
      rawStudents = rawStudents.map(s => ({...s, name: `${s.name[0]}**`, studentId: `${s.studentId.substring(0,3)}***`}));
      rawChats = rawChats.map(c => ({...c, text: c.role === 'user' ? '*** (脱敏隐藏)' : c.text}));
      rawDiaries = rawDiaries.map(d => ({...d, content: '*** (脱敏隐藏)'}));
      rawAlerts = rawAlerts.map(a => ({...a, studentName: `${a.studentName[0]}**`}));
      rawNotes = rawNotes.map(n => ({...n, content: '*** (脱敏隐藏)'}));
    }

    setData({
      profile: store.get('student_profile'),
      chats: rawChats,
      diaries: rawDiaries,
      alerts: rawAlerts,
      students: rawStudents,
      notes: rawNotes
    });
  };

  useEffect(() => {
    loadData();
  }, [isMasked]);

  const handleClearAll = () => {
    if (isMasked) {
      setToast({ msg: "脱敏模式下禁止格式化数据库", type: 'error' });
      return;
    }
    const auth = store.get('superadmin_auth');
    localStorage.clear();
    if(auth) store.set('superadmin_auth', true);
    loadData();
    setConfirmClear(false);
    setToast({ msg: "系统数据库已格式化", type: 'success' });
  };

  const handleExport = () => {
    const jsonStr = isMasked ? JSON.stringify(data, null, 2) : db.exportData();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `qingkong_backup_${format(new Date(), 'yyyyMMdd_HHmmss')}${isMasked ? '_masked' : ''}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (isMasked) {
      setToast({ msg: "脱敏模式下禁止导入数据", type: 'error' });
      if(fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const str = event.target?.result as string;
        if (db.importData(str)) {
          setToast({ msg: '数据恢复成功', type: 'success' });
          loadData();
        } else {
          setToast({ msg: '导入失败，JSON格式不正确', type: 'error' });
        }
      } catch (err) {
        setToast({ msg: '读取文件时出错', type: 'error' });
      }
      if(fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsText(file);
  };

  return (
    <div className="flex h-screen w-screen bg-bg-body text-text-main font-sans">
      {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
      {/* Sidebar */}
      <aside className="w-64 bg-bg-card border-r border-border flex flex-col">
        <div className="p-6">
          <div className="inline-flex items-center gap-2 text-[10px] font-bold tracking-widest text-[#9333EA] uppercase mb-4 border border-[#E9D5FF] bg-[#F3E8FF] px-2 py-1 rounded">
            系统管理端
          </div>
          <h1 className="text-xl font-bold flex items-center gap-2">
            <Database className="w-6 h-6 text-[#9333EA]" />
            系统管理中心
          </h1>
        </div>
        <nav className="flex-1 px-4 space-y-1 mt-2">
          <button onClick={() => setActiveTab('overview')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors text-sm font-semibold ${activeTab === 'overview' ? 'bg-[#F3E8FF] text-[#9333EA]' : 'text-text-muted hover:bg-bg-body'}`}>
            <Activity className="w-5 h-5" /> 数据总览
          </button>
          <button onClick={() => setActiveTab('chats')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors text-sm font-semibold ${activeTab === 'chats' ? 'bg-[#F3E8FF] text-[#9333EA]' : 'text-text-muted hover:bg-bg-body'}`}>
            <MessagesSquare className="w-5 h-5" /> 对话记录
          </button>
          <button onClick={() => setActiveTab('diaries')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors text-sm font-semibold ${activeTab === 'diaries' ? 'bg-[#F3E8FF] text-[#9333EA]' : 'text-text-muted hover:bg-bg-body'}`}>
            <BookOpen className="w-5 h-5" /> 日记记录
          </button>
          <button onClick={() => setActiveTab('notes')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors text-sm font-semibold ${activeTab === 'notes' ? 'bg-[#F3E8FF] text-[#9333EA]' : 'text-text-muted hover:bg-bg-body'}`}>
            <FileText className="w-5 h-5" /> 干预记录
          </button>
        </nav>
        <div className="p-4 border-t border-border">
          <button onClick={() => window.location.href = '/'} className="w-full flex items-center justify-center gap-2 text-sm text-text-muted hover:text-text-main hover:bg-bg-body py-2 rounded-lg transition-colors">
            返回首页
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-y-auto">
        <header className="bg-bg-card border-b border-border px-8 py-5 flex justify-between items-center z-10 sticky top-0">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-success" />
            系统数据
          </h2>
          <div className="flex gap-4 items-center">
            <button
              onClick={() => setIsMasked(!isMasked)}
              className={`flex items-center gap-2 px-3 py-1.5 border rounded-lg text-sm font-semibold transition-colors ${isMasked ? 'bg-[#F3E8FF] text-[#9333EA] border-[#D8B4FE]' : 'bg-bg-body border-border text-text-muted hover:text-text-main'}`}
            >
              {isMasked ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              {isMasked ? '脱敏已开启' : '脱敏查看'}
            </button>
            <div className="h-6 w-[1px] bg-border mx-2"></div>
            <input type="file" accept=".json" className="hidden" ref={fileInputRef} onChange={handleImport} />
            <button onClick={() => fileInputRef.current?.click()} disabled={isMasked} className={`flex items-center gap-1.5 text-sm font-semibold transition-colors ${isMasked?'text-text-muted opacity-50':'text-text-muted hover:text-text-main'}`}>
               <Upload className="w-4 h-4" />导入数据
            </button>
            <button onClick={handleExport} className="flex items-center gap-1.5 text-text-muted hover:text-text-main text-sm font-semibold transition-colors">
               <Download className="w-4 h-4" />导出数据
            </button>
            <div className="h-6 w-[1px] bg-border mx-2"></div>

             {confirmClear ? (
              <div className="flex items-center gap-2 bg-[#FEF2F2] border border-[#FECACA] p-1 rounded-lg">
                <span className="text-xs text-red-600 font-semibold px-2">彻底抹除全部数据？</span>
                <button onClick={handleClearAll} className="bg-red-600 text-white text-xs font-semibold px-3 py-1.5 rounded hover:bg-red-700">确认</button>
                <button onClick={() => setConfirmClear(false)} className="bg-bg-card text-text-main text-xs font-semibold px-3 py-1.5 border border-border rounded hover:bg-bg-body">取消</button>
              </div>
            ) : (
              <button disabled={isMasked} onClick={() => setConfirmClear(true)} className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-sm font-semibold transition-colors ${isMasked?'text-text-muted bg-bg-body border border-border opacity-50':'bg-bg-card border border-border text-red-600 hover:bg-red-50'}`}>
                <Trash2 className="w-4 h-4" />
                重置数据
              </button>
            )}
          </div>
        </header>

        <div className="p-8 max-w-6xl w-full mx-auto">
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                <div className="bg-bg-card border border-border p-5 rounded-xl">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-semibold text-text-muted">学生档案</span>
                    <User className="w-5 h-5 text-[#9333EA]" />
                  </div>
                  <div className="text-3xl font-bold">{data.students.length}</div>
                </div>
                <div className="bg-bg-card border border-border p-5 rounded-xl">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-semibold text-text-muted">对话记录</span>
                    <MessagesSquare className="w-5 h-5 text-primary" />
                  </div>
                  <div className="text-3xl font-bold">{data.chats.filter(c => c.id !== 'init').length}</div>
                </div>
                <div className="bg-bg-card border border-border p-5 rounded-xl">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-semibold text-text-muted">日记记录</span>
                    <BookOpen className="w-5 h-5 text-success" />
                  </div>
                  <div className="text-3xl font-bold">{data.diaries.length}</div>
                </div>
                <div className="bg-bg-card border border-border p-5 rounded-xl">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-semibold text-text-muted">预警事件</span>
                    <AlertTriangle className="w-5 h-5 text-warning" />
                  </div>
                  <div className="text-3xl font-bold">{data.alerts.length}</div>
                </div>
                <div className="bg-bg-card border border-border p-5 rounded-xl">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-semibold text-text-muted">干预记录</span>
                    <FileText className="w-5 h-5 text-[#B91C1C]" />
                  </div>
                  <div className="text-3xl font-bold">{data.notes.length}</div>
                </div>
              </div>

              {/* Data Table Preview */}
              <div className="bg-bg-card border border-border rounded-xl p-6">
                <h3 className="text-base font-semibold mb-4 border-b border-border pb-4">学生档案数据</h3>
                {data.students && data.students.length > 0 ? (
                  <pre className="bg-bg-body p-4 rounded-lg text-sm text-text-muted overflow-auto font-mono">
                    {JSON.stringify(data.students, null, 2)}
                  </pre>
                ) : (
                  <div className="text-sm text-text-muted bg-bg-body p-4 rounded-lg text-center">暂无数据</div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'chats' && (
            <div className="bg-bg-card border border-border rounded-xl p-6">
              <h3 className="text-base font-semibold mb-4 border-b border-border pb-4">对话日志</h3>
              {data.chats.length > 0 ? (
                <div className="space-y-4">
                  {data.chats.map(chat => (
                    <div key={chat.id} className="p-4 bg-bg-body rounded-lg border border-border text-sm">
                      <div className="flex justify-between items-center mb-2">
                        <span className={`font-semibold px-2 py-0.5 rounded text-xs ${chat.role === 'user' ? 'bg-[#DBEAFE] text-primary' : 'bg-[#FEF9C3] text-warning'}`}>
                          {chat.role === 'user' ? '学生' : '系统回复'}
                        </span>
                        <span className="text-text-muted text-xs">{format(chat.timestamp, 'yyyy-MM-dd HH:mm:ss')}</span>
                      </div>
                      <p className="text-text-main whitespace-pre-wrap">{chat.text}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-sm text-text-muted bg-bg-body p-4 rounded-lg text-center">暂无数据</div>
              )}
            </div>
          )}

          {activeTab === 'diaries' && (
            <div className="bg-bg-card border border-border rounded-xl p-6">
              <h3 className="text-base font-semibold mb-4 border-b border-border pb-4">情绪日记解析日志</h3>
              {data.diaries.length > 0 ? (
                <div className="space-y-4">
                  {data.diaries.map(diary => (
                    <div key={diary.id} className="p-4 bg-bg-body rounded-lg border border-border text-sm flex flex-col gap-3">
                      <div className="flex justify-between items-center">
                        <span className="text-text-muted font-mono text-xs">ID: {diary.id}</span>
                        <span className="font-semibold px-2 py-0.5 rounded text-xs bg-[#F3E8FF] text-[#9333EA]">分数: {diary.emotion_score}/10</span>
                      </div>
                      <p className="text-text-main font-medium border-l-2 border-border pl-3">{diary.content}</p>
                      <div className="bg-bg-card p-3 rounded border border-border mt-2">
                        <p className="text-xs text-text-muted mb-1 font-semibold">提取标签：</p>
                        <p className="font-mono text-xs text-primary">{JSON.stringify(diary.stress_keywords)}</p>
                        <p className="mt-2 text-xs text-text-muted mb-1 font-semibold">语义摘要：</p>
                        <p className="text-xs">{diary.summary}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-sm text-text-muted bg-bg-body p-4 rounded-lg text-center">暂无情感图谱相关数据</div>
              )}
            </div>
          )}

          {activeTab === 'notes' && (
            <div className="bg-bg-card border border-border rounded-xl p-6">
              <h3 className="text-base font-semibold mb-4 border-b border-border pb-4">危机干预记录日志</h3>
              {data.notes.length > 0 ? (
                <div className="space-y-4">
                  {data.notes.map(note => (
                    <div key={note.id} className="p-4 bg-bg-body rounded-lg border border-border text-sm flex flex-col gap-3">
                      <div className="flex justify-between items-center">
                        <span className="text-text-muted font-mono text-xs">Student ID: {note.studentId}</span>
                        <span className="text-text-muted font-mono text-xs">{format(note.timestamp, 'yyyy-MM-dd HH:mm:ss')}</span>
                      </div>
                      <p className="text-text-main font-medium border-l-2 border-border pl-3 whitespace-pre-wrap">{note.content}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-sm text-text-muted bg-bg-body p-4 rounded-lg text-center">暂无干预记录数据</div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
