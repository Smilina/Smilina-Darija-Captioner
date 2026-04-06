import { Copy, Terminal } from "lucide-react";
import { useState } from "react";

export default function LocalScript() {
  const [copied, setCopied] = useState(false);

  const pythonCode = `
import os
import whisper
from moviepy.editor import VideoFileClip

def format_timestamp(seconds):
    td = float(seconds)
    hours = int(td // 3600)
    minutes = int((td % 3600) // 60)
    secs = int(td % 60)
    millis = int((td % 1) * 1000)
    return f"{hours:02}:{minutes:02}:{secs:02},{millis:03}"

def generate_srt(video_path, output_srt):
    # 1. Extrahiere Audio
    video = VideoFileClip(video_path)
    audio_path = "temp_audio.mp3"
    video.audio.write_audiofile(audio_path)
    
    # 2. Lade Whisper Modell (lokal)
    # 'medium' oder 'large' sind besser für Darija
    model = whisper.load_model("medium")
    
    # 3. Transkribiere (Sprache: Arabisch/Darija)
    print("Transkribiere Darija...")
    result = model.transcribe(audio_path, language="ar")
    
    # 4. Erstelle SRT
    with open(output_srt, "w", encoding="utf-8") as f:
        for i, segment in enumerate(result['segments']):
            start = format_timestamp(segment['start'])
            end = format_timestamp(segment['end'])
            text = segment['text'].strip()
            
            f.write(f"{i+1}\\n")
            f.write(f"{start} --> {end}\\n")
            f.write(f"{text}\\n\\n")
            
    # Cleanup
    os.remove(audio_path)
    print(f"Fertig! SRT gespeichert unter: {output_srt}")

if __name__ == "__main__":
    # Pfad zu deinem Video hier anpassen
    video_file = "mein_video.mp4" 
    generate_srt(video_file, "untertitel_darija.srt")
`.trim();

  const handleCopy = () => {
    navigator.clipboard.writeText(pythonCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-slate-900 rounded-xl p-6 text-slate-300 font-mono text-sm overflow-hidden border border-slate-800 shadow-2xl">
      <div className="flex items-center justify-between mb-4 border-b border-slate-800 pb-4">
        <div className="flex items-center gap-2">
          <Terminal className="w-5 h-5 text-blue-400" />
          <span className="text-slate-100 font-sans font-semibold">Local Python Script (Whisper)</span>
        </div>
        <button
          onClick={handleCopy}
          className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-100 px-3 py-1.5 rounded-md transition-colors font-sans"
        >
          <Copy className="w-4 h-4" />
          {copied ? "Copied!" : "Copy Code"}
        </button>
      </div>
      
      <div className="mb-4 text-slate-400 font-sans italic">
        Prerequisite: <code className="bg-slate-800 px-1 rounded text-blue-300">pip install openai-whisper moviepy</code>
      </div>

      <pre className="overflow-x-auto custom-scrollbar max-h-[500px]">
        <code>{pythonCode}</code>
      </pre>
    </div>
  );
}
