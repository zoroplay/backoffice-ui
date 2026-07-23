import {
  DELETEREQUEST,
  GETREQUEST,
  POSTREQUEST,
  PUTREQUEST,
} from "@/utils/base_request";
import {
  asRecord,
  clientId,
  emptyPagination,
  paginationFrom,
  toNumber,
  type Pagination,
} from "@/app/(admin)/tickets/components/ticketApiHelpers";

export type RuleCondition = {
  field: string;
  operator: string;
  value: string;
};

export type RuleJson = {
  operator: string;
  conditions: RuleCondition[];
};

export type BonusOption = {
  id: string;
  name: string;
};

export type SegmentRecord = {
  id: string;
  code: string;
  name: string;
  description: string;
  message: string;
  bonusId: string;
  isDynamic: boolean;
  ruleJson: RuleJson;
};

export type SegmentDraft = {
  id: string;
  code: string;
  name: string;
  description: string;
  message: string;
  bonusId: string;
  isDynamic: boolean;
  ruleJson: RuleJson;
};

export type SegmentMember = {
  id: string;
  userId: string;
  username: string;
  status: string;
};

export type TriggerRecord = {
  id: string;
  code: string;
  name: string;
  description: string;
  eventRoutingKey: string;
  message: string;
  bonusId: string;
  maxAwardsPerUser: number;
  active: boolean;
  ruleJson: RuleJson;
};

export type TriggerDraft = {
  id: string;
  code: string;
  name: string;
  description: string;
  eventRoutingKey: string;
  message: string;
  bonusId: string;
  maxAwardsPerUser: number;
  active: boolean;
  ruleJson: RuleJson;
};

export type TriggerTemplate = {
  code: string;
  name: string;
  description: string;
  eventRoutingKey: string;
  message: string;
  ruleJson: RuleJson;
};

const crmSegmentFields = [
  { label: "Days Since Last Login", value: "days_since_last_login" },
  { label: "Account Status", value: "account_status" },
  { label: "Bet Type", value: "bet_type" },
  { label: "Total Legs", value: "total_legs" },
  { label: "Bet Status", value: "bet_status" },
  { label: "Status", value: "status" },
  { label: "Lost Legs", value: "lost_legs" },
  { label: "Account Segment", value: "account_segment" },
  { label: "Deposit Amount", value: "deposit_amount" },
  { label: "Deposits This Month", value: "deposits_this_month" },
  { label: "Friend Deposit Amount", value: "friend_deposit_amount" },
  { label: "First Lifetime Bet", value: "is_first_lifetime_bet" },
  { label: "Stake Amount", value: "stake_amount" },
  { label: "Total Goals", value: "total_goals" },
  { label: "Market Type", value: "market_type" },
  { label: "Cashout Amount", value: "cashout_amount" },
  { label: "Cashout Type", value: "cashout_type" },
  { label: "Gateway Provider", value: "gateway_provider" },
  { label: "Weekly Sports Wager Total", value: "weekly_sports_wager_total" },
  { label: "Weekly Settled Tickets", value: "weekly_settled_tickets" },
  { label: "New Real Balance", value: "new_real_balance" },
  { label: "New Bonus Balance", value: "new_bonus_balance" },
  { label: "Deposits Lifetime", value: "deposits_lifetime" },
  { label: "New Segment", value: "new_segment" },
  { label: "Old Segment", value: "old_segment" },
  { label: "Pending Total Legs", value: "pending_total_legs" },
  { label: "Pending Potential Payout", value: "pending_potential_payout" },
  { label: "Error Code", value: "error_code" },
  { label: "Attempted Amount", value: "attempted_amount" },
  { label: "Affiliate Tag", value: "affiliate_tag" },
  { label: "Score Differential", value: "score_differential" },
  { label: "Match Time Minutes", value: "match_time_minutes" },
  { label: "Return Amount", value: "return_amount" },
  { label: "Casino Spins This Month", value: "casino_spins_this_month" },
  { label: "Birthday Today", value: "is_birthday_today" },
  { label: "KYC Status", value: "kyc_status" },
  { label: "Weekly Net Loss", value: "weekly_net_loss" },
  { label: "Game ID", value: "game_id" },
  { label: "Live Bet Percentage", value: "live_bet_percentage" },
  { label: "Acca Percentage", value: "acca_percentage" },
  { label: "Days Since Last Bet", value: "days_since_last_bet" },
  { label: "Lifetime Deposit", value: "lifetime_deposit" },
  { label: "Average Stake", value: "average_stake" },
  { label: "Total Bets", value: "total_bets" },
  { label: "Consecutive Wins", value: "consecutive_wins" },
  { label: "Consecutive Losses", value: "consecutive_losses" },
] as const;

