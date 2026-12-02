import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Code2 } from "lucide-react";
import styles from "./algonauts.module.css";

export const metadata = {
  title: "Team AlgoNauts | CareerAI",
};

const teamMembers = [
  {
    name: "Priyanshu Panwar",
    department: "CSE",
    photo: "/team/priyanshu.jpeg",
    accent: "#45f0d4",
  },
  {
    name: "Rajasi Deshpande",
    department: "CSE",
    photo: "/team/rajasi.jpeg",
    accent: "#ff7ac8",
  },
  {
    name: "Pushkar Chhokar",
    department: "CSE",
    photo: "/team/pushkar.jpeg",
    accent: "#ffd166",
  },
  {
    name: "Samraddhi Joshi",
    department: "CSE",
    photo: "/team/samraddhi.jpeg",
    accent: "#8fff88",
  },
  {
    name: "Rohit Kumawat",
    department: "CSE",
    photo: "/team/rohit.png",
    accent: "#9b8cff",
  },
];

export default function AlgoNautsPage() {
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <Link href="/" className={styles.backLink} aria-label="Back to landing page">
          <ArrowLeft className="size-4" aria-hidden="true" />
          <span>Back to Home</span>
        </Link>

        <p className={styles.eyebrow}>CareerAI Creators</p>
        <h1 className={styles.title}>
          Team{" "}
          <span className={styles.word} tabIndex={0}>
            AlgoNauts
          </span>
        </h1>
        <p className={styles.subtitle}>
          The builders behind CareerAI, shaping intelligent career guidance.
        </p>
      </header>

      <section aria-label="AlgoNauts team members" className={styles.teamGrid}>
        {teamMembers.map((member) => (
          <article
            key={member.name}
            className={styles.profileCard}
            style={{ "--card-accent": member.accent }}
          >
            <div className={styles.photoShell}>
              <Image
                src={member.photo}
                alt={member.name}
                fill
                sizes="(min-width: 1080px) 20vw, (min-width: 640px) 50vw, 100vw"
                className={styles.photo}
              />
              <div className={styles.photoShine} aria-hidden="true" />
            </div>

            <div className={styles.cardBody}>
              <h2>{member.name}</h2>
              <span className={styles.departmentPill}>
                <Code2 className={styles.departmentIcon} aria-hidden="true" />
                {member.department}
              </span>
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}
