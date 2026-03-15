import { loadLoyersFromStorage, saveLoyersToStorage } from "../../core/coopsys";
import type { LoyersRepository } from "./LoyersRepository";

export const localLoyersRepository: LoyersRepository = {
  load: () => loadLoyersFromStorage(),
  save: (data) => saveLoyersToStorage(data),
};