export const segmentFields = [...crmSegmentFields];

export const segmentOperatorOptions = [
  { label: ">=", value: ">=" },
  { label: "<=", value: "<=" },
  { label: ">", value: ">" },
  { label: "<", value: "<" },
  { label: "=", value: "=" },
  { label: "!=", value: "!=" },
  { label: "IN", value: "IN" },
];

export const triggerOperatorOptions = [
  { label: ">=", value: ">=" },
  { label: "<=", value: "<=" },
  { label: ">", value: ">" },
  { label: "<", value: "<" },
  { label: "==", value: "==" },
  { label: "!=", value: "!=" },
  { label: "IN", value: "IN" },
];

export const triggerEventOptions = [
  { label: "Deposit Success", value: "crm.DepositSuccess" },
  { label: "Deposit Failed", value: "crm.DepositFailed" },
  { label: "Withdrawal Cancelled", value: "crm.WithdrawalCancelled" },
  { label: "Bet Settlement (Real)", value: "crm.BetSettlement.real" },
  { label: "Bet Settlement (Simulation)", value: "crm.BetSettlement.simulation" },
  { label: "Bet Settlement (Cashout)", value: "crm.BetSettlement.cashout" },
  { label: "Casino", value: "crm.casino" },
  { label: "User Registered", value: "crm.UserRegistered" },
  { label: "Login Success", value: "crm.LoginSuccess" },
  { label: "CRM Betslip Abandoned", value: "crm.BetslipAbandoned" },
  { label: "Sports Bet Settled", value: "sports.bet.settled" },
  { label: "System Weekly Cron", value: "system.weekly.cron" },
];

