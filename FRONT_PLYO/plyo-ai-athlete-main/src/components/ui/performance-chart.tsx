import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

interface WorkoutData {
  created_at: string;
  jump_height: number;
  fatigue_level: number;
  ground_contact_time: number;
}

interface ChartData {
  date: string;
  jumpHeight: number;
  fatigue: number;
  gct: number;
}

const formatDate = (dateString: string): string => {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

// Placeholder for initial state
const emptyData = {
  "7d": [
    { date: "Oct 15", jumpHeight: 45.2, fatigue: 4, gct: 250 },
    { date: "Oct 16", jumpHeight: 47.1, fatigue: 5, gct: 240 },
    { date: "Oct 17", jumpHeight: 48.3, fatigue: 6, gct: 235 },
    { date: "Oct 18", jumpHeight: 46.8, fatigue: 7, gct: 245 },
    { date: "Oct 19", jumpHeight: 49.1, fatigue: 5, gct: 230 },
    { date: "Oct 20", jumpHeight: 51.3, fatigue: 6, gct: 225 },
    { date: "Oct 21", jumpHeight: 48.7, fatigue: 5, gct: 243 },
  ],
  "30d": [
    { date: "Sep 22", jumpHeight: 42.1, fatigue: 4, gct: 260 },
    { date: "Sep 29", jumpHeight: 44.5, fatigue: 5, gct: 255 },
    { date: "Oct 6", jumpHeight: 46.2, fatigue: 6, gct: 250 },
    { date: "Oct 13", jumpHeight: 47.8, fatigue: 5, gct: 245 },
    { date: "Oct 20", jumpHeight: 49.3, fatigue: 6, gct: 235 },
  ],
};

type ChartType = "jumpHeight" | "fatigue" | "gct";
type TimeRange = "7d" | "30d";

interface PerformanceChartProps {
  type: ChartType;
  title: string;
  color: string;
  unit: string;
}

export function PerformanceChart({ type, title, color, unit }: PerformanceChartProps) {
  const [timeRange, setTimeRange] = useState<TimeRange>("7d");
  const [chartData, setChartData] = useState<ChartData[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchWorkoutData = async () => {
      try {
        setIsLoading(true);
        const response = await fetch('http://127.0.0.1:8000/history');
        if (!response.ok) throw new Error('Failed to fetch workout history');
        const workouts: WorkoutData[] = await response.json();

        // Filter workouts based on time range
        const now = new Date();
        const days = timeRange === "7d" ? 7 : 30;
        const cutoffDate = new Date(now.getTime() - (days * 24 * 60 * 60 * 1000));

        const filteredWorkouts = workouts
          .filter(workout => new Date(workout.created_at) >= cutoffDate)
          .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());

        // Transform workout data into chart format
        const transformedData: ChartData[] = filteredWorkouts.map(workout => ({
          date: formatDate(workout.created_at),
          jumpHeight: workout.jump_height,
          fatigue: workout.fatigue_level,
          gct: workout.ground_contact_time
        }));

        setChartData(transformedData);
      } catch (error) {
        console.error('Error fetching workout data:', error);
        setChartData([]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchWorkoutData();
  }, [timeRange]);

  const formatTooltip = (value: any) => {
    return [`${value}${unit}`, title];
  };

  return (
    <Card className="transition-athletic hover:shadow-card">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold">{title}</CardTitle>
          <div className="flex gap-2">
            <Button
              variant={timeRange === "7d" ? "default" : "outline"}
              size="sm"
              onClick={() => setTimeRange("7d")}
              className="h-8"
            >
              7 days
            </Button>
            <Button
              variant={timeRange === "30d" ? "default" : "outline"}
              size="sm"
              onClick={() => setTimeRange("30d")}
              className="h-8"
            >
              30 days
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="h-80">
          {isLoading ? (
            <div className="h-full flex items-center justify-center text-muted-foreground">
              Loading data...
            </div>
          ) : chartData.length === 0 ? (
            <div className="h-full flex items-center justify-center text-muted-foreground">
              No workout data available for this period
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                <XAxis 
                  dataKey="date" 
                  tick={{ fontSize: 12 }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis 
                  tick={{ fontSize: 12 }}
                  tickLine={false}
                  axisLine={false}
                  domain={['auto', 'auto']}
                />
                <Tooltip
                  formatter={formatTooltip}
                  labelStyle={{ color: "#000" }}
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px",
                    boxShadow: "var(--shadow-card)"
                  }}
                />
                <Line
                  type="monotone"
                  dataKey={type}
                  stroke={color}
                  strokeWidth={3}
                  dot={{ fill: color, strokeWidth: 2, r: 4 }}
                  activeDot={{ r: 6, stroke: color, strokeWidth: 2 }}
                  connectNulls
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </CardContent>
    </Card>
  );
}