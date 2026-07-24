import { useState } from "react";
import { Wallet } from "lucide-react";
import Button from "@/components/ui/button/Button";
import { toast } from "sonner";
import { createInitialPayoutForm } from "../factories";
import { PowerBonusPayoutForm, SelectOption } from "../types";
import SectionCard from "./SectionCard";
import ProviderDateRangeFields from "./ProviderDateRangeFields";

type PayTabProps = {
  providerOptions: SelectOption[];
  isPayingBonus: boolean;
  onPayBonus: (form: PowerBonusPayoutForm) => Promise<void>;
};

const PayTab = ({ providerOptions, isPayingBonus, onPayBonus }: PayTabProps) => {
  const [form, setForm] = useState(createInitialPayoutForm);

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2">
      <SectionCard title="Pay Power Bonus" icon={Wallet}>
        <div className="space-y-6">
          <div className="p-4 bg-brand-50 border border-brand-100 dark:bg-brand-900/20 dark:border-brand-800 rounded-xl text-sm text-brand-700 dark:text-brand-300">
            This pays the currently loaded dashboard rows. Use the **Dashboard Breakdown** tab to fetch and validate
            rows first.
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <ProviderDateRangeFields value={form} onChange={setForm} options={providerOptions} />
          </div>
          <Button size="md" className="px-8" onClick={() => onPayBonus(form)} disabled={isPayingBonus}>
            {isPayingBonus ? "Processing..." : "Pay Loaded Agents"}
          </Button>
          <Button
            size="md"
            variant="outline"
            onClick={() => toast.info("Run/Pay all commissions at once is not available yet.")}
          >
            Run/Pay All Commissions
          </Button>
        </div>
      </SectionCard>
    </div>
  );
};

export default PayTab;
