import { toNumber } from "../../core/coopsys";
import type { LoyersData } from "../../core/coopsys";
import type { LoyersRepository } from "./LoyersRepository";
import { localLoyersRepository } from "./localLoyersRepository";

let loyersRepository: LoyersRepository = localLoyersRepository;

export function configureLoyersRepository(repository: LoyersRepository) {
  loyersRepository = repository;
}

export function loadLoyersData(): LoyersData {
  return loyersRepository.load();
}

export function saveLoyersData(data: LoyersData): void {
  loyersRepository.save(data);
}

export function computeRevenuNetAnnuelFromLoyers(): number {
  const loyers = loyersRepository.load();
  const revenuBailMensuel = loyers.unites.reduce((acc, unit) => acc + toNumber(unit.loyerBail), 0);
  const rabaisMensuel = loyers.unites.reduce((acc, unit) => acc + toNumber(unit.rabaisMembre), 0);
  return (revenuBailMensuel - rabaisMensuel) * 12;
}