export const triggerTemplates: TriggerTemplate[] = [
  {
    code: "JET_RANGER",
    name: "7-Day JetRanger Reactivation",
    description: "7-Day JetRanger Reactivation",
    eventRoutingKey: "",
    message: "We miss you! Here is NGN 1,000 on us to play JetRanger today!",
    ruleJson: {
      operator: "AND",
      conditions: [
        { field: "days_since_last_login", operator: "==", value: "7" },
        { field: "account_status", operator: "==", value: "Active" },
      ],
    },
  },
  {
    code: "ACCA_INSURANCE",
    name: "Weekend Acca Insurance (7+ Legs)",
    description: "Refund stake when one leg loses on a 3+ fold acca",
    eventRoutingKey: "crm.BetSettlement.real",
    message: "So close! 1-Cut ruined your ticket. Here is your NGN 5,000 stake back as a Free Bet.",
    ruleJson: {
      operator: "AND",
      conditions: [
        { field: "bet_type", operator: "==", value: "ACCA" },
        { field: "total_legs", operator: ">=", value: "3" },
        { field: "bet_status", operator: "==", value: "LOST" },
        { field: "lost_legs", operator: "==", value: "1" },
      ],
    },
  },
  {
    code: "VIP_DEPOSIT",
    name: "Monthly VIP Deposit Match",
    description: "Reward VIP players on monthly deposit",
    eventRoutingKey: "crm.DepositSuccess",
    message: "Thank you for your deposit! NGN 50,000 Real Cash has been added to your withdrawable balance.",
    ruleJson: {
      operator: "AND",
      conditions: [
        { field: "account_segment", operator: "==", value: "VIP_GOLD" },
        { field: "deposit_amount", operator: ">=", value: "100000" },
        { field: "deposits_this_month", operator: "==", value: "0" },
      ],
    },
  },
  {
    code: "REFERRAL_BOUNTY",
    name: "Viral Bounty (NGN 5k Deposit Hurdle)",
    description: "Reward referrer when referred player deposits",
    eventRoutingKey: "crm.DepositSuccess",
    message: "Your friend just funded their account! Here is your NGN 2,000 Free Bet Bounty.",
    ruleJson: {
      operator: "AND",
      conditions: [{ field: "friend_deposit_amount", operator: ">=", value: "5000" }],
    },
  },
  {
    code: "RISK_FREE_FIRST_BET",
    name: "Risk-Free First Bet (Up to NGN 50k)",
    description: "Refund first losing bet as a free bet",
    eventRoutingKey: "crm.BetSettlement.real",
    message: "Tough luck on your first bet! We've refunded your NGN 20,000 stake as a Free Bet. Try again!",
    ruleJson: {
      operator: "AND",
      conditions: [
        { field: "is_first_lifetime_bet", operator: "==", value: "true" },
        { field: "status", operator: "==", value: "Loss" },
        { field: "stake_amount", operator: ">=", value: "1000" },
      ],
    },
  },
  {
    code: "BORE_DRAW",
    name: "Bore Draw Justice Refund (0-0)",
    description: "Refund qualifying correct score bets on 0-0 result",
    eventRoutingKey: "crm.BetSettlement.real",
    message: "Bore Draw! The match ended 0-0, so we've VOIDED your losing bet and returned your NGN 5,000 stake. Better luck next time!",
    ruleJson: {
      operator: "AND",
      conditions: [
        { field: "total_goals", operator: "==", value: "0" },
        { field: "status", operator: "==", value: "Loss" },
        { field: "market_type", operator: "==", value: "Correct_Score" },
      ],
    },
  },
  {
    code: "CASHOUT_TRAP",
    name: "Post-Cashout Turnover Trap",
    description: "Reward players after qualifying cashout",
    eventRoutingKey: "crm.BetSettlement.real",
    message: "",
    ruleJson: {
      operator: "AND",
      conditions: [
        { field: "cashout_amount", operator: ">=", value: "10000" },
        { field: "cashout_type", operator: "==", value: "Full" },
      ],
    },
  },
  {
    code: "SGM_INSURANCE",
    name: "Marquee Match SGM Insurance",
    description: "Insure same game multi tickets",
    eventRoutingKey: "crm.BetSettlement.real",
    message: "",
    ruleJson: {
      operator: "AND",
      conditions: [
        { field: "bet_type", operator: "==", value: "SAME_GAME_MULTI" },
        { field: "total_legs", operator: ">=", value: "4" },
        { field: "status", operator: "==", value: "Loss" },
        { field: "lost_legs", operator: "==", value: "1" },
      ],
    },
  },
  {
    code: "WITHDRAWAL_CANCEL",
    name: "Withdrawal Cancellation Hook (10% Casino Bonus)",
    description: "Reward players who cancel withdrawals",
    eventRoutingKey: "crm.WithdrawalCancelled",
    message: "Waiting for your withdrawal? Cancel it now and we'll instantly add a 10% Casino Bonus to your balance!",
    ruleJson: {
      operator: "AND",
      conditions: [{ field: "cancelled_amount", operator: ">=", value: "50000" }],
    },
  },
  {
    code: "FREE_BET_CLUB",
    name: "Weekly Free Bet Club (NGN 50k Target)",
    description: "Reward players who meet weekly wagering targets",
    eventRoutingKey: "crm.BetSettlement.real",
    message: "Welcome to the Club! You smashed last week's target. Here is your NGN 5,000 Free Bet to kickstart the new week!",
    ruleJson: {
      operator: "AND",
      conditions: [
        { field: "weekly_sports_wager_total", operator: ">=", value: "50000" },
        { field: "weekly_settled_tickets", operator: ">=", value: "5" },
      ],
    },
  },
  {
    code: "GATEWAY_TOPUP",
    name: "5% Direct Transfer Top-Up",
    description: "Reward deposits through preferred payment routes",
    eventRoutingKey: "crm.DepositSuccess",
    message: "Deposit Successful! We've added a NGN 2,500 Free Bet to your account for using our preferred payment method.",
    ruleJson: {
      operator: "AND",
      conditions: [
        { field: "gateway_provider", operator: "IN", value: "Moniepoint, Opay, Crypto_USDT" },
        { field: "deposit_amount", operator: ">=", value: "2000" },
      ],
    },
  },
  {
    code: "ZERO_BALANCE",
    name: "Zero-Balance 1-Hour Reload",
    description: "Offer reload incentive after balance reaches zero",
    eventRoutingKey: "crm.DepositSuccess",
    message: "Don't let the action stop! Deposit in the next 60 minutes and we'll match it by 50% up to NGN 20,000.",
    ruleJson: {
      operator: "AND",
      conditions: [
        { field: "new_real_balance", operator: "==", value: "0" },
        { field: "new_bonus_balance", operator: "==", value: "0" },
        { field: "deposits_lifetime", operator: ">", value: "0" },
      ],
    },
  },
  {
    code: "VIP_UPGRADE",
    name: "Diamond Tier Welcome Gift",
    description: "Reward players after VIP tier upgrade",
    eventRoutingKey: "crm.DepositSuccess",
    message: "Welcome to Diamond Status. We've deposited NGN 250,000 Real Cash into your account as a welcome gift. Your dedicated VIP Manager will be in touch shortly.",
    ruleJson: {
      operator: "AND",
      conditions: [
        { field: "new_segment", operator: "==", value: "VIP_DIAMOND" },
        { field: "old_segment", operator: "==", value: "VIP_GOLD" },
      ],
    },
  },
  {
    code: "ABANDONED_SLIP",
    name: "Accumulator Abandonment Recovery",
    description: "Recover abandoned accumulator bet slips",
    eventRoutingKey: "",
    message: "Your 8-Leg Acca is waiting! Finish placing your bet in the next hour and we'll boost your payout by 15%!",
    ruleJson: {
      operator: "AND",
      conditions: [
        { field: "pending_total_legs", operator: ">=", value: "5" },
        { field: "pending_potential_payout", operator: ">=", value: "50000" },
      ],
    },
  },
  {
    code: "FAILED_DEPOSIT",
    name: "Gateway Failure Retry Incentive",
    description: "Incentivize deposit retry after failed payment",
    eventRoutingKey: "crm.DepositSuccess",
    message: "Looks like the bank network is acting up! Try depositing via Direct Bank Transfer instead. If you try again in the next hour, we'll add a 20% Bonus to your deposit to make up for the hassle!",
    ruleJson: {
      operator: "AND",
      conditions: [
        { field: "error_code", operator: "IN", value: "Gateway_Timeout, Network_Error, 3DS_Failed" },
        { field: "attempted_amount", operator: ">=", value: "1000" },
      ],
    },
  },
  {
    code: "AFFILIATE_VIP",
    name: "Exclusive 200% Match (Austin's VIPs)",
    description: "Reward first deposits from selected affiliate tag",
    eventRoutingKey: "crm.DepositSuccess",
    message: "",
    ruleJson: {
      operator: "AND",
      conditions: [
        { field: "deposits_lifetime", operator: "==", value: "1" },
        { field: "affiliate_tag", operator: "==", value: "AUSTIN_VIP" },
        { field: "deposit_amount", operator: ">=", value: "5000" },
      ],
    },
  },
  {
    code: "LIVE_BOOST",
    name: "Live Match Comeback Boost",
    description: "Offer boost during qualifying live match states",
    eventRoutingKey: "",
    message: "",
    ruleJson: {
      operator: "AND",
      conditions: [
        { field: "score_differential", operator: "<=", value: "-2" },
        { field: "match_time_minutes", operator: "<", value: "75" },
        { field: "market_type", operator: "==", value: "Match_Winner" },
      ],
    },
  },
  {
    code: "BAD_BEAT",
    name: "JetRanger Bad Beat Intervention",
    description: "Reward casino players after losing streak",
    eventRoutingKey: "crm.BetSettlement.real",
    message: "Rough streak! Here are 10 Free Spins to get you back in the game.",
    ruleJson: {
      operator: "AND",
      conditions: [
        { field: "consecutive_losses", operator: ">=", value: "7" },
        { field: "game_id", operator: "==", value: "jetranger_v1" },
        { field: "stake_amount", operator: ">", value: "100" },
      ],
    },
  },
  {
    code: "CROSS_SELL",
    name: "Sports Winner Casino Bridge",
    description: "Cross-sell casino after sports winnings",
    eventRoutingKey: "crm.BetSettlement.real",
    message: "",
    ruleJson: {
      operator: "AND",
      conditions: [
        { field: "status", operator: "==", value: "Win" },
        { field: "return_amount", operator: ">=", value: "10000" },
        { field: "casino_spins_this_month", operator: "==", value: "0" },
      ],
    },
  },
  {
    code: "BIRTHDAY",
    name: "VIP Platinum Birthday Sweep",
    description: "Reward VIP players on birthday",
    eventRoutingKey: "crm.DepositSuccess",
    message: "Happy Birthday from Sportsbookengine! As a Platinum member, we've dropped NGN 50,000 Real Cash into your account. No strings attached. Have a great day!",
    ruleJson: {
      operator: "AND",
      conditions: [
        { field: "is_birthday_today", operator: "==", value: "true" },
        { field: "account_segment", operator: "==", value: "VIP_PLATINUM" },
        { field: "kyc_status", operator: "==", value: "Approved" },
      ],
    },
  },
  {
    code: "CASHBACK",
    name: "VIP Gold Monday Cashback",
    description: "Reward VIP Gold players with weekly cashback",
    eventRoutingKey: "crm.BetSettlement.real",
    message: "Tough week on the pitch! We've credited NGN 80,000 Cashback to your Real Wallet to kick off your Monday.",
    ruleJson: {
      operator: "AND",
      conditions: [
        { field: "weekly_net_loss", operator: ">", value: "50000" },
        { field: "account_segment", operator: "==", value: "VIP_GOLD" },
      ],
    },
  },
];

