import Input from "@/components/form/input/InputField";
import Select from "@/components/form/Select";
import { SelectOption } from "../types";

type DateRangeBase = {
  provider: string;
  from: string;
  to: string;
};

type ProviderDateRangeFieldsProps<T extends DateRangeBase> = {
  value: T;
  onChange: (next: T) => void;
  options: SelectOption[];
  providerLabelClassName?: string;
  dateLabelClassName?: string;
};

const ProviderDateRangeFields = <T extends DateRangeBase>({
  value,
  onChange,
  options,
  providerLabelClassName = "text-sm font-semibold",
  dateLabelClassName = "text-sm font-semibold",
}: ProviderDateRangeFieldsProps<T>) => (
  <>
    <div className="space-y-2">
      <label className={providerLabelClassName}>Provider</label>
      <Select
        options={options}
        value={value.provider}
        placeholder="Select provider"
        onChange={(provider) => onChange({ ...value, provider })}
      />
    </div>
    <div className="space-y-2">
      <label className={dateLabelClassName}>From</label>
      <Input
        type="date"
        value={value.from}
        onChange={(event) => onChange({ ...value, from: event.target.value })}
      />
    </div>
    <div className="space-y-2">
      <label className={dateLabelClassName}>To</label>
      <Input
        type="date"
        value={value.to}
        onChange={(event) => onChange({ ...value, to: event.target.value })}
      />
    </div>
  </>
);

export default ProviderDateRangeFields;
