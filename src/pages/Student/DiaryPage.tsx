import { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer } from 'recharts';
import { analyzeDiary } from '../../services/ai';
import { store } from '../../store';
import { db, Diary as DiaryEntry } from '../../store/db';
import { Loader2 } from 'lucide-react';
import { Toast, ToastType } from '../../components/ui/Feedback';

export default function DiaryPage() {
  const [diaries, setDiaries] = useState<DiaryEntry[]>([]);
  const [content, setContent] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [toast, setToast] = useState<{msg: string, type: ToastType} | null>(null);

  useEffect(() => {
    const profile = store.get('student_profile');
    if (!profile) return;
    const allDiaries = db.getDiaries();
    const myDiaries = allDiaries.filter(d => d.studentId === profile.studentId);
    setDiaries(myDiaries.sort((a, b) => b.timestamp - a.timestamp));
  }, []);

  const handleSave = async () => {
    if (!content.trim() || isAnalyzing) return;
    const profile = store.get('student_profile');
    if (!profile) return;
    
    setIsAnalyzing(true);

    try {
      const analysis = await analyzeDiary(content);
      
      const newEntry: DiaryEntry = {
        id: Date.now().toString(),
        studentId: profile.studentId,
        timestamp: Date.now(),
        content,
        emotion_score: analysis.emotion_score,
        stress_keywords: analysis.stress_keywords,
        summary: analysis.summary,
        dimensions: analysis.dimensions
      };

      db.addDiary(newEntry);
      setDiaries([newEntry, ...diaries]);
      
      setContent('');
      setToast({ msg: '日记分析已完成', type: 'success' });
    } catch (error) {
      console.error(error);
      const msg = error instanceof Error ? error.message : '日记分析异常，请检查模型配置';
      setToast({ msg, type: 'error' });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const latestDiary = diaries[0];
  const radarData = latestDiary?.dimensions ? [
    { subject: '焦虑指数', value: latestDiary.dimensions.anxiety },
    { subject: '抑郁趋向', value: latestDiary.dimensions.sadness },
    { subject: '心流平静', value: latestDiary.dimensions.peace },
    { subject: '身心疲惫', value: latestDiary.dimensions.fatigue },
    { subject: '自我肯定', value: latestDiary.dimensions.confidence },
  ] : [];

  return (
    <div className="flex flex-col h-full bg-bg-body overflow-y-auto">
      {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
      <header className="bg-bg-card border-b border-border px-6 py-4">
        <h2 className="text-base font-semibold text-text-main">情绪日记</h2>
        <p className="text-sm text-text-muted">记录生活，了解情绪状态</p>
      </header>

      <div className="p-6 max-w-5xl mx-auto w-full space-y-6">
        <div className="bg-bg-card rounded-xl p-5 border border-border">
          <h3 className="text-base font-semibold text-text-main mb-4 flex items-center gap-2">请输入本次记录内容</h3>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="请输入今天的经历和感受"
            className="w-full h-32 bg-bg-body border border-border rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none text-text-main placeholder:text-text-muted"
          />
          <div className="mt-4 flex justify-end">
            <button
              onClick={handleSave}
              disabled={isAnalyzing || !content.trim()}
              className="bg-primary text-white border-none px-4 py-2 rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center gap-2 font-semibold text-sm"
            >
              {isAnalyzing && <Loader2 className="w-4 h-4 animate-spin" />}
              {isAnalyzing ? '分析中...' : '提交分析'}
            </button>
          </div>
        </div>

        {radarData.length > 0 && (
          <div className="bg-bg-card rounded-xl p-5 border border-border flex flex-col items-center">
            <h3 className="text-base font-semibold text-text-main mb-2 mt-2 w-full text-left">最新记录：情绪多维画像</h3>
            <p className="text-xs text-text-muted mb-4 w-full text-left">基于文本内容生成的情绪维度结果（分值越高表示特征越明显）</p>
            <div className="h-72 w-full max-w-md">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart cx="50%" cy="50%" outerRadius="75%" data={radarData}>
                  <PolarGrid stroke="#E2E8F0" />
                  <PolarAngleAxis dataKey="subject" tick={{ fill: '#475569', fontSize: 12, fontWeight: 600 }} />
                  <PolarRadiusAxis angle={30} domain={[0, 10]} tick={false} axisLine={false} />
                  <Radar name="情绪指征" dataKey="value" stroke="#3b82f6" fill="#60a5fa" fillOpacity={0.5} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        <div className="space-y-4">
          <h3 className="text-base font-semibold text-text-main">历史记录</h3>
          {diaries.map(diary => (
            <div key={diary.id} className="bg-bg-card rounded-xl p-5 border border-border">
              <div className="flex justify-between items-start mb-3">
                <span className="text-sm text-text-muted">{format(diary.timestamp, 'yyyy-MM-dd HH:mm')}</span>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold px-2 py-1 bg-primary-light text-primary rounded uppercase">
                    情绪评分：{diary.emotion_score}/10
                  </span>
                </div>
              </div>
              <p className="text-text-main text-sm whitespace-pre-wrap mb-4 font-medium">{diary.content}</p>
              <div className="bg-[#F8FAFC] rounded-lg p-4 text-sm border border-border">
                <p className="text-text-muted mb-2"><span className="font-semibold text-text-main">分析摘要：</span>{diary.summary}</p>
                <div className="flex flex-wrap gap-2 mt-3">
                  <span className="text-xs font-semibold text-text-muted mr-1 self-center">关键词：</span>
                  {diary.stress_keywords.map((kw, i) => (
                    <span key={i} className="text-xs bg-bg-card border border-border text-text-main px-2 py-1 rounded shadow-sm">
                      #{kw}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ))}
          {diaries.length === 0 && (
            <div className="text-center text-text-muted py-10 text-sm">
              暂无日记记录
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
