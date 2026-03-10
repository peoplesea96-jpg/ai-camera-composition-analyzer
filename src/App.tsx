import React, { useState, useRef } from 'react';
import { 
  Upload, 
  Camera, 
  Copy, 
  Check, 
  RefreshCw, 
  Image as ImageIcon, 
  Layers, 
  Maximize, 
  Sun, 
  Focus,
  ChevronRight,
  Info
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { analyzeImage, CompositionAnalysis } from './services/gemini';

export default function App() {
  const [image, setImage] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<CompositionAnalysis | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const processFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('이미지 파일만 업로드 가능합니다.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const base64 = e.target?.result as string;
      setImage(base64);
      setAnalysis(null);
      setError(null);
      performAnalysis(base64, file.type);
    };
    reader.readAsDataURL(file);
  };

  const performAnalysis = async (base64: string, mimeType: string) => {
    setIsAnalyzing(true);
    setError(null);
    try {
      const result = await analyzeImage(base64, mimeType);
      setAnalysis(result);
    } catch (err) {
      console.error(err);
      setError('분석 중 오류가 발생했습니다. 다시 시도해주세요.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8f9fa] text-[#1a1a1a] font-sans">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-black/5">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-black rounded-xl flex items-center justify-center text-white">
              <Camera size={20} />
            </div>
            <h1 className="text-xl font-bold tracking-tight">AI Camera Composition</h1>
          </div>
          <div className="hidden sm:flex items-center gap-6 text-sm font-medium text-gray-500">
            <a href="#analyzer" className="hover:text-black transition-colors">분석기</a>
            <a href="#guide" className="hover:text-black transition-colors">구도 가이드</a>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-12">
        <div id="analyzer" className="grid lg:grid-cols-2 gap-12 items-start">
          
          {/* Left Side: Upload & Preview */}
          <section className="space-y-6">
            <div className="space-y-2">
              <h2 className="text-3xl font-bold tracking-tight">이미지 구도 분석</h2>
              <p className="text-gray-500">이미지를 업로드하여 카메라 앵글, 샷 타입, 프레이밍을 분석하고 최적의 프롬프트를 생성하세요.</p>
            </div>

            <div 
              onDragOver={onDragOver}
              onDrop={onDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`relative aspect-square rounded-3xl border-2 border-dashed transition-all cursor-pointer overflow-hidden flex flex-center justify-center items-center
                ${image ? 'border-transparent' : 'border-gray-300 hover:border-black hover:bg-black/5'}`}
            >
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleImageUpload} 
                className="hidden" 
                accept="image/*"
              />
              
              {image ? (
                <>
                  <img src={image} alt="Uploaded" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  <div className="absolute inset-0 bg-black/20 opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center">
                    <p className="text-white font-medium flex items-center gap-2">
                      <RefreshCw size={20} /> 이미지 변경
                    </p>
                  </div>
                </>
              ) : (
                <div className="text-center p-8">
                  <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-4 text-gray-400">
                    <Upload size={32} />
                  </div>
                  <p className="text-lg font-medium">이미지를 드래그하거나 클릭하여 업로드</p>
                  <p className="text-sm text-gray-400 mt-1">JPG, PNG, WebP 지원</p>
                </div>
              )}

              {isAnalyzing && (
                <div className="absolute inset-0 bg-white/80 backdrop-blur-sm flex flex-col items-center justify-center z-10">
                  <motion.div 
                    animate={{ rotate: 360 }}
                    transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                    className="text-black mb-4"
                  >
                    <RefreshCw size={40} />
                  </motion.div>
                  <p className="font-bold text-lg">구도 분석 중...</p>
                  <p className="text-sm text-gray-500">AI가 이미지의 시각적 요소를 파악하고 있습니다.</p>
                </div>
              )}
            </div>

            {error && (
              <div className="p-4 bg-red-50 border border-red-100 text-red-600 rounded-2xl text-sm">
                {error}
              </div>
            )}
          </section>

          {/* Right Side: Results */}
          <section className="space-y-8">
            <AnimatePresence mode="wait">
              {analysis ? (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="space-y-8"
                >
                  {/* Composition Details Grid */}
                  <div className="grid grid-cols-2 gap-4">
                    <DetailCard icon={<Maximize size={18} />} label="카메라 앵글 (Angle)" value={analysis.angle} />
                    <DetailCard icon={<ImageIcon size={18} />} label="샷 타입 (Shot Type)" value={analysis.shotType} />
                    <DetailCard icon={<Layers size={18} />} label="프레이밍 (Framing)" value={analysis.framing} />
                    <DetailCard icon={<Sun size={18} />} label="조명 스타일 (Lighting)" value={analysis.lighting} />
                    <DetailCard icon={<Focus size={18} />} label="피사계 심도 (Depth of Field)" value={analysis.depthOfField} />
                    <div className="col-span-2 p-4 bg-white rounded-2xl border border-black/5 shadow-sm">
                      <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">상세 설명 (Detailed Description)</p>
                      <p className="text-sm leading-relaxed whitespace-pre-wrap">{analysis.description}</p>
                    </div>
                  </div>

                  {/* Prompts Section */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xl font-bold flex items-center gap-2">
                        <ChevronRight size={20} className="text-gray-400" />
                        생성된 구도 프롬프트
                      </h3>
                      <span className="text-[10px] bg-black/5 px-2 py-1 rounded-md text-gray-500 font-medium">
                        [SUBJECT] 자리에 원하는 피사체를 넣으세요
                      </span>
                    </div>
                    
                    <PromptCard 
                      title="Midjourney" 
                      prompt={analysis.suggestedPrompts.midjourney} 
                      onCopy={(text) => copyToClipboard(text, 'mj')}
                      isCopied={copiedKey === 'mj'}
                    />
                    
                    <PromptCard 
                      title="Stable Diffusion" 
                      prompt={analysis.suggestedPrompts.stableDiffusion} 
                      onCopy={(text) => copyToClipboard(text, 'sd')}
                      isCopied={copiedKey === 'sd'}
                    />

                    <PromptCard 
                      title="DALL-E 3" 
                      prompt={analysis.suggestedPrompts.dalle} 
                      onCopy={(text) => copyToClipboard(text, 'de')}
                      isCopied={copiedKey === 'de'}
                    />

                    <PromptCard 
                      title="Nano Banana (Gemini)" 
                      prompt={analysis.suggestedPrompts.nanobanana} 
                      onCopy={(text) => copyToClipboard(text, 'nb')}
                      isCopied={copiedKey === 'nb'}
                    />

                    <PromptCard 
                      title="Grok (xAI)" 
                      prompt={analysis.suggestedPrompts.grok} 
                      onCopy={(text) => copyToClipboard(text, 'gk')}
                      isCopied={copiedKey === 'gk'}
                    />
                  </div>
                </motion.div>
              ) : !isAnalyzing && (
                <div className="h-full flex flex-col items-center justify-center text-center p-12 border-2 border-dashed border-gray-200 rounded-3xl text-gray-400 space-y-4">
                  <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center">
                    <Info size={32} />
                  </div>
                  <div>
                    <p className="text-lg font-medium">분석 결과가 여기에 표시됩니다</p>
                    <p className="text-sm">이미지를 업로드하여 분석을 시작하세요.</p>
                  </div>
                </div>
              )}
            </AnimatePresence>
          </section>
        </div>

        {/* Composition Guide Section */}
        <section id="guide" className="mt-24 pt-24 border-t border-black/5 space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-4">
            <h2 className="text-3xl font-bold tracking-tight">카메라 구도 가이드</h2>
            <p className="text-gray-500">AI 이미지 생성 시 구도를 명확하게 지정하면 훨씬 더 전문적인 결과물을 얻을 수 있습니다.</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <GuideCard 
              title="카메라 앵글 (Angle)"
              description="피사체를 바라보는 카메라의 높이와 각도입니다."
              items={[
                { name: "Low Angle", desc: "아래에서 위로 촬영, 권위와 웅장함" },
                { name: "High Angle", desc: "위에서 아래로 촬영, 취약함과 전체 조망" },
                { name: "Eye Level", desc: "눈높이 촬영, 평범함과 친근함" },
                { name: "Bird's Eye", desc: "수직 위에서 촬영, 지도 같은 느낌" }
              ]}
            />
            <GuideCard 
              title="샷 타입 (Shot Type)"
              description="프레임 안에 담기는 피사체의 크기입니다."
              items={[
                { name: "Close-up", desc: "얼굴이나 특정 부위 강조, 감정 전달" },
                { name: "Medium Shot", desc: "상반신 위주, 인물과 배경의 조화" },
                { name: "Full Shot", desc: "인물 전체가 보이는 샷, 동작 강조" },
                { name: "Wide Shot", desc: "배경이 넓게 보이는 샷, 장소 설명" }
              ]}
            />
            <GuideCard 
              title="프레이밍 (Framing)"
              description="화면 내 요소들의 배치 방식입니다."
              items={[
                { name: "Rule of Thirds", desc: "3분할 선 교차점에 배치, 안정감" },
                { name: "Leading Lines", desc: "시선을 유도하는 선 활용, 깊이감" },
                { name: "Symmetrical", desc: "좌우/상하 대칭 배치, 균형과 질서" },
                { name: "Over-the-shoulder", desc: "어깨 너머로 촬영, 대화와 관계" }
              ]}
            />
          </div>
        </section>
      </main>

      <footer className="bg-white border-t border-black/5 py-12 mt-24">
        <div className="max-w-7xl mx-auto px-4 text-center space-y-4">
          <div className="flex items-center justify-center gap-2 font-bold">
            <Camera size={20} />
            <span>AI Camera Composition Analyzer</span>
          </div>
          <p className="text-sm text-gray-400">© 2024 AI Camera Composition Analyzer. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}

function DetailCard({ icon, label, value }: { icon: React.ReactNode, label: string, value: string }) {
  return (
    <div className="p-4 bg-white rounded-2xl border border-black/5 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-center gap-2 text-gray-400 mb-2">
        {icon}
        <span className="text-xs font-semibold uppercase tracking-wider">{label}</span>
      </div>
      <p className="font-bold text-lg">{value}</p>
    </div>
  );
}

function PromptCard({ title, prompt, onCopy, isCopied }: { title: string, prompt: string, onCopy: (text: string) => void, isCopied: boolean }) {
  const [editablePrompt, setEditablePrompt] = useState(prompt);

  // Update editable prompt if the prop changes (e.g. new analysis)
  React.useEffect(() => {
    setEditablePrompt(prompt);
  }, [prompt]);

  return (
    <div className="bg-white rounded-2xl border border-black/5 shadow-sm overflow-hidden">
      <div className="px-4 py-3 bg-gray-50 border-b border-black/5 flex justify-between items-center">
        <span className="text-sm font-bold">{title}</span>
        <button 
          onClick={() => onCopy(editablePrompt)}
          className={`flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 rounded-lg transition-all
            ${isCopied ? 'bg-emerald-500 text-white' : 'bg-white border border-black/10 hover:bg-gray-50'}`}
        >
          {isCopied ? <Check size={14} /> : <Copy size={14} />}
          {isCopied ? '복사됨' : '복사하기'}
        </button>
      </div>
      <div className="p-4">
        <textarea 
          value={editablePrompt}
          onChange={(e) => setEditablePrompt(e.target.value)}
          className="w-full text-sm text-gray-600 font-mono leading-relaxed break-words bg-transparent border-none focus:ring-0 resize-none min-h-[80px]"
          spellCheck={false}
        />
      </div>
    </div>
  );
}

function GuideCard({ title, description, items }: { title: string, description: string, items: { name: string, desc: string }[] }) {
  return (
    <div className="bg-white p-8 rounded-3xl border border-black/5 shadow-sm space-y-6">
      <div className="space-y-2">
        <h3 className="text-xl font-bold">{title}</h3>
        <p className="text-sm text-gray-500">{description}</p>
      </div>
      <ul className="space-y-4">
        {items.map((item, i) => (
          <li key={i} className="group">
            <p className="font-bold text-sm group-hover:text-black transition-colors">{item.name}</p>
            <p className="text-xs text-gray-400">{item.desc}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
