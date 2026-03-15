import {
  STORAGE_KEY_ADMIN,
  loadAdminFromStorage,
  removeStorageKey,
  saveAdminToStorage,
} from "../../core/coopsys";
import type { AdministrationRepository } from "./AdministrationRepository";

export const localAdministrationRepository: AdministrationRepository = {
  load: () => loadAdminFromStorage(),
  save: (data) => saveAdminToStorage(data),
  clear: () => removeStorageKey(STORAGE_KEY_ADMIN),
};

