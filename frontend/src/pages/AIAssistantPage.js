import { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { useLanguage } from '../contexts/LanguageContext';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { ScrollArea } from '../components/ui/scroll-area';
import { toast } from 'sonner';
import { Bot, Send, User, Sparkles, AlertCircle, Loader2 } from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const AIAssistantPage = () => {
  const { t, language } = useLanguage();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [patients, setPatients] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState('none');
  const scrollRef = useRef(null);

  useEffect(() => {
    fetchPatients();
    // Initial welcome message
    setMessages([{
      role: 'assistant',
      content: language === 'ar' 
        ? 'مرحباً! أنا ShifaFlow AI، مساعدك الطبي الذكي. كيف يمكنني مساعدتك اليوم؟ يمكنني المساعدة في:\n\n• اقتراح تشخيصات مبدئية\n• مراجعة التاريخ المرضي\n• تذكيرات الأدوية\n• تحليل بيانات المرضى'
        : "Hello! I'm ShifaFlow AI, your smart medical assistant. How can I help you today? I can assist with:\n\n• Suggesting preliminary diagnoses\n• Reviewing medical history\n• Medication reminders\n• Analyzing patient data"
    }]);
  }, [language]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const fetchPatients = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/patients`);
      setPatients(response.data);
    } catch (error) {
      console.error('Error fetching patients:', error);
    }
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMessage = { role: 'user', content: input };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      const response = await axios.post(`${API_URL}/api/ai/assistant`, {
        message: input,
        patient_id: selectedPatient !== 'none' ? selectedPatient : null,
        context: selectedPatient !== 'none' ? `Patient context enabled` : null
      });

      setMessages(prev => [...prev, {
        role: 'assistant',
        content: response.data.response
      }]);
    } catch (error) {
      toast.error(t('error'), { 
        description: error.response?.data?.detail || 'AI service unavailable' 
      });
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: language === 'ar' 
          ? 'عذراً، حدث خطأ في الاتصال بخدمة الذكاء الاصطناعي. يرجى المحاولة مرة أخرى.'
          : 'Sorry, there was an error connecting to the AI service. Please try again.'
      }]);
    } finally {
      setLoading(false);
    }
  };

  const quickPrompts = language === 'ar' ? [
    'ما هي الأعراض الشائعة لنزلات البرد؟',
    'اقترح علاجاً لارتفاع ضغط الدم',
    'ما هي الآثار الجانبية للباراسيتامول؟',
    'كيف أقرأ نتائج تحليل الدم؟'
  ] : [
    'What are common cold symptoms?',
    'Suggest treatment for high blood pressure',
    'What are paracetamol side effects?',
    'How to read blood test results?'
  ];

  return (
    <div className="h-[calc(100vh-8rem)] flex flex-col animate-fade-in" data-testid="ai-assistant-page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 bg-gradient-to-br from-blue-600 to-emerald-600 rounded-2xl flex items-center justify-center shadow-lg">
            <Bot className="w-8 h-8 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{t('aiAssistant')}</h1>
            <p className="text-slate-500 dark:text-slate-400">
              {language === 'ar' ? 'مدعوم بـ GPT-5.2' : 'Powered by GPT-5.2'}
            </p>
          </div>
        </div>
        
        {/* Patient Context Selector */}
        <div className="flex items-center gap-3">
          <Select value={selectedPatient} onValueChange={setSelectedPatient}>
            <SelectTrigger className="w-64" data-testid="patient-context-select">
              <SelectValue placeholder={language === 'ar' ? 'اختر مريض للسياق (اختياري)' : 'Select patient for context (optional)'} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">{language === 'ar' ? 'بدون سياق مريض' : 'No patient context'}</SelectItem>
              {patients.map(p => (
                <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Disclaimer */}
      <div className="flex items-center gap-2 p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg text-amber-700 dark:text-amber-400 text-sm mb-4">
        <AlertCircle className="w-4 h-4 flex-shrink-0" />
        <span>{t('aiDisclaimer')}</span>
      </div>

      {/* Chat Area */}
      <Card className="flex-1 flex flex-col border-slate-200 dark:border-slate-800 overflow-hidden">
        <ScrollArea className="flex-1 p-6" ref={scrollRef}>
          <div className="space-y-6">
            {messages.map((message, index) => (
              <div
                key={index}
                className={`flex items-start gap-4 ${message.role === 'user' ? 'flex-row-reverse' : ''}`}
              >
                <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                  message.role === 'user' 
                    ? 'bg-blue-100' 
                    : 'bg-gradient-to-br from-blue-600 to-emerald-600'
                }`}>
                  {message.role === 'user' 
                    ? <User className="w-5 h-5 text-blue-600" />
                    : <Sparkles className="w-5 h-5 text-white" />
                  }
                </div>
                <div className={`max-w-[80%] p-4 rounded-2xl ${
                  message.role === 'user'
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white'
                }`}>
                  <p className="whitespace-pre-wrap">{message.content}</p>
                </div>
              </div>
            ))}
            
            {loading && (
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-600 to-emerald-600 flex items-center justify-center">
                  <Sparkles className="w-5 h-5 text-white" />
                </div>
                <div className="p-4 rounded-2xl bg-slate-100 dark:bg-slate-800">
                  <div className="flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span className="text-slate-500">{language === 'ar' ? 'جاري التفكير...' : 'Thinking...'}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </ScrollArea>

        {/* Quick Prompts */}
        {messages.length <= 1 && (
          <div className="px-6 pb-4">
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-2">
              {language === 'ar' ? 'جرب هذه الأسئلة:' : 'Try these questions:'}
            </p>
            <div className="flex flex-wrap gap-2">
              {quickPrompts.map((prompt, index) => (
                <Button
                  key={index}
                  variant="outline"
                  size="sm"
                  onClick={() => setInput(prompt)}
                  className="text-xs"
                >
                  {prompt}
                </Button>
              ))}
            </div>
          </div>
        )}

        {/* Input Area */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800">
          <form onSubmit={sendMessage} className="flex gap-3">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t('aiPlaceholder')}
              disabled={loading}
              className="flex-1 h-12"
              data-testid="ai-input"
            />
            <Button 
              type="submit" 
              disabled={loading || !input.trim()}
              className="h-12 px-6 bg-blue-600 hover:bg-blue-700"
              data-testid="ai-send-btn"
            >
              <Send className="w-5 h-5" />
            </Button>
          </form>
        </div>
      </Card>
    </div>
  );
};

export default AIAssistantPage;
