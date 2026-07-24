import { INITIAL_ASSIGN_FORM, INITIAL_CONFIG_FORM, INITIAL_PAYOUT_FORM, INITIAL_QUERY_FORM } from "./constants";
import {
  BonusTierForm,
  PowerBonusAssignmentForm,
  PowerBonusConfigForm,
  PowerBonusPayoutForm,
  PowerBonusQueryForm,
} from "./types";

export const createBonusTier = (id: string = Date.now().toString()): BonusTierForm => ({
  id,
  minSelections: 0,
  maxSelections: 0,
  rateLowMargin: 0,
  rateHighMargin: 0,
});

export const createInitialTierList = (): BonusTierForm[] => [createBonusTier("1")];

export const createInitialConfigForm = (): PowerBonusConfigForm => ({ ...INITIAL_CONFIG_FORM });

export const createInitialAssignForm = (): PowerBonusAssignmentForm => ({ ...INITIAL_ASSIGN_FORM });

export const createInitialQueryForm = (): PowerBonusQueryForm => ({ ...INITIAL_QUERY_FORM });

export const createInitialPayoutForm = (): PowerBonusPayoutForm => ({ ...INITIAL_PAYOUT_FORM });
