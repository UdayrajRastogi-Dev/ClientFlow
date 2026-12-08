"use client";

import { useQuickCreate } from "./QuickCreateContext";
import { LeadFormModal } from "@/components/leads/LeadFormModal";
import { ContactFormModal } from "@/components/contacts/ContactFormModal";
import { CompanyFormModal } from "@/components/companies/CompanyFormModal";
import { DealFormModal } from "@/components/deals/DealFormModal";
import { TaskFormModal } from "@/components/tasks/TaskFormModal";
import { ActivityFormModal } from "@/components/activities/ActivityFormModal";

export function GlobalQuickCreateModals() {
  const { activeEntity, closeCreate } = useQuickCreate();

  return (
    <>
      <LeadFormModal
        open={activeEntity === "lead"}
        onOpenChange={(open) => !open && closeCreate()}
      />
      <ContactFormModal
        open={activeEntity === "contact"}
        onOpenChange={(open) => !open && closeCreate()}
      />
      <CompanyFormModal
        open={activeEntity === "company"}
        onOpenChange={(open) => !open && closeCreate()}
      />
      <DealFormModal
        open={activeEntity === "deal"}
        onOpenChange={(open) => !open && closeCreate()}
      />
      <TaskFormModal
        open={activeEntity === "task"}
        onOpenChange={(open) => !open && closeCreate()}
      />
      <ActivityFormModal
        open={activeEntity === "activity"}
        onOpenChange={(open) => !open && closeCreate()}
      />
    </>
  );
}
