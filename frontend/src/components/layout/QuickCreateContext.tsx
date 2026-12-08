"use client";

import * as React from "react";
import { createContext, useContext, useState } from "react";

export type QuickCreateEntity =
  | "lead"
  | "contact"
  | "company"
  | "deal"
  | "task"
  | "activity"
  | null;

interface QuickCreateContextValue {
  activeEntity: QuickCreateEntity;
  openCreate: (entity: Exclude<QuickCreateEntity, null>) => void;
  closeCreate: () => void;
}

const QuickCreateContext = createContext<QuickCreateContextValue | undefined>(
  undefined
);

export function QuickCreateProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [activeEntity, setActiveEntity] = useState<QuickCreateEntity>(null);

  return (
    <QuickCreateContext.Provider
      value={{
        activeEntity,
        openCreate: (entity) => setActiveEntity(entity),
        closeCreate: () => setActiveEntity(null),
      }}
    >
      {children}
    </QuickCreateContext.Provider>
  );
}

export function useQuickCreate() {
  const ctx = useContext(QuickCreateContext);
  if (!ctx) {
    throw new Error("useQuickCreate must be used within QuickCreateProvider");
  }
  return ctx;
}