function responseFailed(value: unknown) {
  const body = asRecord(value);
  return body.success === false || body.status === false;
}

function responseMessage(value: unknown, fallback: string) {
  const body = asRecord(value);
  return (
    body.message ||
    body.error ||
    asRecord(body.data).message ||
    asRecord(body.data).error ||
    fallback
  );
}

function buildQuery(value: Record<string, unknown>) {
  const params = new URLSearchParams();

  for (const [key, entry] of Object.entries(value)) {
    if (entry === undefined || entry === null || entry === "") continue;
    params.set(key, String(entry));
  }

  return params.toString();
}

function normalizeResponseList(value: unknown, keys: string[] = []) {
  const body = asRecord(value);
  const data = body.data !== undefined ? body.data : body;
  const nested = asRecord(data);

  if (Array.isArray(data)) return data;
  if (Array.isArray(nested.data)) return nested.data;
  if (Array.isArray(nested.items)) return nested.items;

  for (const key of keys) {
    if (Array.isArray(body[key])) return body[key];
    if (Array.isArray(nested[key])) return nested[key];
  }

  return [];
}

function cloneCondition(condition?: Partial<RuleCondition>): RuleCondition {
  return {
    field: String(condition?.field ?? ""),
    operator: String(condition?.operator ?? ">="),
    value:
      condition?.value === undefined || condition?.value === null
        ? ""
        : Array.isArray(condition.value)
          ? condition.value.join(", ")
          : String(condition.value),
  };
}

