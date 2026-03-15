import type { AdminParamsData } from "../../core/coopsys";

export interface AdministrationRepository {
  load(): AdminParamsData;
  save(data: AdminParamsData): void;
  clear(): void;
}

