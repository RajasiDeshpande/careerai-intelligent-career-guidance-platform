import { ChartNoAxesCombined, CodeXml, Cpu, ScanFace } from "lucide-react";
import styles from "./profile-illustration.module.css";

export default function ProfileIllustration() {
  return (
    <div className={styles.panel} aria-hidden="true">
      <div className={styles.constellation}>
        <div className={styles.orbit} />
        <div className={styles.innerOrbit} />
        <div className={styles.core}>
          <ScanFace className="size-10 stroke-[1.35] sm:size-14" />
        </div>
        <div className={`${styles.tile} ${styles.code}`}>
          <CodeXml className="size-5 sm:size-6" />
        </div>
        <div className={`${styles.tile} ${styles.chip}`}>
          <Cpu className="size-5 sm:size-6" />
        </div>
        <div className={`${styles.tile} ${styles.chart}`}>
          <ChartNoAxesCombined className="size-5 sm:size-6" />
        </div>
      </div>
    </div>
  );
}
