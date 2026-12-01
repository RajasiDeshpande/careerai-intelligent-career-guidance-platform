"use client";

import styles from "./voice-orb.module.css";

const STATE_CLASS_MAP = {
  INITIALIZING: styles.stateInitializing,
  LISTENING: styles.stateListening,
  PROCESSING: styles.stateProcessing,
  GENERATING_RESPONSE: styles.stateProcessing,
  AI_SPEAKING: styles.stateSpeaking,
  PAUSED: styles.statePaused,
  RECONNECTING: styles.stateReconnecting,
  ERROR: styles.stateError,
  COMPLETED: styles.stateCompleted,
};

export default function VoiceOrb({ state, aiLevel = 0, micLevel = 0 }) {
  const isAiSpeaking = state === "AI_SPEAKING";
  const isListening = state === "LISTENING";
  const amplitude = isAiSpeaking ? aiLevel : isListening ? micLevel : 0;
  const clamped = Math.min(1, Math.max(0, amplitude));

  const coreScale = isAiSpeaking || (isListening && clamped > 0.03) ? 1 + clamped * 0.24 : 1;
  const ringScale = 1 + clamped * 0.55;
  const ringOpacity = isAiSpeaking || (isListening && clamped > 0.03) ? 0.28 + clamped * 0.65 : 0.14;

  const stateClass = STATE_CLASS_MAP[state] || "";

  return (
    <div
      className={`${styles.orbStage} ${stateClass}`}
      role="status"
      aria-label={`AI interviewer voice orb: ${state.toLowerCase().replace(/_/g, " ")}`}
    >
      <div
        aria-hidden="true"
        className={styles.outerRing}
        style={{
          transform: `scale(${ringScale})`,
          opacity: ringOpacity,
          background: isAiSpeaking
            ? "radial-gradient(circle, rgba(56, 189, 248, 0.35), transparent 68%)"
            : "radial-gradient(circle, rgba(59, 130, 246, 0.25), transparent 68%)",
        }}
      />
      <div
        aria-hidden="true"
        className={styles.orbCore}
        style={{ transform: `scale(${coreScale})` }}
      >
        <div className={styles.orbInnerGlow} />
      </div>
    </div>
  );
}

