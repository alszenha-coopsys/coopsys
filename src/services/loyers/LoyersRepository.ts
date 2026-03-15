import type { LoyersData } from "../../core/coopsys";

export interface LoyersRepository {
  load(): LoyersData;
  save(data: LoyersData): void;
}

