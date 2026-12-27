import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { UserProfile } from "@/types";

export function ProfileAvatar({ profile, size = "default", showName = false, className }: { profile: UserProfile; size?: "sm" | "default" | "lg"; showName?: boolean; className?: string }) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <Avatar className={cn(size === "sm" && "size-8", size === "default" && "size-11", size === "lg" && "size-20 border-2")}>
        <AvatarImage src={profile.avatar} alt={profile.name} />
        <AvatarFallback>{profile.name.slice(0, 1)}</AvatarFallback>
      </Avatar>
      {showName && (
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{profile.name}</p>
          {profile.kids && <Badge variant="warning" className="mt-1">کودکان</Badge>}
        </div>
      )}
    </div>
  );
}
