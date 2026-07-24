# Network/Commissions Page - UI Flow & Endpoints Documentation

## Page Overview
**Location:** `/Network/Commissions`  
**Page Component:** `pages/Network/Commissions.vue`  
**Layout:** `main`  

The page contains a tabbed interface with 3 main tabs, each displaying different commission data and allowing different operations.

---

## Page Structure

```
Commissions.vue (main container)
├── Tab 1: Weekly Commissions
│   └── CommissionsReport component
├── Tab 2: Paid Commissions
│   └── PaidCommissions component
├── Tab 3: Bonus Commissions
│   └── BonusCommission component
└── ViewCommissionProfile Modal (shared across all tabs)
```

---

## TAB 1: Weekly Commissions (CommissionsReport)

### UI Components
- **Filter Form:** 
  - Provider dropdown (Sports, Casino, Poker, Virtual, Casino Live)
  - Agent Type dropdown (Super Agent, Agent)
  - Commission Type dropdown (conditionally shown if Agent type selected):
    - GGR Commissions
    - Multiple Commissions
  - From Date picker (restricted to Tuesdays for agents, 1st/last day of month for super agents)
  - To Date picker (restricted to Mondays for agents, 1st/last day of month for super agents)
  - Search button

- **Commission Overview Card:**
  - Current week stats (week number, ticket count, amount played, won, net, commissions, profit)
  - Pay button for current week
  - Current month row (stats only)

- **Results Table:**
  - Checkbox column (for bulk selection)
  - Agent name (linked to agent detail page)
  - Commission Profile (clickable to view profile details)
  - No. of Tickets
  - Amount Played
  - Total Won
  - Net
  - Commissions
  - Profit
  - Pay button (per agent)
  
- **Pagination Controls**

### Data Structure
```javascript
agents: [
  {
    userId,
    username,
    profile_id,           // commission profile ID
    profile,              // commission profile name
    totalTickets,
    totalSales,
    totalWon,
    net,
    commission,
    profit,
    is_paid,              // 0 = unpaid, 1 = paid
    commissionId          // used for validation
  }
]

current_week: {
  current_week,           // week number
  total_weeks,
  no_of_tickets,
  played,
  won,
  net,
  commission
}
```

### Endpoints Called

1. **Load Initial Data (on mount):**
   - None on component mount, triggered by form submission

2. **Get Commissions (Weekly Report):**
   ```
   POST ${process.env.newAPI}/commission/${process.env.clientId}/${agent_type}-commission?page=${page}
   ```
   - `agent_type` values: `ggr-commission`, `super-agent-commission`, `multiple-commission`
   - Query Params: `page` (pagination)
   - Request Body:
     ```json
     {
       "provider": "sports|casino|poker|virtual|casino_live",
       "from": "YYYY-MM-DD",
       "to": "YYYY-MM-DD"
     }
     ```
   - Response:
     ```json
     {
       "success": boolean,
       "message": string,
       "data": {
         "key1": { agent_object },
         "key2": { agent_object }
       },
       "pagination": {
         "total": number,
         "per_page": number,
         "from": number,
         "to": number,
         "current_page": number
       }
     }
     ```

3. **Get Commission Profile Details:**
   ```
   GET ${process.env.newAPI}/commission/${process.env.clientId}/profile/${profile_id}
   ```
   - Response:
     ```json
     {
       "success": boolean,
       "data": {
         "name": string,
         "providerGroup": string,
         "period": string,
         "commissionType": 1|2|3,
         "calculationType": "flat",
         "percentage": number,
         "turnovers": [
           {
             "event": string,
             "percentage": number,
             "min_odd": number,
             "max_odd": number,
             "odd_set": boolean
           }
         ]
       }
     }
     ```

4. **Pay Single Agent Commission:**
   ```
   POST ${process.env.newAPI}/commission/${process.env.clientId}/${payout_type}
   ```
   - `payout_type` values: `ggr-commissions-payout`, `multiple-commission-payout`
   - Request Body:
     ```json
     {
       "data": [
         {
           "userId",
           "username",
           "profile_id",
           "commission",
           ...other agent fields
         }
       ]
     }
     ```
   - Response:
     ```json
     {
       "success": boolean,
       "message": string
     }
     ```

