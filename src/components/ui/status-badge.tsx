import { cn } from "@/lib/utils";

interface StatusBadgeProps {
  status: "pending" | "completed" | "cancelled" | "in-progress";
  children: React.ReactNode;
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, children, className }) => {
  const statusClasses = {
    pending: "bg-status-pending text-warning-foreground",
    completed: "bg-status-completed text-success-foreground",
    cancelled: "bg-status-cancelled text-destructive-foreground",
    "in-progress": "bg-status-in-progress text-primary-foreground",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium",
        statusClasses[status],
        className
      )}
    >
      {children}
    </span>
  );
};