import { LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  trend?: "up" | "down" | "neutral";
  className?: string;
}

export function StatCard({ 
  title, 
  value, 
  subtitle, 
  icon: Icon, 
  trend = "neutral",
  className = "" 
}: StatCardProps) {
  const getTrendColor = () => {
    switch (trend) {
      case "up":
        return "text-accent";
      case "down":
        return "text-destructive";
      default:
        return "text-muted-foreground";
    }
  };

  return (
    <Card className={`transition-athletic hover:shadow-card hover:scale-105 group ${className}`}>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <p className="text-sm font-medium text-muted-foreground whitespace-nowrap">
              {title}
            </p>
            <p className="text-2xl font-bold text-foreground">
              {value}
            </p>
            {subtitle && (
              <p className={`text-xs font-medium ${getTrendColor()}`}>
                {subtitle}
              </p>
            )}
          </div>
          <div className="w-12 h-12 rounded-xl bg-gradient-subtle flex items-center justify-center group-hover:bg-gradient-primary transition-athletic">
            <Icon className="h-6 w-6 text-muted-foreground group-hover:text-primary-foreground transition-athletic" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}