function normalizeRuleJson(
  value: unknown,
  equalityOperator: "=" | "==" = "="
): RuleJson {
  let parsed = value;

  if (typeof value === "string") {
    try {
      parsed = JSON.parse(value);
    } catch {
      parsed = null;
    }
  }

  const record = asRecord(parsed);
  const rawConditions = Array.isArray(record.conditions) && record.conditions.length
    ? record.conditions
    : [{}];

  return {
    operator: String(record.operator ?? "AND"),
    conditions: rawConditions.map((item) => {
      const condition = asRecord(item);
      const operator =
        condition.operator === "==" && equalityOperator === "="
          ? "="
          : condition.operator === "=" && equalityOperator === "=="
            ? "=="
            : String(condition.operator ?? ">=");

      return cloneCondition({
        field: condition.field,
        operator,
        value: condition.value,
      });
    }),
  };
}

function normalizeActiveState(value: unknown) {
  if (value === undefined || value === null || value === "") return true;
  return (
    value === true ||
    value === 1 ||
    String(value).trim().toLowerCase() === "active" ||
    String(value).trim() === "1"
  );
}

function castConditionValue(value: string, operator: string) {
  if (value === "") return "";

  if (operator === "IN") {
    return value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }

  const numericValue = Number(value);
  return Number.isNaN(numericValue) ? value : numericValue;
}

