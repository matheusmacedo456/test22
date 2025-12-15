import { Badge } from "@/components/ui/badge";
import { Check, X, Clock } from "lucide-react";

interface StatusBadgeProps {
  active: boolean;
  expiredAt?: Date | string | null;
}

export function StatusBadge({ active, expiredAt }: StatusBadgeProps) {
  const isExpired = expiredAt && new Date(expiredAt) < new Date();

  if (!active) {
    return (
      <Badge variant="secondary" className="gap-1">
        <X className="w-3 h-3" />
        Inactive
      </Badge>
    );
  }

  if (isExpired) {
    return (
      <Badge variant="destructive" className="gap-1">
        <Clock className="w-3 h-3" />
        Expired
      </Badge>
    );
  }

  return (
    <Badge className="gap-1 bg-green-600 text-white">
      <Check className="w-3 h-3" />
      Active
    </Badge>
  );
}

interface RoleBadgeProps {
  role: string;
}

export function RoleBadge({ role }: RoleBadgeProps) {
  if (role === "admin") {
    return (
      <Badge variant="default">
        Admin
      </Badge>
    );
  }

  return (
    <Badge variant="secondary">
      Client
    </Badge>
  );
}
