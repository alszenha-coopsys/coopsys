import type { BudgetData } from "../../pages/budget/budgetDomain";

export interface BudgetRepository {
  load(): BudgetData;
  save(data: BudgetData): void;
}

