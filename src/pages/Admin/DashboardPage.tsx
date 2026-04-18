import { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { ShieldAlert, Users, Activity, AlertTriangle, EyeOff, Eye } from 'lucide-react';
import { db, Alert } from '../../store/db';
import StudentManager from './StudentManager';

export default function DashboardPage() {
  const [activeTab, setActiveTab] = useState<'overview' | 'manager'>('overview');
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [keywords, setKeywords] = useState<{word: string, count: number}[]>([]);
  const [studentCount, setStudentCount] = useState(0);
  const [isMasked, setIsMasked] = useState(false);

  useEffect(() => {
    // Load alerts
    const savedAlerts = db.getAlerts();
    setAlerts(savedAlerts.sort((a: Alert, b: Alert) => b.timestamp - a.timestamp));

    // Load and aggregate keywords from diaries
    const diaries = db.getDiaries();
    const kwMap: Record<string, number> = {};
    diaries.forEach((d) => {
      d.stress_keywords.forEach((kw: string) => {
        kwMap[kw] = (kwMap[kw] || 0) + 1;
      });
    });

    const sortedKeywords = Object.entries(kwMap)
      .map(([word, count]) => ({ word, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10); // Top 10

    setKeywords(sortedKeywords);
    
    // Load student count
    setStudentCount(db.getStudents().length);
  }, [activeTab]);

  const markAsRead = (id: string) => {
    const updated = alerts.map(a => a.id === id ? { ...a, status: 'read' as const } : a);
    setAlerts(updated);
    db.setAlerts(updated);
  };

  const unreadCount = alerts.filter(a => a.status === 'unread').length;

  return (
    <div className="flex flex-col h-screen w-screen bg-bg-body overflow-y-auto">
      <header className="bg-bg-card border-b border-border px-6 py-4 flex justify-between items-center shrink-0">
        <div className="flex items-center gap-8">
          <div>
            <h2 className="text-base font-semibold text-text-main flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-warning" />
              心理辅导工作台
            </h2>
          </div>
          <nav className="flex items-center gap-4 border-l border-border pl-6">
             <button 
               onClick={() => setActiveTab('overview')} 
               className={`px-3 py-1.5 rounded-md text-sm font-semibold transition-colors ${activeTab === 'overview' ? 'bg-primary-light text-primary' : 'text-text-muted hover:bg-bg-body'}`}
             >
               总览
             </button>
             <button 
               onClick={() => setActiveTab('manager')} 
               className={`px-3 py-1.5 rounded-md text-sm font-semibold transition-colors ${activeTab === 'manager' ? 'bg-primary-light text-primary' : 'text-text-muted hover:bg-bg-body'}`}
             >
               学生档案
             </button>
          </nav>
        </div>
        <div className="flex items-center gap-4">
          <button
            onClick={() => setIsMasked(!isMasked)}
            className="flex items-center gap-2 px-3 py-1.5 bg-bg-body border border-border rounded-lg text-sm font-semibold text-text-main hover:bg-bg-card transition-colors"
          >
            {isMasked ? <EyeOff className="w-4 h-4 text-warning" /> : <Eye className="w-4 h-4 text-primary" />}
            {isMasked ? '已开启脱敏保护' : '脱敏查看'}
          </button>
          <div className="bg-bg-body border border-border px-3 py-1.5 rounded-lg flex items-center gap-2">
            <Users className="w-4 h-4 text-text-muted" />
            <span className="text-sm text-text-main">学生数: {studentCount}</span>
          </div>
          <button 
            onClick={() => window.location.href = '/'} 
            className="bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA] px-3 py-1.5 rounded-lg text-sm font-semibold hover:bg-red-100 transition-colors"
          >
            退出登录
          </button>
        </div>
      </header>

      {activeTab === 'overview' ? (
        <div className="p-6 max-w-6xl mx-auto w-full grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Left Column: Alerts */}
          <div className="lg:col-span-2 space-y-5">
            <div className="bg-bg-card rounded-xl border border-border overflow-hidden p-5">
              <div className="mb-4 flex justify-between items-center">
                <h3 className="text-base font-semibold text-text-main flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-warning" />
                  预警记录
                </h3>
                {unreadCount > 0 && (
                  <span className="bg-red-50 border border-red-200 text-red-700 text-xs font-semibold px-2 py-1 rounded uppercase">
                    {unreadCount} 条未处理
                  </span>
                )}
              </div>
              <div className="p-0">
                {alerts.length === 0 ? (
                  <div className="p-6 text-center text-text-muted text-sm border bg-bg-body border-border rounded-lg">
                    暂无预警记录
                  </div>
                ) : (
                  <ul className="space-y-3">
                    {alerts.map(alert => {
                      const isHigh = alert.risk_level === 'high';
                      return (
                      <li key={alert.id} className={`p-4 rounded-lg border transition-colors ${alert.status === 'unread' ? (isHigh ? 'bg-[#FEF2F2] border-[#FECACA]' : 'bg-[#FFFBEB] border-[#FDE68A]') : 'bg-bg-body border-border opacity-60'}`}>
                        <div className="flex justify-between items-start mb-3">
                          <div className="flex items-center gap-3">
                            <span className={`w-2 h-2 rounded-full ${alert.status === 'unread' ? (isHigh ? 'bg-red-500' : 'bg-warning') : 'bg-border'}`} />
                            <span className="text-sm font-semibold text-text-main">
                              {isMasked ? `${alert.studentName[0]}** (${alert.studentId.substring(0, 3)}***)` : `${alert.studentName} (${alert.studentId || '未知学号'})`}
                            </span>
                            <span className={`text-xs px-2 py-0.5 rounded ${isHigh ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'}`}>
                              {isHigh ? '高风险' : '中风险'}
                            </span>
                            <span className="text-xs text-text-muted">{format(alert.timestamp, 'MM/dd HH:mm:ss')}</span>
                          </div>
                          {alert.status === 'unread' && (
                            <button 
                              onClick={() => markAsRead(alert.id)}
                              className="bg-bg-card text-xs font-semibold border border-border text-text-main px-3 py-1 rounded hover:opacity-90"
                            >
                              标记已跟进
                            </button>
                          )}
                        </div>
                        <div className="ml-5 space-y-2">
                          <div className="bg-bg-card border border-border rounded-lg p-3 text-sm text-text-main">
                            <span className="font-semibold text-text-muted mr-2">触发对话:</span>
                            "{alert.trigger_text}"
                          </div>
                          <div className={`text-sm flex items-start gap-2 ${isHigh ? 'text-red-600' : 'text-warning'}`}>
                            <span className="font-semibold shrink-0">AI判定理由:</span>
                            <span>{alert.reason || '检测到潜在心理红线'}</span>
                          </div>
                        </div>
                      </li>
                    );})}
                  </ul>
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Stats */}
          <div className="space-y-5">
            <div className="bg-bg-card rounded-xl border border-border p-5">
              <h3 className="text-base font-semibold text-text-main flex items-center gap-2 mb-4">
                <Activity className="w-5 h-5 text-primary" />
                群体心理画像 (热点压力词)
              </h3>
              <div>
                {keywords.length === 0 ? (
                  <div className="text-center text-text-muted text-sm py-4 bg-bg-body border border-border rounded-lg">暂无数据</div>
                ) : (
                  <div className="space-y-4">
                    {keywords.map((kw, idx) => {
                      const maxCount = keywords[0].count;
                      const percent = (kw.count / maxCount) * 100;
                      return (
                        <div key={kw.word}>
                          <div className="flex justify-between text-xs mb-1">
                            <span className="text-text-main font-semibold">{kw.word}</span>
                            <span className="text-text-muted">{kw.count} 次提及</span>
                          </div>
                          <div className="w-full bg-bg-body rounded-full h-1.5 overflow-hidden">
                            <div 
                              className="bg-primary h-1.5 rounded-full" 
                              style={{ width: `${percent}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <div className="bg-bg-card rounded-xl border border-border p-5 text-text-main">
              <h3 className="text-base font-semibold mb-4">系统运行状态</h3>
              <div className="space-y-3 text-sm">
                <p className="flex justify-between items-center pb-2 border-b border-border">
                  <span className="text-text-muted">对话分析模块</span> 
                  <span className="text-success font-semibold px-2 py-0.5 bg-[#F0FDF4] border border-[#BBF7D0] rounded">运行中</span>
                </p>
                <p className="flex justify-between items-center pb-2 border-b border-border">
                  <span className="text-text-muted">情绪分析模块</span> 
                  <span className="text-success font-semibold px-2 py-0.5 bg-[#F0FDF4] border border-[#BBF7D0] rounded">运行中</span>
                </p>
                <p className="flex justify-between items-center">
                  <span className="text-text-muted">隐私脱敏模块</span> 
                  <span className={`font-semibold px-2 py-0.5 rounded ${isMasked ? 'text-success bg-[#F0FDF4] border border-[#BBF7D0]' : 'text-text-muted bg-bg-body border border-border'}`}>
                    {isMasked ? '已开启' : '未开启'}
                  </span>
                </p>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <StudentManager isMasked={isMasked} />
      )}
    </div>
  );
}
