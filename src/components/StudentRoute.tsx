import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { store } from '../store';
import { db } from '../store/db';
import { ArrowLeft, User } from 'lucide-react';

export default function StudentRoute() {
  const [profile, setProfile] = useState(store.get('student_profile'));
  const [formData, setFormData] = useState({ name: '', studentId: '', major: '' });
  const [error, setError] = useState('');

  if (profile) {
    return <Outlet />;
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: formData.name.trim(),
      studentId: formData.studentId.trim(),
      major: formData.major.trim(),
    };

    if (!payload.name || !payload.studentId || !payload.major) {
      setError('请完整填写学号、姓名和专业班级');
      return;
    }

    const students = db.getStudents();
    const existing = students.find((s) => s.studentId === payload.studentId);

    if (existing) {
      if (existing.name !== payload.name) {
        setError('该学号已存在，且姓名与历史档案不一致，请核对后再试');
        return;
      }
      store.set('student_profile', existing);
      setProfile(existing);
      return;
    }

    const newStudent = { ...payload, createdAt: Date.now() };
    db.addStudent(newStudent);
    store.set('student_profile', newStudent);
    setProfile(newStudent);
  };

  return (
    <div className="h-screen w-screen flex flex-col items-center justify-center bg-bg-body p-6 relative">
      <button onClick={() => window.location.href = '/'} className="absolute top-6 left-6 flex items-center gap-2 text-text-muted hover:text-text-main text-sm font-semibold transition-colors bg-bg-card border border-border px-4 py-2 rounded-lg">
        <ArrowLeft className="w-4 h-4"/>
        返回首页
      </button>
      <div className="bg-bg-card p-8 rounded-xl border border-border shadow-sm max-w-md w-full">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-full bg-primary-light text-primary flex items-center justify-center shrink-0">
            <User className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-text-main">学生身份核验</h2>
            <p className="text-sm text-text-muted mt-1">完成信息填写后进入系统</p>
          </div>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-text-main mb-1.5">学号</label>
            <input required type="text" value={formData.studentId} onChange={e => { setFormData({...formData, studentId: e.target.value}); setError(''); }} className="w-full bg-bg-body border border-border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 text-text-main" placeholder="请输入学号" />
          </div>
          <div>
            <label className="block text-sm font-semibold text-text-main mb-1.5">真实姓名</label>
            <input required type="text" value={formData.name} onChange={e => { setFormData({...formData, name: e.target.value}); setError(''); }} className="w-full bg-bg-body border border-border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 text-text-main" placeholder="请输入姓名" />
          </div>
          <div>
            <label className="block text-sm font-semibold text-text-main mb-1.5">专业班级</label>
            <input required type="text" value={formData.major} onChange={e => { setFormData({...formData, major: e.target.value}); setError(''); }} className="w-full bg-bg-body border border-border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 text-text-main" placeholder="例如：计算机科学与技术1班" />
          </div>
          {error && <p className="text-xs text-red-500 -mt-1">{error}</p>}
          <button type="submit" className="w-full bg-primary text-white font-semibold rounded-lg px-4 py-2.5 mt-2 hover:opacity-90 transition-opacity">进入学生端</button>
        </form>
      </div>
    </div>
  );
}