5. **Pay Multiple Selected Agents:**
   - Same endpoint as #4 but with array of selected agent objects in `data` field

---

## TAB 2: Paid Commissions (PaidCommissions)

### UI Components
- **Filter Form:**
  - Provider dropdown (Sports, Casino, Poker, Virtual, Casino Live)
  - Agent Type dropdown (Super Agent, Agent) - non-functional in this tab
  - From Date picker (unrestricted)
  - To Date picker (unrestricted)
  - Search button

- **Results Table:**
  - Agent name (linked to agent detail page)
  - Commission Profile (clickable)
  - No. of Tickets
  - Amount Played
  - Total Won
  - Net
  - Commissions
  - Profit
  - Totals row at bottom (with totals for stake, won, net, commission, profit)

- **Pagination Controls**

### Data Structure
```javascript
agents: [
  {
    userId,
    agentUserName,
    profileId,            // commission profile ID
    commissionProfile,    // profile name
    totalTickets,
    totalStake,
    totalWon,
    net,
    commission,
    profit
  }
]

totals: {
  totalStake,
  totalWon,
  net,
  commission,
  profit
}
```

### Endpoints Called

1. **Get Paid Commissions:**
   ```
   GET ${process.env.newAPI}/commission/${process.env.clientId}/paid?page=${page}&from=${from}&to=${to}&provider=${provider}
   ```
   - Query Params: `page`, `from` (YYYY-MM-DD), `to` (YYYY-MM-DD), `provider`
   - Response:
     ```json
     {
       "success": boolean,
       "items": [ agent_objects ],
       "pagination": { pagination_object },
       "totalStake": number,
       "totalNet": number,
       "commission": number,
       "profit": number
     }
     ```

2. **Get Commission Profile Details:**
   ```
   GET ${process.env.newAPI}/commission/${process.env.clientId}/profile/${profileId}
   ```
   - Same as Tab 1

---

## TAB 3: Bonus Commissions (BonusCommission)

### UI Components
- **Filter Form:**
  - Provider dropdown (Sports, Casino, Poker, Virtual, Casino Live)
  - Period dropdown (loaded from backend, format: "YYYY-MM-DD - YYYY-MM-DD")
  - Search button

- **Commission Overview Card:**
  - Weekly stats (week number, ticket count, amount played, won, net, commissions, profit)
  - Monthly stats row

- **Results Table:**
  - Checkbox column (bulk selection)
  - Shop Name
  - Bonus Rate
  - Gross Profit
  - Monthly Bonus
  - Power Bonus
  - Rate
  - Total Stake
  - Total Stake Target
  - Total Tickets
  - Total Tickets Target
  - Total Weighted Stake
  - Total Winnings
  - Turnover Commission
  - Pay button (per shop)

- **Pagination Controls**
- **Pay All Agents button** (bulk action)

### Data Structure
```javascript
agents: [
  {
    shop_id,
    shop_name,
    bonus_rate,
    grossProfit,
    monthlyBonus,
    powerBonus,
    rate,
    totalStake,
    totalStakeTarget,
    totalTickets,
    totalTicketsTarget,
    totalWeightedStake,
    totalWinnings,
    turnoverCommissions
  }
]

current_week: {
  current_week,
  total_weeks,
  no_of_tickets,
  played,
  won,
  net,
  commission
}
```

### Endpoints Called

1. **Load Available Periods (on mount):**
   ```
   GET /api/power-bonus/get-dates
   ```
   - Response:
     ```json
     {
       "success": boolean,
       "data": [
         {
           "from": "YYYY-MM-DD",
           "to": "YYYY-MM-DD"
         }
       ]
     }
     ```

2. **Get Power Bonus Data:**
   ```
   GET /api/admin/power-bonus?page=${page}&from=${from}&to=${to}
   ```
   - Query Params: `page`, `from`, `to`
   - Response:
     ```json
     {
       "success": boolean,
       "data": [ shop_objects ]
     }
     ```

