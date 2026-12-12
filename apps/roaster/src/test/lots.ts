import type { CatalogueLot } from "@/lib/lots";

/** Catalogue rows matching the seed data, for tests. */
function lot(overrides: Partial<CatalogueLot> & Pick<CatalogueLot, "id" | "code">): CatalogueLot {
  return {
    region: "Huila",
    variety: "Caturra",
    process: "washed",
    altitude_masl: 1750,
    sca_score: 86,
    total_bags: 120,
    free_bags: 46,
    reserved_bags: 74,
    stage: "on_the_water",
    farm_name: "Finca El Mirador",
    producer_type: "farm",
    country_code: "CO",
    export_month: "2026-11-01",
    departed_on: "2026-11-20",
    eta_on: "2027-01-08",
    arrived_on: null,
    ...overrides,
  };
}

export const HUILA = lot({ id: "huila", code: "HUI-2611-01" });
export const NARINO = lot({
  id: "narino",
  code: "NAR-2701-01",
  region: "Nariño",
  variety: "Castillo",
  process: "honey",
  altitude_masl: 1900,
  sca_score: 85.5,
  total_bags: 80,
  free_bags: 80,
  reserved_bags: 0,
  stage: "at_origin",
  farm_name: "Asociación Cafés del Galeras",
  producer_type: "cooperative",
  export_month: "2027-01-01",
  departed_on: null,
  eta_on: null,
});
export const CAUCA = lot({
  id: "cauca",
  code: "CAU-2701-01",
  region: "Cauca",
  variety: "Pink Bourbon",
  process: "natural",
  altitude_masl: 1820,
  sca_score: 88,
  total_bags: 20,
  free_bags: 6,
  reserved_bags: 14,
  stage: "at_origin",
  farm_name: "Finca La Esperanza",
  export_month: "2027-01-01",
  departed_on: null,
  eta_on: null,
});
export const TOLIMA = lot({
  id: "tolima",
  code: "TOL-2609-01",
  region: "Tolima",
  variety: "Excelso blend",
  altitude_masl: 1600,
  sca_score: 83,
  total_bags: 275,
  free_bags: 140,
  reserved_bags: 135,
  stage: "in_store",
  farm_name: "Cooperativa del Tolima",
  producer_type: "cooperative",
  export_month: "2026-09-01",
  eta_on: "2026-10-30",
  arrived_on: "2026-10-28",
});
export const SOLD_OUT = lot({
  id: "sold-out",
  code: "ANT-2609-02",
  region: "Antioquia",
  variety: "Castillo",
  total_bags: 50,
  free_bags: 0,
  reserved_bags: 50,
  stage: "in_store",
  farm_name: "Finca Santa Rita",
});

export const CATALOGUE = [HUILA, NARINO, CAUCA, TOLIMA, SOLD_OUT];
