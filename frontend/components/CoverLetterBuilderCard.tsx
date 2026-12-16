// frontend/components/CoverLetterBuilderCard.tsx
import Link from "next/link";
import { LuMail } from "react-icons/lu";
import ActionCard, { PillButton } from "@/components/applicant/ActionCard";

export default function CoverLetterBuilderCard() {
  return (
    <ActionCard
      icon={<LuMail />}
      title="Cover Letter Builder"
      description="Write an ATS-friendly cover letter from one of 5 clean templates, then save it as a PDF."
    >
      <PillButton asChild>
        <Link href="/applicant/cover-letter-templates">Build my Cover Letter</Link>
      </PillButton>
    </ActionCard>
  );
}