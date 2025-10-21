import { Activity, TrendingUp, Zap, Calendar } from "lucide-react";
import { useUser } from "@/contexts/UserContext";
import { useAuth } from "@/contexts/AuthContext";
import { useRecommendation } from "@/contexts/RecommendationContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StatCard } from "@/components/ui/stat-card";
import { PerformanceChart } from "@/components/ui/performance-chart";
import { WorkoutHistoryTable, type WorkoutHistoryTableProps } from "@/components/ui/workout-history-table";
import heroImage from "@/assets/hero-plyometric.jpg";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

const formatTimeAgo = (date: Date): string => {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMin = Math.floor(diffMs / (1000 * 60));
  
  if (diffMin < 0) return "Just now";
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}min ago`;
  
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return "Yesterday";
  return `${diffDays} days ago`;
};

interface DashboardStats {
  totalSessions: number;
  sessionsThisMonth: number;
  avgJumpHeight: number;
  jumpHeightImprovement: number;
  peakFatigue: number;
  lastUpdateTime: Date | null;
}

export default function Dashboard() {
  const { profile } = useUser();
  const { user } = useAuth();
  const { aiRecommendation, isLoading, error } = useRecommendation();
  const navigate = useNavigate();

  const [fatigueLevel, setFatigueLevel] = useState("Moderate");
  const [lastSessionDays, setLastSessionDays] = useState(0);
  const [lastSessionDate, setLastSessionDate] = useState<Date | null>(null);
  const [timeSinceUpdate, setTimeSinceUpdate] = useState("");
  const [stats, setStats] = useState<DashboardStats>({
    totalSessions: 0,
    sessionsThisMonth: 0,
    avgJumpHeight: 0,
    jumpHeightImprovement: 0,
    peakFatigue: 0,
    lastUpdateTime: null
  });

  // Fetch dashboard stats
  useEffect(() => {
    const fetchDashboardStats = async () => {
      try {
        const response = await fetch('http://127.0.0.1:8000/history');
        if (!response.ok) {
          throw new Error('Failed to fetch workout history');
        }
        const workouts = await response.json();
        
        // Calculate current month stats
        const now = new Date();
        const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const thisMonthWorkouts = workouts.filter(w => new Date(w.created_at) >= firstDayOfMonth);
        
        // Calculate average jump heights
        const currentAvg = workouts.length > 0
          ? workouts.reduce((sum, w) => sum + w.jump_height, 0) / workouts.length
          : 0;
        
        // Calculate improvement (compare with last month's average)
        const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const lastMonthWorkouts = workouts.filter(w => {
          const date = new Date(w.created_at);
          return date >= lastMonth && date < firstDayOfMonth;
        });
        const lastMonthAvg = lastMonthWorkouts.length > 0
          ? lastMonthWorkouts.reduce((sum, w) => sum + w.jump_height, 0) / lastMonthWorkouts.length
          : currentAvg;
        
        // Find peak fatigue
        const peakFatigue = workouts.length > 0
          ? Math.max(...workouts.map(w => w.fatigue_level))
          : 0;

        // Find most recent workout
        const lastWorkout = workouts.length > 0
          ? new Date(workouts[0].created_at)
          : null;

        setStats({
          totalSessions: workouts.length,
          sessionsThisMonth: thisMonthWorkouts.length,
          avgJumpHeight: currentAvg,
          jumpHeightImprovement: currentAvg - lastMonthAvg,
          peakFatigue: peakFatigue,
          lastUpdateTime: lastWorkout
        });
      } catch (error) {
        console.error('Error fetching dashboard stats:', error);
      }
    };

    fetchDashboardStats();
  }, []);

  useEffect(() => {
    if (aiRecommendation.fatigue_level > 0) {
      setFatigueLevel(
        aiRecommendation.fatigue_level >= 7 ? "High" : aiRecommendation.fatigue_level >= 4 ? "Moderate" : "Low"
      );

      const daysSince = Math.floor((Date.now() - aiRecommendation.lastUpdated.getTime()) / (1000 * 60 * 60 * 24));
      setLastSessionDays(daysSince);
      setLastSessionDate(aiRecommendation.lastUpdated);
    }
  }, [aiRecommendation]);

  // ⏱ Update timeSinceUpdate based on lastUpdated value
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const diffMs = now.getTime() - aiRecommendation.lastUpdated.getTime();
      const diffMin = Math.floor(diffMs / (1000 * 60));
      

      
      if (diffMin < 0) {
        // If negative, it means the date is in the future (timezone issue)
        setTimeSinceUpdate("Just now");
      } else if (diffMin < 1) {
        setTimeSinceUpdate("Just now");
      } else if (diffMin < 60) {
        setTimeSinceUpdate(`${diffMin}min ago`);
      } else {
        const diffHours = Math.floor(diffMin / 60);
        setTimeSinceUpdate(`${diffHours}h ago`);
      }
    };

    updateTime();
    const interval = setInterval(updateTime, 10000); // Update every 10 seconds instead of 60
    return () => clearInterval(interval);
  }, [aiRecommendation.lastUpdated]);

  const formatLastSession = () => {
    if (lastSessionDays === 0) return "Today";
    if (lastSessionDays === 1) return "Yesterday";
    return `${lastSessionDays} days ago`;
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Welcome */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-hero p-8 text-primary-foreground shadow-glow">
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage: `url(${heroImage})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        />
        <div className="relative z-10">
          <h1 className="text-3xl font-bold mb-2 flex items-center gap-2">
            Hello {user?.full_name ?? "Athlete"}
            <svg 
              viewBox="0 0 16 16" 
              fill="none" 
              xmlns="http://www.w3.org/2000/svg" 
              className="w-8 h-8 text-primary-foreground"
            >
              <g id="SVGRepo_bgCarrier" strokeWidth="0"></g>
              <g id="SVGRepo_tracerCarrier" strokeLinecap="round" strokeLinejoin="round"></g>
              <g id="SVGRepo_iconCarrier"> 
                <path d="M8.00001 3C8.82844 3 9.50001 2.32843 9.50001 1.5C9.50001 0.671573 8.82844 0 8.00001 0C7.17158 0 6.50001 0.671573 6.50001 1.5C6.50001 2.32843 7.17158 3 8.00001 3Z" fill="currentColor"></path> 
                <path d="M12 4V2H14V4C14 5.10457 13.1045 6 12 6H10.5454L10.9897 16H8.98773L8.76557 11H7.23421L7.01193 16H5.00995L5.42014 6.77308L3.29995 9.6L1.69995 8.4L4.99995 4H12Z" fill="currentColor"></path> 
              </g>
            </svg>
          </h1>
          <p className="text-lg text-primary-foreground/90 mb-4">
            {user?.role === 'coach' 
              ? "Here's your daily team snapshot."
              : "Here's your personalized plyometric plan for today."
            }
          </p>
          <div className="flex flex-wrap gap-4 text-sm text-primary-foreground/80">
            <span>Fatigue level: {fatigueLevel}</span>
            <span>•</span>
            <span>Last session: {formatLastSession()}</span>
          </div>
        </div>
      </div>

      {/* AI Recommendation */}
      <Card className="bg-gradient-subtle border-0 shadow-elevated hover:shadow-glow transition-athletic">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-xl font-semibold flex items-center gap-2">
              <Zap className="h-6 w-6 text-primary" />
              {user?.role === 'coach' ? 'Coach Insights' : 'AI Recommendation'}
            </CardTitle>
            
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="text-center">
            <div className="flex items-center justify-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                <Activity className="w-5 h-5 text-primary" />
              </div>
              <h3 className="text-3xl font-bold">
                {aiRecommendation.recommendation}
              </h3>
            </div>
            <p className="text-muted-foreground text-center">
              {user?.role === 'coach' 
                ? (
                  <>
                    Suggested Focus: <strong>{aiRecommendation.recommendation}</strong> based on recent team sessions.
                  </>
                )
                : "Based on your latest performance data."
              }
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <div className="bg-primary/5 rounded-lg p-3 border border-primary/10">
              <p className="text-sm text-muted-foreground">Jump Height</p>
              <p className="text-lg font-bold text-primary">
                {aiRecommendation.jump_height} cm
              </p>
            </div>
            <div className="bg-warning/5 rounded-lg p-3 border border-warning/10">
              <p className="text-sm text-muted-foreground">Fatigue</p>
              <p className="text-lg font-bold text-warning">
                {aiRecommendation.fatigue_level}/10
              </p>
            </div>
            <div className="bg-accent/5 rounded-lg p-3 border border-accent/10">
              <p className="text-sm text-muted-foreground">GCT</p>
              <p className="text-lg font-bold text-accent">
                {aiRecommendation.ground_contact_time} ms
              </p>
            </div>
          </div>

          <Button
            onClick={() => navigate("/my-plan")}
            className="w-full bg-gradient-primary hover:bg-gradient-primary/90 shadow-glow hover:shadow-elevated transition-athletic"
          >
            {user?.role === 'coach' ? 'View Session Ideas' : 'View Full Workout Plan'}
          </Button>
        </CardContent>
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title={user?.role === 'coach' ? "Team Sessions" : "Total Sessions"}
          value={stats.totalSessions.toString()}
          subtitle={`+${stats.sessionsThisMonth} this month`}
          icon={Calendar}
          trend={stats.sessionsThisMonth > 0 ? "up" : "neutral"}
        />
        <StatCard
          title={user?.role === 'coach' ? "Team Avg Jump Height" : "Avg Jump Height"}
          value={`${stats.avgJumpHeight.toFixed(1)} cm`}
          subtitle={stats.jumpHeightImprovement > 0 
            ? `+${stats.jumpHeightImprovement.toFixed(1)} cm vs last month`
            : stats.jumpHeightImprovement < 0
            ? `${stats.jumpHeightImprovement.toFixed(1)} cm vs last month`
            : "No change from last month"}
          icon={TrendingUp}
          trend={stats.jumpHeightImprovement > 0 ? "up" : stats.jumpHeightImprovement < 0 ? "down" : "neutral"}
        />
        <StatCard
          title={user?.role === 'coach' ? "Team Peak Fatigue" : "Peak Fatigue"}
          value={`${stats.peakFatigue}/10`}
          subtitle={stats.peakFatigue <= 5 ? "Good recovery" : stats.peakFatigue <= 7 ? "Moderate fatigue" : "High fatigue"}
          icon={Activity}
          trend={stats.peakFatigue <= 5 ? "up" : stats.peakFatigue <= 7 ? "neutral" : "down"}
        />
        <StatCard
          title="Last Update"
          value={stats.lastUpdateTime ? formatTimeAgo(stats.lastUpdateTime) : "No data"}
          subtitle="Real-time tracking"
          icon={Zap}
          trend="neutral"
        />
      </div>

      {/* Charts */}
      <div className="space-y-6">
        <h2 className="text-2xl font-bold">Performance Analytics</h2>
        <div className="grid lg:grid-cols-2 gap-6">
          <PerformanceChart
            type="jumpHeight"
            title="Jump Height vs Time"
            color="hsl(var(--primary))"
            unit=" cm"
          />
          <PerformanceChart
            type="fatigue"
            title="Fatigue Level vs Time"
            color="hsl(var(--warning))"
            unit="/10"
          />
        </div>
        <PerformanceChart
          type="gct"
          title="Ground Contact Time vs Time"
          color="hsl(var(--accent))"
          unit="ms"
        />
      </div>

      {/* History */}
      <WorkoutHistoryTable 
        searchTerm=""
        filterType="all"
        timeRange="recent"
      />
    </div>
  );
}
