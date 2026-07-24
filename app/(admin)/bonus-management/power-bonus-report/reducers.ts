import { createBonusTier, createInitialTierList } from "./factories";
import { BonusTierForm } from "./types";

type TierField = Exclude<keyof BonusTierForm, "id">;

type TierAction =
  | { type: "add" }
  | { type: "remove"; id: string }
  | { type: "update"; id: string; field: TierField; value: number }
  | { type: "setAll"; tiers: BonusTierForm[] }
  | { type: "reset" };

export const tierReducer = (state: BonusTierForm[], action: TierAction): BonusTierForm[] => {
  switch (action.type) {
    case "add":
      return [...state, createBonusTier()];
    case "remove":
      return state.filter((tier) => tier.id !== action.id);
    case "update":
      return state.map((tier) =>
        tier.id === action.id ? { ...tier, [action.field]: action.value } : tier
      );
    case "setAll":
      return action.tiers;
    case "reset":
      return createInitialTierList();
    default:
      return state;
  }
};

export const tierActions = {
  add: (): TierAction => ({ type: "add" }),
  remove: (id: string): TierAction => ({ type: "remove", id }),
  update: (id: string, field: TierField, value: number): TierAction => ({
    type: "update",
    id,
    field,
    value,
  }),
  setAll: (tiers: BonusTierForm[]): TierAction => ({ type: "setAll", tiers }),
  reset: (): TierAction => ({ type: "reset" }),
};