function segmentBaseUrl(segmentId?: string) {
  const base = segmentId ? `/admin/crm/segments/${encodeURIComponent(segmentId)}` : "/admin/crm/segments";
  const query = buildQuery({
    clientId: clientId(),
    client_id: clientId(),
  });

  return `${base}?${query}`;
}

function triggerBaseUrl(triggerId?: string, extra?: Record<string, unknown>) {
  const base = triggerId
    ? `/admin/crm/campaign-triggers/${encodeURIComponent(triggerId)}`
    : "/admin/crm/campaign-triggers";
  const query = buildQuery({
    clientId: clientId(),
    client_id: clientId(),
    ...extra,
  });

  return query ? `${base}?${query}` : base;
}

export function emptySegmentDraft(): SegmentDraft {
  return {
    id: "",
    code: "",
    name: "",
    description: "",
    message: "",
    bonusId: "",
    isDynamic: true,
    ruleJson: {
      operator: "AND",
      conditions: [cloneCondition()],
    },
  };
}

export function emptyTriggerDraft(): TriggerDraft {
  return {
    id: "",
    code: "",
    name: "",
    description: "",
    eventRoutingKey: "",
    message: "",
    bonusId: "",
    maxAwardsPerUser: 1,
    active: true,
    ruleJson: {
      operator: "AND",
      conditions: [cloneCondition()],
    },
  };
}

export function normalizeSegment(value: unknown): SegmentRecord {
  const row = asRecord(value);

  return {
    id: String(row.id ?? row.uuid ?? row.segmentId ?? ""),
    code: String(row.code ?? ""),
    name: String(row.name ?? row.title ?? row.segmentName ?? ""),
    description: String(row.description ?? ""),
    message: String(row.message ?? ""),
    bonusId: String(row.bonusId ?? row.bonus_id ?? asRecord(row.bonus).id ?? ""),
    isDynamic: Boolean(row.isDynamic !== undefined ? row.isDynamic : row.is_dynamic),
    ruleJson: normalizeRuleJson(row.ruleJson ?? row.rule_json ?? row.rules, "="),
  };
}

export function normalizeTrigger(value: unknown): TriggerRecord {
  const row = asRecord(value);

  return {
    id: String(row.id ?? row.uuid ?? row.triggerId ?? row.campaignTriggerId ?? ""),
    code: String(row.code ?? ""),
    name: String(row.name ?? row.title ?? row.triggerName ?? ""),
    description: String(row.description ?? ""),
    eventRoutingKey: String(row.eventRoutingKey ?? row.event_routing_key ?? row.event ?? ""),
    message: String(row.message ?? ""),
    bonusId: String(row.bonusId ?? row.bonus_id ?? asRecord(row.bonus).id ?? ""),
    maxAwardsPerUser: toNumber(
      row.maxAwardsPerUser ?? row.max_awards_per_user ?? row.maxAwards,
      1
    ),
    active: normalizeActiveState(
      row.is_active !== undefined
        ? row.is_active
        : row.isActive !== undefined
          ? row.isActive
          : row.active !== undefined
            ? row.active
            : row.status
    ),
    ruleJson: normalizeRuleJson(row.ruleJson ?? row.rule_json ?? row.rules, "=="),
  };
}

export function segmentDraftFromRecord(value: SegmentRecord): SegmentDraft {
  return {
    id: value.id,
    code: value.code,
    name: value.name,
    description: value.description,
    message: value.message,
    bonusId: value.bonusId ? String(value.bonusId) : "",
    isDynamic: true,
    ruleJson: normalizeRuleJson(value.ruleJson, "="),
  };
}

export function triggerDraftFromRecord(value: TriggerRecord): TriggerDraft {
  return {
    id: value.id,
    code: value.code,
    name: value.name,
    description: value.description,
    eventRoutingKey: value.eventRoutingKey,
    message: value.message,
    bonusId: value.bonusId ? String(value.bonusId) : "",
    maxAwardsPerUser: Math.max(1, toNumber(value.maxAwardsPerUser, 1)),
    active: Boolean(value.active),
    ruleJson: normalizeRuleJson(value.ruleJson, "=="),
  };
}

