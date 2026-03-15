import type { AdminParamsData } from "../../core/coopsys";
import type { AdministrationRepository } from "./AdministrationRepository";
import { localAdministrationRepository } from "./localAdministrationRepository";

let administrationRepository: AdministrationRepository = localAdministrationRepository;

export function configureAdministrationRepository(repository: AdministrationRepository) {
  administrationRepository = repository;
}

export function loadAdministrationData(): AdminParamsData {
  return administrationRepository.load();
}

export function saveAdministrationData(data: AdminParamsData): void {
  administrationRepository.save(data);
}

export function clearAdministrationData(): void {
  administrationRepository.clear();
}

