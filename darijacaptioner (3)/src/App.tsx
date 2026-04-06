import { useState, useCallback, useRef } from "react";
import { useDropzone } from "react-dropzone";
import { GoogleGenAI } from "@google/genai";
import { motion, AnimatePresence } from "motion/react";
import { 
  Upload, 
  FileVideo, 
  CheckCircle2, 
  Loader2, 
  Download, 
  AlertCircle,
  Languages,
  Code,
  Globe,
  ChevronRight
} from "lucide-react";
import LocalScript from "./components/LocalScript";

// Initialize Gemini
const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export default function App() {
  const [file, setFile] = useState<File | null>(null);
  const [videoPreview, setVideoPreview] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [srtContent, setSrtContent] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"web" | "local">("web");

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const selectedFile = acceptedFiles[0];
    if (selectedFile) {
      setFile(selectedFile);
      setVideoPreview(URL.createObjectURL(selectedFile));
      setSrtContent(null);
      setError(null);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "video/*": [".mp4", ".mov", ".avi"] },
    multiple: false,
  } as any);

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const base64String = (reader.result as string).split(",")[1];
        resolve(base64String);
      };
      reader.onerror = (error) => reject(error);
    });
  };

  const generateCaptions = async () => {
    if (!file) return;

    setIsProcessing(true);
    setError(null);

    try {
      const base64Data = await fileToBase64(file);
      
      const response = await genAI.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [
          {
            parts: [
              {
                inlineData: {
                  mimeType: file.type,
                  data: base64Data,
                },
              },
              {
                text: "Transcribe this video in Moroccan Darija using ONLY Arabic script. DO NOT use any Latin, English, or French characters for words. Even loanwords (like 'Budget', 'Programme', 'YES', 'les signes', 'Américains') MUST be written phonetically in Arabic characters (e.g., 'بودجي', 'بروغرام', 'يس', 'لي سيني', 'لاميريكان'). Numbers should remain as digits (e.g., 2027, 1.5). Output ONLY the SRT format. This is crucial to avoid Right-to-Left (RTL) formatting issues in video players. Ensure the timestamps are accurate and follow the standard SRT structure.",
              },
            ],
          },
        ],
      });

      const text = response.text;
      if (text) {
        setSrtContent(text);
      } else {
        throw new Error("No response received from AI.");
      }
    } catch (err: any) {
      console.error(err);
      setError("Processing error: " + (err.message || "Unknown error"));
    } finally {
      setIsProcessing(false);
    }
  };

  const downloadSrt = () => {
    if (!srtContent) return;
    const blob = new Blob([srtContent], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${file?.name.split(".")[0] || "captions"}.srt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-blue-500/30">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-950/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/20">
              <Languages className="text-white w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">DarijaCaptioner</h1>
              <p className="text-xs text-slate-400 font-medium uppercase tracking-widest">AI Video Subtitles</p>
            </div>
          </div>
          
          <nav className="flex gap-1 bg-slate-900 p-1 rounded-lg border border-slate-800">
            <button
              onClick={() => setActiveTab("web")}
              className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all flex items-center gap-2 ${
                activeTab === "web" ? "bg-slate-800 text-white shadow-sm" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Globe className="w-4 h-4" />
              Web App
            </button>
            <button
              onClick={() => setActiveTab("local")}
              className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all flex items-center gap-2 ${
                activeTab === "local" ? "bg-slate-800 text-white shadow-sm" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Code className="w-4 h-4" />
              Local Script
            </button>
          </nav>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-12">
        <AnimatePresence mode="wait">
          {activeTab === "web" ? (
            <motion.div
              key="web-tab"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="grid lg:grid-cols-2 gap-12"
            >
              {/* Left Column: Upload & Preview */}
              <div className="space-y-8">
                <div className="space-y-4">
                  <h2 className="text-3xl font-bold text-white">Upload Video</h2>
                  <p className="text-slate-400 leading-relaxed">
                    Upload your video in Moroccan Darija. Our AI automatically detects the dialect and creates precise SRT subtitles.
                  </p>
                </div>

                <div
                  {...getRootProps()}
                  className={`relative group cursor-pointer rounded-3xl border-2 border-dashed transition-all duration-300 overflow-hidden ${
                    isDragActive 
                      ? "border-blue-500 bg-blue-500/5" 
                      : "border-slate-800 bg-slate-900/50 hover:border-slate-700 hover:bg-slate-900"
                  }`}
                >
                  <input {...getInputProps()} />
                  
                  {videoPreview ? (
                    <div className="aspect-video w-full relative">
                      <video 
                        src={videoPreview} 
                        className="w-full h-full object-cover"
                        controls
                      />
                      <div className="absolute top-4 right-4 bg-slate-950/80 backdrop-blur-md px-3 py-1.5 rounded-full text-xs font-medium border border-slate-800 flex items-center gap-2">
                        <FileVideo className="w-3 h-3 text-blue-400" />
                        {file?.name}
                      </div>
                    </div>
                  ) : (
                    <div className="py-24 flex flex-col items-center justify-center text-center px-6">
                      <div className="w-16 h-16 bg-slate-800 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300">
                        <Upload className="text-slate-400 w-8 h-8" />
                      </div>
                      <p className="text-lg font-semibold text-white mb-2">
                        {isDragActive ? "Drop video here" : "Select or drag video here"}
                      </p>
                      <p className="text-sm text-slate-500">MP4, MOV or AVI (Max. 50MB recommended)</p>
                    </div>
                  )}
                </div>

                {file && !srtContent && (
                  <button
                    onClick={generateCaptions}
                    disabled={isProcessing}
                    className="w-full py-4 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-500 text-white rounded-2xl font-bold text-lg shadow-xl shadow-blue-600/20 transition-all flex items-center justify-center gap-3 active:scale-[0.98]"
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 className="w-6 h-6 animate-spin" />
                        Processing Darija...
                      </>
                    ) : (
                      <>
                        <Globe className="w-6 h-6" />
                        Generate Subtitles
                      </>
                    )}
                  </button>
                )}

                {error && (
                  <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-2xl flex items-start gap-3 text-red-400">
                    <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                    <p className="text-sm font-medium">{error}</p>
                  </div>
                )}
              </div>

              {/* Right Column: Results */}
              <div className="space-y-8">
                <div className="bg-slate-900/50 border border-slate-800 rounded-3xl p-8 h-full min-h-[500px] flex flex-col relative overflow-hidden">
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-xl font-bold text-white flex items-center gap-2">
                      SRT Result
                      {srtContent && <CheckCircle2 className="w-5 h-5 text-green-500" />}
                    </h3>
                    {srtContent && (
                      <button
                        onClick={downloadSrt}
                        className="flex items-center gap-2 text-blue-400 hover:text-blue-300 font-semibold text-sm transition-colors"
                      >
                        <Download className="w-4 h-4" />
                        Download SRT
                      </button>
                    )}
                  </div>

                  <div className="flex-1 bg-slate-950 rounded-2xl border border-slate-800 p-6 font-mono text-sm overflow-y-auto custom-scrollbar relative">
                    {isProcessing ? (
                      <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-slate-950/80 backdrop-blur-sm z-10">
                        <div className="relative">
                          <div className="w-12 h-12 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin" />
                          <div className="absolute inset-0 flex items-center justify-center">
                            <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" />
                          </div>
                        </div>
                        <p className="text-slate-400 font-sans font-medium animate-pulse">AI analyzing audio...</p>
                      </div>
                    ) : null}

                    {srtContent ? (
                      <pre className="whitespace-pre-wrap text-slate-300 leading-relaxed">
                        {srtContent}
                      </pre>
                    ) : (
                      <div className="h-full flex flex-col items-center justify-center text-center text-slate-600 space-y-4">
                        <div className="w-16 h-16 bg-slate-900 rounded-full flex items-center justify-center">
                          <FileVideo className="w-8 h-8 opacity-20" />
                        </div>
                        <p className="max-w-[200px] font-medium italic">
                          Waiting for video upload and processing...
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Decorative Elements */}
                  <div className="absolute -bottom-24 -right-24 w-64 h-64 bg-blue-600/5 blur-[100px] rounded-full pointer-events-none" />
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="local-tab"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-3xl mx-auto space-y-8"
            >
              <div className="space-y-4 text-center">
                <h2 className="text-4xl font-bold text-white">Local Python Solution</h2>
                <p className="text-slate-400 text-lg">
                  If you want to create subtitles directly on your machine, you can use this script. It uses OpenAI's <strong>Whisper model</strong>.
                </p>
              </div>

              <div className="space-y-6">
                <div className="grid sm:grid-cols-3 gap-4">
                  {[
                    { title: "Privacy", desc: "Everything stays on your PC" },
                    { title: "Free", desc: "No API costs" },
                    { title: "Offline", desc: "No internet needed" }
                  ].map((item, i) => (
                    <div key={i} className="bg-slate-900/50 border border-slate-800 p-4 rounded-2xl">
                      <h4 className="font-bold text-white mb-1">{item.title}</h4>
                      <p className="text-xs text-slate-500">{item.desc}</p>
                    </div>
                  ))}
                </div>

                <LocalScript />

                <div className="bg-blue-500/5 border border-blue-500/20 p-6 rounded-3xl space-y-4">
                  <h3 className="font-bold text-blue-400 flex items-center gap-2">
                    <AlertCircle className="w-5 h-5" />
                    Important Notes
                  </h3>
                  <ul className="space-y-3 text-sm text-slate-300">
                    <li className="flex gap-3">
                      <ChevronRight className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
                      You need <strong>Python 3.8+</strong> and <strong>FFmpeg</strong> on your system.
                    </li>
                    <li className="flex gap-3">
                      <ChevronRight className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
                      The <strong>medium</strong> or <strong>large</strong> model will be downloaded automatically on the first run (approx. 1.5GB - 3GB).
                    </li>
                    <li className="flex gap-3">
                      <ChevronRight className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
                      Whisper is very good for Darija, but Gemini (in the web app) is often even more precise with specific slang expressions.
                    </li>
                  </ul>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-900 py-12 mt-12">
        <div className="max-w-6xl mx-auto px-6 flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-2 text-slate-500 text-sm">
            <Globe className="w-4 h-4" />
            <span>Optimized for Moroccan Darija</span>
          </div>
          <div className="text-slate-600 text-xs">
            © 2026 DarijaCaptioner. Powered by Gemini 3.1 Flash.
          </div>
        </div>
      </footer>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #1e293b;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #334155;
        }
      `}</style>
    </div>
  );
}
