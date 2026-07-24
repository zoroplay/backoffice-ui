import { LucideIcon } from "lucide-react";
import { ReactNode } from "react";
import { sectionHeaderClassName } from "../constants";

type SectionCardProps = {
  title: string;
  icon: LucideIcon;
  children: ReactNode;
  bodyClassName?: string;
};

const SectionCard = ({ title, icon: Icon, children, bodyClassName = "p-6" }: SectionCardProps) => (
  <section className="rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950 overflow-hidden">
    <div className={sectionHeaderClassName}>
      <Icon className="w-5 h-5" /> {title}
    </div>
    <div className={bodyClassName}>{children}</div>
  </section>
);

export default SectionCard;
