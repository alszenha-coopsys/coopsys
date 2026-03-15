import type { BudgetData } from "../../pages/budget/budgetDomain";
import type { BudgetRepository } from "./BudgetRepository";
import { localBudgetRepository } from "./localBudgetRepository";

let budgetRepository: BudgetRepository = localBudgetRepository;

export function configureBudgetRepository(repository: BudgetRepository) {
  budgetRepository = repository;
}

export function loadBudgetData(): BudgetData {
  return budgetRepository.load();
}

export function saveBudgetData(data: BudgetData): void {
  budgetRepository.save(data);
}

