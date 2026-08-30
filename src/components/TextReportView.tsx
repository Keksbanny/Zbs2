import React, { useState } from "react";
import { Copy, Check, Download, FileText } from "lucide-react";

interface TextReportViewProps {
  reportRu: string;
}

export const TextReportView: React.FC<TextReportViewProps> = ({ reportRu }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(reportRu);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([reportRu], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `natal_chart_report_${new Date().toISOString().slice(0, 10)}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-slate-900/90 backdrop-blur-md border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <FileText className="w-4 h-4 text-amber-400" />
            <span>Стандартизированный текстовый протокол</span>
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Канонический текстовый формат астрологических данных для экспорта и последующего AI-анализа
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Copy Button */}
          <button
            onClick={handleCopy}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-200 text-xs font-medium transition"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-400">Скопировано!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-slate-400" />
                <span>Копировать</span>
              </>
            )}
          </button>

          {/* Download Button */}
          <button
            onClick={handleDownload}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-400 text-xs font-medium transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Скачать .txt</span>
          </button>
        </div>
      </div>

      {/* Code Text Block */}
      <div className="relative">
        <pre className="w-full max-h-[500px] overflow-y-auto bg-slate-950 text-slate-300 p-4 rounded-xl border border-slate-800 font-mono text-xs leading-relaxed selection:bg-amber-500/30 whitespace-pre-wrap">
          {reportRu}
        </pre>
      </div>
    </div>
  );
};
