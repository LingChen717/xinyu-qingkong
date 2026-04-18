import { User, ShieldAlert, Database } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function PortalPage() {
  const navigate = useNavigate();
  
  return (
    <div className="min-h-screen w-screen bg-bg-body flex flex-col items-center justify-center p-6 text-text-main font-sans overflow-y-auto">
      <div className="text-center mb-12">
        <h1 className="text-3xl font-bold text-primary mb-3 tracking-tight">心语晴空</h1>
        <p className="text-text-muted text-sm border bg-bg-card border-border px-4 py-2 rounded-full inline-block shadow-sm">
          高校心理健康智能辅助系统
        </p>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl w-full">
        <button 
          onClick={() => navigate('/student')} 
          className="bg-bg-card border border-border p-8 rounded-2xl flex flex-col items-center gap-5 hover:shadow-lg hover:border-primary/40 transition-all text-center group"
        >
          <div className="w-20 h-20 bg-primary-light text-primary rounded-full flex items-center justify-center group-hover:scale-105 transition-transform">
            <User size={36} strokeWidth={2.5} />
          </div>
          <div>
            <h2 className="text-xl font-bold mb-2">学生服务端</h2>
            <p className="text-sm text-text-muted leading-relaxed">
              心理对话、情绪日记、呼吸训练
            </p>
          </div>
        </button>

        <button 
          onClick={() => navigate('/admin')} 
          className="bg-bg-card border border-border p-8 rounded-2xl flex flex-col items-center gap-5 hover:shadow-lg hover:border-warning/40 transition-all text-center group"
        >
          <div className="w-20 h-20 bg-[#FEF2F2] text-warning rounded-full flex items-center justify-center group-hover:scale-105 transition-transform border border-[#FECACA]">
            <ShieldAlert size={36} strokeWidth={2.5} />
          </div>
          <div>
            <h2 className="text-xl font-bold mb-2">心理辅导工作台</h2>
            <p className="text-sm text-text-muted leading-relaxed">
              预警研判、档案管理、干预记录
            </p>
          </div>
        </button>

        <button 
          onClick={() => navigate('/superadmin')} 
          className="bg-bg-card border border-border p-8 rounded-2xl flex flex-col items-center gap-5 hover:shadow-lg hover:border-[#9333EA]/40 transition-all text-center group"
        >
          <div className="w-20 h-20 bg-[#F3E8FF] text-[#9333EA] rounded-full flex items-center justify-center group-hover:scale-105 transition-transform border border-[#E9D5FF]">
            <Database size={36} strokeWidth={2.5} />
          </div>
          <div>
            <h2 className="text-xl font-bold mb-2">系统管理中心</h2>
            <p className="text-sm text-text-muted leading-relaxed">
              数据总览、导入导出、系统维护
            </p>
          </div>
        </button>
      </div>
    </div>
  )
}
