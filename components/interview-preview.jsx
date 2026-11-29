import { AudioLines, Bot, Check, Mic, Sparkles } from "lucide-react";
import styles from "./interview-preview.module.css";

const waveform = [10, 18, 13, 27, 39, 21, 31, 45, 26, 16, 33, 41, 22, 29, 14, 9];

export default function InterviewPreview() {
  return (
    <figure className={`${styles.preview} career-enter min-w-0 overflow-hidden rounded-3xl border`}>
      <figcaption className="relative flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-slate-700/70 px-4 py-3.5 sm:px-6">
        <span className="flex items-center gap-2.5 text-sm font-semibold text-slate-100">
          <Bot aria-hidden="true" className="size-5 text-blue-300" />
          AI Interview Trainer
        </span>
        <span className="rounded-full border border-blue-400/30 bg-blue-400/10 px-2.5 py-1 text-xs font-medium text-blue-200">
          Sample session
        </span>
      </figcaption>

      <div className={styles.stage} aria-hidden="true">
        <span className={`${styles.star} ${styles.starOne}`} />
        <span className={`${styles.star} ${styles.starTwo}`} />
        <span className={`${styles.star} ${styles.starThree}`} />
        <div className={styles.orbit}>
          <span className={styles.satellite} />
        </div>
        <div className={styles.orbitInner} />
        <div className={styles.core}>
          <AudioLines className="size-8" />
        </div>
      </div>

      <div className="relative grid gap-3 px-4 pb-4 sm:px-6 sm:pb-6">
        <div className={`${styles.question} rounded-xl border border-slate-700/80 bg-slate-900/90 px-4 py-3`}>
          <p className="text-xs font-semibold text-blue-300">Practice question</p>
          <p className="mt-1 text-sm font-medium leading-relaxed text-slate-100 sm:text-base">
            Tell me about a time you solved a difficult problem.
          </p>
        </div>
        <div className={`${styles.response} flex items-center justify-between gap-2 px-1 text-sm text-slate-300`}>
          <span className="flex items-center gap-2">
            <Mic aria-hidden="true" className="size-4 shrink-0 text-blue-300" />
            Sample response
          </span>
          <div className={styles.waveform} aria-hidden="true">
            {waveform.map((height, index) => (
              <span key={index} style={{ "--bar-height": `${height}%`, "--bar-delay": `${index * 45}ms` }} />
            ))}
          </div>
        </div>
        <div className={`${styles.feedback} flex items-start gap-3 rounded-xl border border-teal-300/20 bg-teal-300/10 px-4 py-3`}>
          <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-teal-300" />
          <div>
            <p className="flex items-center gap-1.5 text-sm font-semibold text-teal-200">
              Coaching feedback
              <Sparkles aria-hidden="true" className="size-3.5" />
            </p>
            <p className="mt-1 text-sm leading-relaxed text-slate-200">
              Good structure. Add a measurable result to show your impact.
            </p>
          </div>
        </div>
      </div>
    </figure>
  );
}