export function buildSegmentPayload(draft: SegmentDraft, includeCode: boolean) {
  const payload: Record<string, unknown> = {
    clientId: clientId(),
    name: draft.name,
    description: draft.description,
    message: draft.message,
    bonusId: draft.bonusId || null,
    isDynamic: true,
    ruleJson: {
      operator: draft.ruleJson.operator || "AND",
      conditions: draft.ruleJson.conditions.map((condition) => ({
        field: condition.field,
        operator: condition.operator || ">=",
        value: castConditionValue(condition.value, condition.operator),
      })),
    },
  };

  if (includeCode) {
    payload.code = draft.code;
  }

  return payload;
}

export function buildTriggerPayload(draft: TriggerDraft, includeCode: boolean) {
  const payload: Record<string, unknown> = {
    clientId: clientId(),
    name: draft.name,
    description: draft.description,
    eventRoutingKey: draft.eventRoutingKey,
    message: draft.message,
    bonusId: draft.bonusId || null,
    bonusAmount: 0,
    maxAwardsPerUser: Math.max(1, toNumber(draft.maxAwardsPerUser, 1)),
    isActive: Boolean(draft.active),
    ruleJson: {
      operator: draft.ruleJson.operator || "AND",
      conditions: draft.ruleJson.conditions.map((condition) => ({
        field: condition.field,
        operator: condition.operator || ">=",
        value: castConditionValue(condition.value, condition.operator),
      })),
    },
  };

  if (includeCode) {
    payload.code = draft.code;
  }

  return payload;
}

export function eventLabel(value: string) {
  return triggerEventOptions.find((item) => item.value === value)?.label || value || "-";
}

export function truncateMessage(value: string, maxLength = 45) {
  if (!value) return "-";
  return value.length <= maxLength ? value : `${value.slice(0, maxLength).trim()}...`;
}

export async function fetchBonuses() {
  const response = await GETREQUEST<unknown>(
    `/admin/bonus/list?${buildQuery({ clientId: clientId() })}`
  );

  if (!response.ok || responseFailed(response.data)) {
    throw new Error(response.error ?? responseMessage(response.data, "Unable to fetch bonuses"));
  }

  const body = asRecord(response.data);
  const list = Array.isArray(body.bonus)
    ? body.bonus
    : normalizeResponseList(response.data, ["bonus", "bonuses"]);

  return list.map((item) => {
    const row = asRecord(item);
    return {
      id: String(row.id ?? row.bonusId ?? ""),
      name: String(row.name ?? row.bonusType ?? row.title ?? row.id ?? row.bonusId ?? "Bonus"),
    };
  });
}

export async function fetchSegments(limit = 50) {
  const response = await GETREQUEST<unknown>(
    `${segmentBaseUrl()}&${buildQuery({ limit, offset: 0 })}`
  );

  if (!response.ok || responseFailed(response.data)) {
    throw new Error(response.error ?? responseMessage(response.data, "Unable to fetch segments"));
  }

  return normalizeResponseList(response.data, ["segments"]).map(normalizeSegment);
}

export async function createSegment(draft: SegmentDraft) {
  const response = await POSTREQUEST<unknown>(
    segmentBaseUrl(),
    buildSegmentPayload(draft, true)
  );

  if (!response.ok || responseFailed(response.data)) {
    throw new Error(response.error ?? responseMessage(response.data, "Unable to save segment"));
  }

  return response.data;
}

export async function updateSegment(draft: SegmentDraft) {
  const response = await PUTREQUEST<unknown>(
    segmentBaseUrl(draft.id),
    buildSegmentPayload(draft, false)
  );

  if (!response.ok || responseFailed(response.data)) {
    throw new Error(response.error ?? responseMessage(response.data, "Unable to save segment"));
  }

  return response.data;
}

export async function deleteSegment(segmentId: string) {
  const response = await DELETEREQUEST<unknown>(segmentBaseUrl(segmentId));

  if (!response.ok || responseFailed(response.data)) {
    throw new Error(response.error ?? responseMessage(response.data, "Unable to delete segment"));
  }

  return response.data;
}