3. **Pay Single Shop Bonus:**
   ```
   POST /api/admin/power-bonus
   ```
   - Request Body:
     ```json
     {
       "user_ids": [ shop_id ],
       "from": "YYYY-MM-DD",
       "to": "YYYY-MM-DD"
     }
     ```
   - Response:
     ```json
     {
       "success": boolean,
       "message": string
     }
     ```

4. **Pay Multiple Shops (Bulk):**
   - Same endpoint as #3 but with multiple shop_ids in `user_ids` array

5. **Get Commission Profile Details:**
   ```
   GET /api/commissions/${profile_id}
   ```
   - Response: Same as other tabs

---

## ViewCommissionProfile Modal

### Purpose
Modal dialog displaying detailed commission profile information

### Trigger
Clicking on a commission profile name in the results table emits `commission_profile_show` event

### UI Elements
- Profile name
- Provider Group
- Period
- Commission Type (Turnover with period)
- Calculation Type (flat, etc.)
- Percentage (if flat calculation)
- Turnovers Table (if available):
  - Events count
  - Percentage
  - Odds range (>=, <=) if odd_set is true

---

## Key Methods & Logic

### CommissionsReport Component
```
calculateComm(page)
  - Validates selections exist
  - Disables search button during load
  - Calls getCommissions API
  - Populates agents array and pagination
  - Called on form submit or pagination change

pay()
  - Validates at least one agent selected
  - Validates all selected agents have valid commissionId
  - Shows confirmation dialog
  - Calls payCommission API
  - Shows success/error toast

paySingleAgent(agent)
  - Validates agent has valid commissionId
  - Shows confirmation dialog
  - Calls payCommission API
  - Shows success/error toast

showCommProfile(profile_id)
  - Calls getProfileById API
  - Emits commission_profile_show event to modal

selectAllCheck()
  - Toggles selection of all agents on page
```

### PaidCommissions Component
```
calculateComm(page)
  - Calls getPaidCommissions API
  - Populates agents and pagination
  - Calculates totals from response data
  - Called on form submit or pagination change

showCommProfile(profile_id)
  - Calls getCommission API
  - Emits commission_profile_show event to modal

getPeriods()
  - Calls getCommissionPeriod API
  - Populates periods dropdown
```

### BonusCommission Component
```
calculateComm(page)
  - Parses period string into from/to dates
  - Calls getPowerBonus API
  - Populates agents array
  - Called on form submit or pagination change

pay()
  - Validates at least one shop selected
  - Shows confirmation dialog
  - Calls payPowerBonus API
  - Shows success/error toast

paySingleAgent(shop_id)
  - Parses period into from/to dates
  - Shows confirmation dialog
  - Calls payPowerBonus API
  - Shows success/error toast

getPeriods()
  - Calls getPowerBonusDates API
  - Populates periods dropdown

showCommProfile(profile_id)
  - Calls getCommission API
  - Emits commission_profile_show event to modal
```

---

## State Management Notes
- Uses local component state (no Vuex in these components)
- Stores current currency symbol from: `this.$store.state.currencySymbol`
- Uses moment.js for date formatting
- Uses flatpickr for date picker configuration
- Uses SweetAlert for confirmation dialogs
- Uses toastr for error/success notifications

---

## Important Business Logic
1. **Agent Type Selection** affects:
   - Date picker restrictions (Tuesday-Monday for agents, month edges for super agents)
   - API endpoint called (ggr-commission vs super-agent-commission vs multiple-commission)
   - Commission profile name validation

2. **Commission Payout Validation:**
   - Agent must have valid commissionId (integer > 0)
   - Invalid agents show error dialog and are not included in payout

3. **Provider Filter:**
   - Applies to all tabs
   - Values: sports, casino, poker, virtual, casino_live

4. **Date Constraints:**
   - Agents: from date must be Tuesday, to date must be Monday
   - Super Agents: both from and to dates must be 1st or last day of month
   - Paid Commissions: unrestricted
