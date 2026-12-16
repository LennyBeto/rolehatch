// frontend/components/CVBuilderCard.tsx
import Link from "next/link";
import { LuLayoutTemplate } from "react-icons/lu";
import ActionCard, { PillButton } from "@/components/applicant/ActionCard";

export default function CVBuilderCard() {
  return (
    <ActionCard
      icon={<LuLayoutTemplate />}
      title="ATS-ready CV templates"
      description="Upload a PDF or Google Doc and convert it into one of 5 ATS-friendly templates."
    >
      <PillButton asChild>
        <Link href="/applicant/cv-templates">Build my CV</Link>
      </PillButton>
    </ActionCard>
  );
}