export async function fetchSegmentMembers(
  segment: Pick<SegmentRecord, "id" | "code">,
  page: number,
  perPage: number
) {
  const offset = (page - 1) * perPage;
  const segmentId = segment.id || segment.code;

  const response = await GETREQUEST<unknown>(
    `/admin/crm/segments/${encodeURIComponent(segmentId)}/members?${buildQuery({
      clientId: clientId(),
      limit: perPage,
      offset,
      code: !segment.id && segment.code ? segment.code : undefined,
    })}`
  );

  if (!response.ok || responseFailed(response.data)) {
    throw new Error(
      response.error ?? responseMessage(response.data, "Unable to fetch segment members")
    );
  }

  const body = asRecord(response.data);
  const data = asRecord(body.data !== undefined ? body.data : body);
  const rows = normalizeResponseList(response.data, ["members"]).map((item) => {
    const row = asRecord(item);
    return {
      id: String(row.id ?? row.id_user ?? row.user_id ?? row.email ?? Math.random()),
      userId: String(row.user_id ?? row.id_user ?? row.id ?? "-"),
      username: String(row.username ?? row.email ?? "-"),
      status: String(row.status ?? row.account_status ?? "-"),
    };
  });

  const paginationSource =
    data.members && Array.isArray(data.members)
      ? data
      : body.members && Array.isArray(body.members)
        ? body
        : data;

  const pagination = rows.length
    ? paginationFrom(paginationSource, page, rows.length)
    : {
        ...emptyPagination,
        current_page: page,
        per_page: perPage,
      };

  return {
    rows,
    pagination: {
      ...pagination,
      total: toNumber(
        data.total ?? body.total,
        rows.length
      ),
      per_page: perPage,
      from: rows.length ? offset + 1 : 0,
      to: rows.length ? offset + rows.length : 0,
      last_page: Math.max(
        1,
        Math.ceil(toNumber(data.total ?? body.total, rows.length) / Math.max(perPage, 1))
      ),
    },
  };
}

export async function fetchCampaignTriggers(limit = 50) {
  const response = await GETREQUEST<unknown>(
    triggerBaseUrl(undefined, {
      limit,
      offset: 0,
      activeOnly: "false",
    })
  );

  if (!response.ok || responseFailed(response.data)) {
    throw new Error(
      response.error ?? responseMessage(response.data, "Unable to fetch campaign triggers")
    );
  }

  return normalizeResponseList(response.data, ["triggers", "campaignTriggers"]).map(
    normalizeTrigger
  );
}

export async function createCampaignTrigger(draft: TriggerDraft) {
  const response = await POSTREQUEST<unknown>(
    "/admin/crm/campaign-triggers",
    buildTriggerPayload(draft, true)
  );

  if (!response.ok || responseFailed(response.data)) {
    throw new Error(
      response.error ?? responseMessage(response.data, "Unable to save campaign trigger")
    );
  }

  return response.data;
}

export async function updateCampaignTrigger(draft: TriggerDraft) {
  const response = await PUTREQUEST<unknown>(
    `/admin/crm/campaign-triggers/${encodeURIComponent(draft.id)}`,
    buildTriggerPayload(draft, false)
  );

  if (!response.ok || responseFailed(response.data)) {
    throw new Error(
      response.error ?? responseMessage(response.data, "Unable to save campaign trigger")
    );
  }

  return response.data;
}

export async function deleteCampaignTrigger(triggerId: string) {
  const response = await DELETEREQUEST<unknown>(triggerBaseUrl(triggerId));

  if (!response.ok || responseFailed(response.data)) {
    throw new Error(
      response.error ?? responseMessage(response.data, "Unable to delete campaign trigger")
    );
  }

  return response.data;
}

export function clampPage(page: number, total: number, perPage: number) {
  const lastPage = Math.max(1, Math.ceil(total / Math.max(perPage, 1)));
  return Math.min(Math.max(page, 1), lastPage);
}

export function paginateLocally<T>(rows: T[], page: number, perPage: number) {
  const currentPage = clampPage(page, rows.length, perPage);
  const start = (currentPage - 1) * perPage;
  const slice = rows.slice(start, start + perPage);

  const pagination: Pagination = {
    total: rows.length,
    per_page: perPage,
    from: slice.length ? start + 1 : 0,
    to: slice.length ? start + slice.length : 0,
    current_page: currentPage,
    last_page: Math.max(1, Math.ceil(rows.length / Math.max(perPage, 1))),
  };

  return {
    rows: slice,
    pagination,
  };
}
