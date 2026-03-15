import { loadBudget, saveBudget } from "../../pages/budget/budgetDomain";
import type { BudgetRepository } from "./BudgetRepository";

export const localBudgetRepository: BudgetRepository = {
  load: () => loadBudget(),
  save: (data) => saveBudget(data),
};

