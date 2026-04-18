// StudentManager.tsx
import { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { Search, UserSquare, Download, Trash2, ChevronRight, FileText, Send, User, Calendar, BookOpen, MessageSquare } from 'lucide-react';
import { db, Student, ChatMsg, Diary, CounselorNote } from '../../store/db';
import { ConfirmModal, Toast, ToastType } from '../../components/ui/Feedback';

export default function StudentManager({ isMasked }: { isMasked?: boolean }) {
  const [students, setStudents] = useState<Student[]>([]);
  const [search, setSearch] = useState('');
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [chats, setChats] = useState<ChatMsg[]>([]);
  const [diaries, setDiaries] = useState<Diary[]>([]);
  const [notes, setNotes] = useState<CounselorNote[]>([]);
  const [newNote, setNewNote] = useState('');
  const [studentToDelete, setStudentToDelete] = useState<string | null>(null);
  const [toast, setToast] = useState<{msg: string, type: ToastType} | null>(null);

  const loadData = () => {
    setStudents(db.getStudents().sort((a, b) => b.createdAt - a.createdAt));
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSelectStudent = (student: Student) => {
    setSelectedStudent(student);
    const allChats = db.getChats();
    const allDiaries = db.getDiaries();
    const allNotes = db.getNotes();
    setChats(allChats.filter(c => c.studentId === student.studentId).sort((a,b) => a.timestamp - b.timestamp));
    setDiaries(allDiaries.filter(d => d.studentId === student.studentId).sort((a,b) => b.timestamp - a.timestamp));
    setNotes(allNotes.filter(n => n.studentId === student.studentId).sort((a,b) => b.timestamp - a.timestamp));
  };

  const handleAddNote = () => {
    if (!newNote.trim() || !selectedStudent) return;
    const allNotes = db.getNotes();
    const note: CounselorNote = {
      id: Date.now().toString(),
      studentId: selectedStudent.studentId,
      timestamp: Date.now(),
      content: newNote.trim(),
    };
    const updated = [note, ...allNotes];
    db.setNotes(updated);
    setNotes([note, ...notes]);
    setNewNote('');
  };

  const handleExportSingle = (student: Student) => {
    let exportStudent = { ...student };
    let exportChats = db.getChats().filter(c => c.studentId === student.studentId);
    let exportDiaries = db.getDiaries().filter(d => d.studentId === student.studentId);
    let exportNotes = db.getNotes().filter(n => n.studentId === student.studentId);

    if (isMasked) {
      exportStudent = { 
        ...exportStudent, 
        name: `${exportStudent.name[0]}**`, 
        studentId: `${exportStudent.studentId.substring(0, 3)}***` 
      };
      exportChats = exportChats.map(c => ({ 
        ...c, 
        text: c.role === 'user' ? '*** (脱敏隐藏)' : c.text 
      }));
      exportDiaries = exportDiaries.map(d => ({ 
        ...d, 
        content: '*** (脱敏隐藏)' 
      }));
      exportNotes = exportNotes.map(n => ({ 
        ...n, 
        content: '*** (脱敏隐藏)' 
      }));
    }

    const data = {
      student: exportStudent,
      chats: exportChats,
      diaries: exportDiaries,
      notes: exportNotes,
      exportTime: new Date().toISOString()
    };
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `student_export_${exportStudent.studentId}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDelete = (studentId: string) => {
    setStudentToDelete(studentId);
  };

  const executeDelete = () => {
    if (!studentToDelete) return;
    const studentId = studentToDelete;
    
    const filteredStudents = db.getStudents().filter(s => s.studentId !== studentId);
    db.setStudents(filteredStudents);
    
    const filteredChats = db.getChats().filter(c => c.studentId !== studentId);
    db.setChats(filteredChats);
    
    const filteredDiaries = db.getDiaries().filter(d => d.studentId !== studentId);
    db.setDiaries(filteredDiaries);
    
    const filteredAlerts = db.getAlerts().filter(a => a.studentId !== studentId);
    db.setAlerts(filteredAlerts);

    const filteredNotes = db.getNotes().filter(n => n.studentId !== studentId);
    db.setNotes(filteredNotes);

    if (selectedStudent?.studentId === studentId) {
      setSelectedStudent(null);
    }
    loadData();
    setToast({ msg: '档案记录已彻底清除', type: 'success' });
    setStudentToDelete(null);
  };

  const filtered = students.filter(s => s.name.includes(search) || s.studentId.includes(search));

  const formatName = (name: string, id: string) => {
    if (isMasked) {
      return `${name[0]}** (${id.substring(0, 3)}***)`;
    }
    return `${name} (${id})`;
  };

  return (
    <div className="flex-1 flex overflow-hidden">
      {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
      <ConfirmModal 
        isOpen={!!studentToDelete}
        title="清除敏感档案"
        message="警告：此操作将彻底删除该学生的所有档案、对话记录及您的跟进记录，操作不可逆。是否继续执行？"
        onConfirm={executeDelete}
        onCancel={() => setStudentToDelete(null)}
      />
      {/* Left Sidebar: Student List */}
      <div className="w-[320px] bg-bg-card border-r border-border flex flex-col shrink-0">
        <div className="p-4 border-b border-border">
          <div className="relative">
            <Search className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input 
              type="text"
              placeholder="搜索姓名或学号..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-bg-body border border-border rounded-lg pl-9 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 text-text-main placeholder:text-text-muted"
            />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {filtered.map(student => (
            <button
              key={student.studentId}
              onClick={() => handleSelectStudent(student)}
              className={`w-full text-left p-3 rounded-lg border transition-all ${
                selectedStudent?.studentId === student.studentId 
                ? 'bg-primary-light border-primary/30 shadow-sm' 
                : 'bg-bg-body border-border hover:border-text-muted/30'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                  selectedStudent?.studentId === student.studentId ? 'bg-primary text-white' : 'bg-bg-card text-text-muted border border-border'
                }`}>
                  <UserSquare className="w-4 h-4" />
                </div>
                <div className="overflow-hidden">
                  <h4 className="text-sm font-semibold text-text-main truncate">
                    {formatName(student.name, student.studentId)}
                  </h4>
                  <p className="text-xs text-text-muted truncate">{student.major}</p>
                </div>
              </div>
            </button>
          ))}
          {filtered.length === 0 && (
            <div className="text-center text-text-muted text-sm py-8">未找到相关学生档案</div>
          )}
        </div>
      </div>

      {/* Right Content: Student Details */}
      <div className="flex-1 overflow-y-auto bg-bg-body">
        {selectedStudent ? (
          <div className="p-8 max-w-6xl mx-auto space-y-6 flex flex-col">
            
            {/* Header Card */}
            <div className="bg-bg-card border border-border rounded-xl p-6 shadow-sm flex justify-between items-start">
              <div>
                <h2 className="text-2xl font-bold text-text-main mb-2 tracking-tight">
                  {formatName(selectedStudent.name, selectedStudent.studentId)}
                </h2>
                <div className="flex space-x-6">
                  <span className="text-sm text-text-muted flex items-center gap-1.5"><Calendar className="w-4 h-4" /> 建档于: {format(selectedStudent.createdAt, 'yyyy-MM-dd')}</span>
                  <span className="text-sm text-text-muted flex items-center gap-1.5"><BookOpen className="w-4 h-4" /> {selectedStudent.major}</span>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <button 
                  onClick={() => handleExportSingle(selectedStudent)}
                  className="flex items-center gap-2 px-3 py-2 bg-bg-body border border-border rounded-lg text-sm font-semibold hover:bg-bg-card transition-colors text-text-main"
                >
                  <Download className="w-4 h-4" /> 导出个案报告
                </button>
                <button
                  onClick={() => handleDelete(selectedStudent.studentId)} 
                  className="flex items-center gap-2 px-3 py-2 bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] rounded-lg text-sm font-semibold hover:bg-red-50 transition-colors"
                >
                  <Trash2 className="w-4 h-4" /> 销毁档案
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 flex-1 min-h-0">
              <div className="xl:col-span-2 space-y-6 flex flex-col">
                {/* Diaries List */}
                <div className="bg-bg-card border border-border rounded-xl overflow-hidden flex flex-col h-[350px]">
                  <div className="px-5 py-4 border-b border-border bg-bg-body flex items-center justify-between">
                    <h3 className="font-semibold text-text-main flex items-center gap-2"><BookOpen className="w-4 h-4 text-success" /> 情绪日记解析库</h3>
                    <span className="text-xs bg-bg-card border border-border px-2 py-0.5 rounded">{diaries.length} 篇</span>
                  </div>
                  <div className="flex-1 overflow-y-auto p-5 space-y-4">
                    {diaries.length > 0 ? diaries.map(d => (
                      <div key={d.id} className="p-4 bg-bg-body border border-border rounded-lg">
                        <div className="flex justify-between items-start mb-2">
                          <span className="font-semibold text-xs px-2 py-0.5 bg-[#F3E8FF] text-[#9333EA] rounded">情绪分: {d.emotion_score}/10</span>
                          <span className="text-xs text-text-muted">{format(d.timestamp, 'yyyy-MM-dd HH:mm')}</span>
                        </div>
                        <p className="text-sm text-text-main font-medium mb-3">{isMasked ? '[已挂载保护系统，正文脱敏]' : d.content}</p>
                        <div className="bg-bg-card border border-border p-3 rounded text-xs space-y-2 text-text-main">
                          <p><span className="font-semibold text-text-muted">AI结构摘要:</span> {d.summary}</p>
                        </div>
                      </div>
                    )) : <div className="text-sm text-text-muted text-center py-4">无相关记录</div>}
                  </div>
                </div>

                {/* AI Chat History */}
                <div className="bg-bg-card border border-border rounded-xl overflow-hidden flex flex-col h-[350px]">
                  <div className="px-5 py-4 border-b border-border bg-bg-body flex items-center justify-between">
                    <h3 className="font-semibold text-text-main flex items-center gap-2"><MessageSquare className="w-4 h-4 text-primary" /> AI 陪伴语料</h3>
                    <span className="text-xs bg-bg-card border border-border px-2 py-0.5 rounded">{chats.length} 条</span>
                  </div>
                  <div className="flex-1 overflow-y-auto p-5 space-y-4">
                    {chats.length > 0 ? chats.map(msg => (
                      <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[80%] rounded-lg px-4 py-2 text-sm ${msg.role === 'user' ? 'bg-primary text-white' : 'bg-bg-card text-text-main border border-border'}`}>
                          {isMasked && msg.role === 'user' ? '[受系统保护屏蔽]' : msg.text}
                        </div>
                      </div>
                    )) : <div className="text-sm text-text-muted text-center py-10">无相关记录</div>}
                  </div>
                </div>
              </div>

              {/* Counselor Interventions Notes */}
              <div className="bg-bg-card border border-border rounded-xl flex flex-col h-[724px]">
                <div className="px-5 py-4 border-b border-border bg-bg-body">
                  <h3 className="font-semibold text-text-main flex items-center justify-between">
                    <span className="flex items-center gap-2"><FileText className="w-4 h-4 text-warning" /> 干预记录(电子签批)</span>
                    <span className="text-xs bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA] px-2 py-0.5 rounded">机密档案</span>
                  </h3>
                </div>
                
                <div className="flex-1 overflow-y-auto p-5 space-y-4">
                  {notes.length > 0 ? notes.map(n => (
                    <div key={n.id} className="bg-bg-body border border-border rounded-lg p-4">
                      <div className="flex justify-between items-center mb-2 pb-2 border-b border-border">
                        <span className="text-xs font-semibold text-primary">辅导员</span>
                        <span className="text-xs text-text-muted">{format(n.timestamp, 'MM/dd HH:mm')}</span>
                      </div>
                      <p className="text-sm text-text-main whitespace-pre-wrap leading-relaxed">{n.content}</p>
                    </div>
                  )) : (
                    <div className="text-center text-text-muted text-sm py-8 bg-bg-body border border-border rounded-lg">系统内暂无干预记录</div>
                  )}
                </div>

                <div className="p-5 border-t border-border bg-bg-body">
                  <textarea 
                    value={newNote}
                    onChange={(e) => setNewNote(e.target.value)}
                    placeholder="输入本次谈话纪要、回访情况或危机干预措施..."
                    className="w-full h-28 bg-bg-card border border-border rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 text-text-main resize-none mb-3"
                  />
                  <button 
                    onClick={handleAddNote}
                    disabled={!newNote.trim()}
                    className="w-full bg-primary text-white rounded-lg px-4 py-2.5 flex items-center justify-center text-sm font-semibold hover:opacity-90 transition-opacity disabled:opacity-50"
                  >
                    <Send className="w-4 h-4 mr-2" />
                    落款并存档
                  </button>
                </div>
              </div>
            </div>

          </div>
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-text-muted">
            <UserSquare className="w-16 h-16 mb-4 opacity-20" />
            <p className="text-sm font-medium">请在左侧侧边栏点选特定学生</p>
            <p className="text-xs mt-2">解锁多维心理档案库及高危干预授权</p>
          </div>
        )}
      </div>
    </div>
  );
}
