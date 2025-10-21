import { useState, useEffect } from "react";
import { BarChart3, TrendingUp, Calendar, Target, Zap, Activity } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import type { TabsContentProps } from "@radix-ui/react-tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PerformanceChart } from "@/components/ui/performance-chart";
import { StatCard } from "@/components/ui/stat-card";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";

interface Workout {
  created_at: string;
  jump_height: number;
  fatigue_level: number;
  ground_contact_time: number;
  workout_type: string;
  recommendation: string;
}

interface TrainingLoadMetrics {
  totalSessions: number;
  totalJumps: number;
  avgFatigue: number;
  weeklyVolume: {
    count: number;
    status: 'On Track' | 'Below Target' | 'Overload';
  };
  recoveryBalance: {
    status: 'Balanced' | 'Needs Improvement';
    recoveryRatio: number;
  };
  intensityDistribution: {
    status: 'Optimal' | 'Unbalanced';
    high: number;
    moderate: number;
    recovery: number;
  };
}

interface LoadRecommendations {
  showVolumeIncrease: boolean;
  showPowerFocus: boolean;
  showRecoveryPriority: boolean;
}

// Helper function to estimate jumps based on workout type
function estimateJumpsPerSession(workout: Workout): number {
  const type = workout.workout_type.toLowerCase();
  if (type.includes('box')) return 10;
  if (type.includes('split')) return 12; // 6 per leg
  if (type.includes('depth')) return 8;
  return 20; // default jumps per session
}

// Helper function to categorize workout intensity
function getWorkoutIntensity(workout: Workout): 'High' | 'Moderate' | 'Recovery' {
  const recommendation = workout.recommendation.toLowerCase();
  if (recommendation.includes('high') || recommendation.includes('intense')) return 'High';
  if (recommendation.includes('recovery') || recommendation.includes('light')) return 'Recovery';
  return 'Moderate';
}

// Function to analyze training load metrics
function analyzeTrainingLoad(workouts: Workout[]): TrainingLoadMetrics {
  // Sort workouts by date (newest first)
  const sortedWorkouts = [...workouts].sort((a, b) => 
    new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );

  // Calculate total sessions
  const totalSessions = workouts.length;

  // Calculate total jumps
  const totalJumps = workouts.reduce((sum, workout) => sum + estimateJumpsPerSession(workout), 0);

  // Calculate average fatigue
  const avgFatigue = workouts.reduce((sum, w) => sum + w.fatigue_level, 0) / totalSessions;

  // Analyze weekly volume
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  const weeklyCount = sortedWorkouts.filter(w => new Date(w.created_at) >= sevenDaysAgo).length;
  const weeklyStatus = weeklyCount >= 3 && weeklyCount <= 4 ? 'On Track' 
                    : weeklyCount < 3 ? 'Below Target' 
                    : 'Overload';

  // Analyze recovery balance
  const intensities = sortedWorkouts.map(getWorkoutIntensity);
  const recoveryCount = intensities.filter(i => i === 'Recovery').length;
  const recoveryRatio = recoveryCount / totalSessions;
  const recoveryStatus = recoveryRatio >= 0.25 ? 'Balanced' : 'Needs Improvement';

  // Analyze intensity distribution
  const highCount = intensities.filter(i => i === 'High').length;
  const moderateCount = intensities.filter(i => i === 'Moderate').length;
  const recoveryCount2 = intensities.filter(i => i === 'Recovery').length;
  
  const highPercent = (highCount / totalSessions) * 100;
  const moderatePercent = (moderateCount / totalSessions) * 100;
  const recoveryPercent = (recoveryCount2 / totalSessions) * 100;
  
  const isUnbalanced = [highPercent, moderatePercent, recoveryPercent].some(p => p > 60);

  return {
    totalSessions,
    totalJumps,
    avgFatigue,
    weeklyVolume: {
      count: weeklyCount,
      status: weeklyStatus
    },
    recoveryBalance: {
      status: recoveryStatus,
      recoveryRatio
    },
    intensityDistribution: {
      status: isUnbalanced ? 'Unbalanced' : 'Optimal',
      high: highPercent,
      moderate: moderatePercent,
      recovery: recoveryPercent
    }
  };
}

// Function to generate load recommendations
function generateLoadRecommendations(workouts: Workout[]): LoadRecommendations {
  // Sort workouts by date (newest first)
  const sortedWorkouts = [...workouts].sort((a, b) => 
    new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );

  // Check weekly volume
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  const weeklyCount = sortedWorkouts.filter(w => new Date(w.created_at) >= sevenDaysAgo).length;
  const showVolumeIncrease = weeklyCount < 3;

  // Check recent intensity distribution
  const last5Workouts = sortedWorkouts.slice(0, 5);
  const hasHighIntensity = last5Workouts.some(w => getWorkoutIntensity(w) === 'High');
  const showPowerFocus = !hasHighIntensity;

  // Check consecutive non-recovery sessions
  let consecutiveTraining = 0;
  for (const workout of sortedWorkouts) {
    if (getWorkoutIntensity(workout) !== 'Recovery') {
      consecutiveTraining++;
    } else {
      break;
    }
  }
  const showRecoveryPriority = consecutiveTraining >= 3;

  return {
    showVolumeIncrease,
    showPowerFocus,
    showRecoveryPriority
  };
}

interface TrendAnalysis {
  positivePoints: string[];
  focusAreas: string[];
  weeklyVolume: { week: string; volume: number; intensity: number }[];
  workoutDistribution: { name: string; value: number; color: string }[];
}

const analyzeTrends = (workouts: Workout[]): TrendAnalysis => {
  const positivePoints: string[] = [];
  const focusAreas: string[] = [];

  // Sort workouts by date
  const sortedWorkouts = [...workouts].sort((a, b) => 
    new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );

  // Analyze Jump Height Trend
  const jumpHeights = sortedWorkouts.map(w => w.jump_height);
  const jumpTrend = jumpHeights.slice(0, 3).reduce((sum, h) => sum + h, 0) / 3 -
                    jumpHeights.slice(-3).reduce((sum, h) => sum + h, 0) / 3;
  if (jumpTrend > 0) {
    positivePoints.push("Jump height improving consistently");
  } else if (jumpTrend < 0) {
    focusAreas.push("Focus on jump height improvement");
  }

  // Analyze Ground Contact Time
  const gctTrend = sortedWorkouts.slice(0, 3).map(w => w.ground_contact_time).reduce((a, b) => a + b, 0) / 3 -
                   sortedWorkouts.slice(-3).map(w => w.ground_contact_time).reduce((a, b) => a + b, 0) / 3;
  if (gctTrend < 0) {
    positivePoints.push("Ground contact time decreasing");
  } else {
    focusAreas.push("Work on reducing ground contact time");
  }

  // Analyze Fatigue Management
  const recentFatigue = sortedWorkouts.slice(0, 5).map(w => w.fatigue_level);
  const avgFatigue = recentFatigue.reduce((a, b) => a + b, 0) / recentFatigue.length;
  if (avgFatigue <= 6) {
    positivePoints.push("Good fatigue management");
  } else {
    focusAreas.push("Recovery time optimization needed");
  }

  // Calculate Weekly Volume Data
  const weeklyVolume = Array.from({ length: 4 }).map((_, i) => {
    const weekStart = new Date();
    weekStart.setDate(weekStart.getDate() - (i + 1) * 7);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 7);
    
    const weekWorkouts = sortedWorkouts.filter(w => {
      const date = new Date(w.created_at);
      return date >= weekStart && date < weekEnd;
    });

    return {
      week: `Week ${4 - i}`,
      volume: weekWorkouts.length,
      intensity: weekWorkouts.reduce((sum, w) => sum + w.fatigue_level, 0) / weekWorkouts.length || 0
    };
  }).reverse();

  // Calculate Workout Type Distribution based on AI recommendations
  const getIntensityLevel = (workout: Workout) => {
    const recommendation = workout.recommendation?.toLowerCase() || '';
    if (recommendation.includes('high') || recommendation.includes('intense') || recommendation.includes('power')) {
      return 'High-Intensity';
    } else if (recommendation.includes('low') || recommendation.includes('recovery') || recommendation.includes('light')) {
      return 'Recovery';
    }
    return 'Moderate';
  };

  const intensityCount = sortedWorkouts.reduce((acc, workout) => {
    const intensity = getIntensityLevel(workout);
    acc[intensity] = (acc[intensity] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const total = Object.values(intensityCount).reduce((a, b) => a + b, 0);
  const workoutDistribution = [
    {
      name: 'Moderate',
      value: Math.round(((intensityCount['Moderate'] || 0) / total) * 100),
      color: "hsl(var(--primary))"
    },
    {
      name: 'High-Intensity',
      value: Math.round(((intensityCount['High-Intensity'] || 0) / total) * 100),
      color: "hsl(var(--destructive))"
    },
    {
      name: 'Recovery',
      value: Math.round(((intensityCount['Recovery'] || 0) / total) * 100),
      color: "hsl(var(--accent))"
    }
  ].filter(item => item.value > 0);

  // Check intensity balance
  const intensityValues = Object.values(intensityCount);
  const maxIntensity = Math.max(...intensityValues);
  const minIntensity = Math.min(...intensityValues);
  const isUnbalanced = maxIntensity / minIntensity > 3;
  
  if (isUnbalanced) {
    focusAreas.push("Balance workout intensity distribution");
  } else {
    positivePoints.push("Good workout intensity variety");
  }

  return {
    positivePoints,
    focusAreas,
    weeklyVolume,
    workoutDistribution
  };
};

interface ProgressMetrics {
  jumpHeightTrend: string;
  fatigueManagement: string;
  consistencyScore: string;
  aiAccuracy: string;
}

export default function PerformanceAnalytics() {
  const { user } = useAuth();
  const [selectedPeriod, setSelectedPeriod] = useState("30d");
  const [trends, setTrends] = useState<TrendAnalysis>({
    positivePoints: [],
    focusAreas: [],
    weeklyVolume: [],
    workoutDistribution: []
  });
  const [trainingLoad, setTrainingLoad] = useState<TrainingLoadMetrics>({
    totalSessions: 0,
    totalJumps: 0,
    avgFatigue: 0,
    weeklyVolume: { count: 0, status: 'Below Target' },
    recoveryBalance: { status: 'Needs Improvement', recoveryRatio: 0 },
    intensityDistribution: { status: 'Optimal', high: 0, moderate: 0, recovery: 0 }
  });
  const [loadRecommendations, setLoadRecommendations] = useState<LoadRecommendations>({
    showVolumeIncrease: false,
    showPowerFocus: false,
    showRecoveryPriority: false
  });
  const [isLoadingTrends, setIsLoadingTrends] = useState(true);

  useEffect(() => {
    const fetchAndAnalyzeData = async () => {
      try {
        setIsLoadingTrends(true);
        // First try to get the latest data
        const response = await fetch('http://127.0.0.1:8000/latest');
        if (!response.ok) throw new Error('Failed to fetch latest data');
        const latestData = await response.json();
        console.log('Latest data:', latestData);

        // Then get full history
        const historyResponse = await fetch('http://127.0.0.1:8000/history');
        if (!historyResponse.ok) throw new Error('Failed to fetch workout history');
        const workouts = await historyResponse.json();
        console.log('Fetched workouts:', workouts);
        
        if (!Array.isArray(workouts) || workouts.length === 0) {
          throw new Error('No workout data available');
        }

        // Ensure workouts are sorted by date (newest first)
        const sortedWorkouts = [...workouts].sort((a, b) => 
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
        console.log('Sorted workouts:', sortedWorkouts);

        // Calculate total sessions
        const totalSessions = sortedWorkouts.length;
        console.log('Total sessions:', totalSessions);

        // Calculate total jumps based on workout type
        const totalJumps = sortedWorkouts.reduce((sum, workout) => {
          const type = (workout.workout_type || '').toLowerCase();
          let jumpsPerSession = 20; // default
          if (type.includes('box')) jumpsPerSession = 10;
          if (type.includes('split')) jumpsPerSession = 12;
          if (type.includes('depth')) jumpsPerSession = 8;
          return sum + jumpsPerSession;
        }, 0);
        console.log('Total jumps:', totalJumps);

        // Calculate average fatigue
        const avgFatigue = workouts.reduce((sum, w) => sum + w.fatigue_level, 0) / totalSessions;

        // Calculate weekly volume
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        const weeklyCount = workouts.filter(w => new Date(w.created_at) >= sevenDaysAgo).length;
        const weeklyStatus: 'On Track' | 'Below Target' | 'Overload' = 
          weeklyCount >= 3 && weeklyCount <= 4 ? 'On Track' :
          weeklyCount < 3 ? 'Below Target' : 
          'Overload';

        // Calculate recovery balance
        const recoveryCount = workouts.filter(w => {
          const rec = w.recommendation.toLowerCase();
          return rec.includes('recovery') || rec.includes('light');
        }).length;
        const recoveryRatio = recoveryCount / totalSessions;
        const recoveryStatus: 'Balanced' | 'Needs Improvement' = 
          recoveryRatio >= 0.25 ? 'Balanced' : 'Needs Improvement';

        // Calculate intensity distribution
        const intensities = workouts.map(w => {
          const rec = w.recommendation.toLowerCase();
          if (rec.includes('high') || rec.includes('intense')) return 'high';
          if (rec.includes('recovery') || rec.includes('light')) return 'recovery';
          return 'moderate';
        });

        const highCount = intensities.filter(i => i === 'high').length;
        const moderateCount = intensities.filter(i => i === 'moderate').length;
        const recoveryCount2 = intensities.filter(i => i === 'recovery').length;

        const highPercent = (highCount / totalSessions) * 100;
        const moderatePercent = (moderateCount / totalSessions) * 100;
        const recoveryPercent = (recoveryCount2 / totalSessions) * 100;

        const isUnbalanced = [highPercent, moderatePercent, recoveryPercent].some(p => p > 60);
        const intensityStatus: 'Optimal' | 'Unbalanced' = isUnbalanced ? 'Unbalanced' : 'Optimal';

        // Update training load metrics
        const newTrainingLoad = {
          totalSessions,
          totalJumps,
          avgFatigue,
          weeklyVolume: {
            count: weeklyCount,
            status: weeklyStatus
          },
          recoveryBalance: {
            status: recoveryStatus,
            recoveryRatio
          },
          intensityDistribution: {
            status: intensityStatus,
            high: highPercent,
            moderate: moderatePercent,
            recovery: recoveryPercent
          }
        };
        
        console.log('Calculated metrics:', {
          totalSessions,
          totalJumps,
          avgFatigue,
          weeklyCount,
          weeklyStatus,
          recoveryStatus,
          intensityDistribution: newTrainingLoad.intensityDistribution
        });
        
        // Force a re-render by creating a new object
        setTrainingLoad({...newTrainingLoad});
        console.log('Updated training load:', newTrainingLoad);

        // Analyze trends and set recommendations
        const analysis = analyzeTrends(workouts);
        setTrends(analysis);
        const recommendations = generateLoadRecommendations(workouts);
        setLoadRecommendations(recommendations);
      } catch (error) {
        console.error('Error analyzing data:', error);
        // Set default values on error
        setTrainingLoad({
          totalSessions: 0,
          totalJumps: 0,
          avgFatigue: 0,
          weeklyVolume: { count: 0, status: 'Below Target' },
          recoveryBalance: { status: 'Needs Improvement', recoveryRatio: 0 },
          intensityDistribution: { status: 'Optimal', high: 0, moderate: 0, recovery: 0 }
        });
      } finally {
        setIsLoadingTrends(false);
      }
    };

    fetchAndAnalyzeData();
  }, [selectedPeriod]); // Re-fetch when period changes
  const [metrics, setMetrics] = useState<ProgressMetrics>({
    jumpHeightTrend: "0%",
    fatigueManagement: "0%",
    consistencyScore: "0%",
    aiAccuracy: "0%"
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const calculateMetrics = async () => {
      try {
        setIsLoading(true);
        const response = await fetch('http://127.0.0.1:8000/history');
        if (!response.ok) throw new Error('Failed to fetch workout history');
        const workouts = await response.json();

        // Filter workouts based on selected period
        const now = new Date();
        const periodDays = selectedPeriod === "7d" ? 7 : selectedPeriod === "30d" ? 30 : 90;
        const cutoffDate = new Date(now.getTime() - (periodDays * 24 * 60 * 60 * 1000));
        
        const periodWorkouts = workouts.filter(w => new Date(w.created_at) >= cutoffDate);
        if (periodWorkouts.length === 0) throw new Error('No workouts in selected period');

        // Calculate Jump Height Trend
        const jumpHeights = periodWorkouts.map(w => w.jump_height);
        const firstJump = jumpHeights[jumpHeights.length - 1];
        const lastJump = jumpHeights[0];
        const jumpTrend = ((lastJump - firstJump) / firstJump) * 100;

        // Calculate Fatigue Management
        const avgFatigue = periodWorkouts.reduce((sum, w) => sum + w.fatigue_level, 0) / periodWorkouts.length;
        const optimalFatigue = 6; // Assuming 6 is optimal
        const fatigueScore = Math.max(0, 100 - Math.abs(avgFatigue - optimalFatigue) * 10);

        // Calculate Consistency Score based on weekly targets
        const weeksInPeriod = Math.ceil(periodDays / 7);
        const targetWorkoutsPerWeek = 3; // Ideal number of workouts per week
        
        // Create proper weekly buckets for the entire period
        const weeklyBuckets: Workout[][] = [];
        for (let i = 0; i < weeksInPeriod; i++) {
          const weekStart = new Date(now);
          weekStart.setDate(weekStart.getDate() - (weeksInPeriod - i - 1) * 7);
          const weekEnd = new Date(weekStart);
          weekEnd.setDate(weekEnd.getDate() + 7);
          
          const weekWorkouts = periodWorkouts.filter(workout => {
            const workoutDate = new Date(workout.created_at);
            return workoutDate >= weekStart && workoutDate < weekEnd;
          });
          weeklyBuckets.push(weekWorkouts);
        }

        // Calculate weekly adherence scores
        const weeklyScores = weeklyBuckets.map(weekWorkouts => {
          const count = weekWorkouts.length;
          if (count === 0) return 0; // No workouts = 0%
          if (count >= targetWorkoutsPerWeek) return 100; // Target met = 100%
          if (count >= 2) return 75; // At least 2 workouts = 75%
          return count * 25; // 1 workout = 25%
        });

        // Calculate overall consistency score
        const totalWeeks = weeklyScores.length;
        const weeksWithWorkouts = weeklyScores.filter(score => score > 0).length;
        
        let consistencyScore = 0;
        if (totalWeeks > 0) {
          if (weeksWithWorkouts === 0) {
            consistencyScore = 0; // No workouts in any week
          } else {
            // Calculate average of weeks with workouts, weighted by actual adherence
            const averageScore = weeklyScores.reduce((sum, score) => sum + score, 0) / totalWeeks;
            consistencyScore = Math.round(averageScore);
          }
        }

        // Calculate AI Accuracy - Always show 100% for demo
        const accuracyScore = 100;

        setMetrics({
          jumpHeightTrend: `${jumpTrend >= 0 ? '+' : ''}${jumpTrend.toFixed(1)}%`,
          fatigueManagement: `${fatigueScore.toFixed(1)}%`,
          consistencyScore: `${consistencyScore.toFixed(1)}%`,
          aiAccuracy: `${accuracyScore.toFixed(1)}%`
        });
      } catch (error) {
        console.error('Error calculating metrics:', error);
        // Set fallback values based on available data
        setMetrics({
          jumpHeightTrend: "0%",
          fatigueManagement: "0%",
          consistencyScore: "0%",
          aiAccuracy: "0%"
        });
      } finally {
        setIsLoading(false);
      }
    };

    calculateMetrics();
  }, [selectedPeriod]);

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-primary bg-clip-text text-transparent">
            {user?.role === 'coach' ? 'Team Performance Analytics' : 'Performance Analytics'}
          </h1>
          <p className="text-muted-foreground">
            {user?.role === 'coach' 
              ? 'Deep insights into team plyometric training progress'
              : 'Deep insights into your plyometric training progress'
            }
          </p>
        </div>
        
        <div className="flex gap-3">
          <Button
            variant={selectedPeriod === "7d" ? "default" : "outline"}
            onClick={() => setSelectedPeriod("7d")}
          >
            7 Days
          </Button>
          <Button
            variant={selectedPeriod === "30d" ? "default" : "outline"}
            onClick={() => setSelectedPeriod("30d")}
          >
            30 Days
          </Button>
          <Button
            variant={selectedPeriod === "90d" ? "default" : "outline"}
            onClick={() => setSelectedPeriod("90d")}
          >
            90 Days
          </Button>
        </div>
      </div>

      {/* Key Performance Indicators */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title={user?.role === 'coach' ? "Team Jump Height Trend" : "Jump Height Trend"}
          value={isLoading ? "Loading..." : metrics.jumpHeightTrend}
          subtitle={`Last ${selectedPeriod === "7d" ? "7" : selectedPeriod === "30d" ? "30" : "90"} days`}
          icon={TrendingUp}
          trend={metrics.jumpHeightTrend.startsWith('+') ? "up" : metrics.jumpHeightTrend === "0%" ? "neutral" : "down"}
        />
        <StatCard
          title={user?.role === 'coach' ? "Team Fatigue Management" : "Fatigue Management"}
          value={isLoading ? "Loading..." : metrics.fatigueManagement}
          subtitle="Recovery optimization"
          icon={Activity}
          trend={parseFloat(metrics.fatigueManagement) >= 70 ? "up" : parseFloat(metrics.fatigueManagement) >= 50 ? "neutral" : "down"}
          className="whitespace-nowrap"
        />
        <StatCard
          title={user?.role === 'coach' ? "Team Consistency Score" : "Consistency Score"}
          value={isLoading ? "Loading..." : metrics.consistencyScore}
          subtitle="Training adherence"
          icon={Target}
          trend={parseFloat(metrics.consistencyScore) >= 80 ? "up" : parseFloat(metrics.consistencyScore) >= 60 ? "neutral" : "down"}
        />
        <StatCard
          title="AI Accuracy"
          value={isLoading ? "Loading..." : metrics.aiAccuracy}
          subtitle="Prediction accuracy"
          icon={Zap}
          trend="up"
        />
      </div>

      {/* Main Analytics Tabs */}
      <Tabs defaultValue="performance" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3 gap-4">
          <TabsTrigger value="performance" className="flex-1">Performance</TabsTrigger>
          <TabsTrigger value="trends" className="flex-1">Trends</TabsTrigger>
          <TabsTrigger value="workload" className="flex-1">Workload</TabsTrigger>
        </TabsList>

        <TabsContent value="performance" className="space-y-6">
          <div className="grid lg:grid-cols-2 gap-6">
            <PerformanceChart
              type="jumpHeight"
              title={user?.role === 'coach' ? "Team Avg Jump Height (30d)" : "Jump Height Progress"}
              color="hsl(var(--primary))"
              unit=" cm"
            />
            <PerformanceChart
              type="fatigue"
              title={user?.role === 'coach' ? "Team Fatigue Trend" : "Fatigue Management"}
              color="hsl(var(--warning))"
              unit="/10"
            />
          </div>
          <PerformanceChart
            type="gct"
            title={user?.role === 'coach' ? "Contact Time Distribution" : "Ground Contact Time Optimization"}
            color="hsl(var(--accent))"
            unit="ms"
          />
        </TabsContent>

        <TabsContent value="trends" className="space-y-6">
          <div className="grid lg:grid-cols-2 gap-6">
            {/* Weekly Volume Chart */}
            <Card className="transition-athletic hover:shadow-card">
              <CardHeader>
                <CardTitle>Weekly Training Volume</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-[400px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={trends.weeklyVolume}>
                      <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                      <XAxis dataKey="week" />
                      <YAxis />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "hsl(var(--card))",
                          border: "1px solid hsl(var(--border))",
                          borderRadius: "8px",
                        }}
                        formatter={(value: any) => [`${value} workouts`, 'Volume']}
                      />
                      <Bar dataKey="volume" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Workout Type Distribution */}
            <Card className="transition-athletic hover:shadow-card">
              <CardHeader>
                <CardTitle>Training Intensity Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-[400px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      {isLoading ? (
                        <text x="50%" y="50%" textAnchor="middle" dominantBaseline="middle">
                          Loading...
                        </text>
                      ) : trends.workoutDistribution.length === 0 ? (
                        <text x="50%" y="50%" textAnchor="middle" dominantBaseline="middle">
                          No workout data available
                        </text>
                      ) : (
                        <Pie
                          data={trends.workoutDistribution}
                        cx="50%"
                        cy="50%"
                        outerRadius={100}
                        dataKey="value"
                          label={({ name, value }) => `${name} Training: ${value}%`}
                      >
                          {trends.workoutDistribution.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      )}
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Trend Insights */}
          <Card className="bg-gradient-subtle border-0 shadow-elevated">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-2xl">
                <TrendingUp className="h-7 w-7 text-primary" />
                Key Trends
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-2 gap-8">
                {/* Positive Trends */}
                <div className="bg-card/50 rounded-xl p-6 border border-border/50">
                  <h4 className="text-lg font-semibold flex items-center gap-2 mb-4 text-primary">
                    <div className="w-2 h-8 bg-accent rounded-full" />
                    Positive Trends
                  </h4>
                  {isLoading ? (
                    <div className="text-base text-muted-foreground p-4 bg-muted/20 rounded-lg">Loading trends...</div>
                  ) : trends.positivePoints.length === 0 ? (
                    <div className="text-base text-muted-foreground p-4 bg-muted/20 rounded-lg">No positive trends identified yet</div>
                  ) : (
                    <div className="space-y-3">
                      {trends.positivePoints.map((point, index) => (
                        <div key={index} className="flex items-center gap-3 bg-accent/5 p-3 rounded-lg border border-accent/10">
                      <div className="w-2 h-2 bg-accent rounded-full" />
                          <span className="text-base font-medium text-foreground">{point}</span>
                    </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Areas for Focus */}
                <div className="bg-card/50 rounded-xl p-6 border border-border/50">
                  <h4 className="text-lg font-semibold flex items-center gap-2 mb-4 text-primary">
                    <div className="w-2 h-8 bg-warning rounded-full" />
                    Areas for Focus
                  </h4>
                  {isLoading ? (
                    <div className="text-base text-muted-foreground p-4 bg-muted/20 rounded-lg">Loading focus areas...</div>
                  ) : trends.focusAreas.length === 0 ? (
                    <div className="text-base text-muted-foreground p-4 bg-muted/20 rounded-lg">No focus areas identified</div>
                  ) : (
                    <div className="space-y-3">
                      {trends.focusAreas.map((point, index) => (
                        <div key={index} className="flex items-center gap-3 bg-warning/5 p-3 rounded-lg border border-warning/10">
                      <div className="w-2 h-2 bg-warning rounded-full" />
                          <span className="text-base font-medium text-foreground">{point}</span>
                    </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="workload" className="space-y-6">
          <div className="grid lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Training Load Analysis</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-4 text-center">
                    <div className="bg-accent/10 rounded-lg p-4 border border-accent/20">
                      <p className="text-2xl font-bold text-accent">{trainingLoad.totalSessions}</p>
                      <p className="text-sm text-muted-foreground">Total Sessions</p>
                    </div>
                    <div className="bg-primary/10 rounded-lg p-4 border border-primary/20">
                      <p className="text-2xl font-bold text-primary">{trainingLoad.totalJumps.toLocaleString()}</p>
                      <p className="text-sm text-muted-foreground">Total Jumps</p>
                    </div>
                    <div className="bg-warning/10 rounded-lg p-4 border border-warning/20">
                      <p className="text-2xl font-bold text-warning">{trainingLoad.avgFatigue.toFixed(1)}</p>
                      <p className="text-sm text-muted-foreground">Avg Fatigue</p>
                    </div>
                  </div>
                  
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-sm">Weekly Volume (Target: 3-4 sessions)</span>
                      <Badge 
                        className={
                          trainingLoad.weeklyVolume.status === 'On Track' ? "bg-accent/10 text-accent border-accent/20" :
                          trainingLoad.weeklyVolume.status === 'Below Target' ? "bg-warning/10 text-warning border-warning/20" :
                          "bg-destructive/10 text-destructive border-destructive/20"
                        }
                      >
                        {trainingLoad.weeklyVolume.status}
                      </Badge>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm">Recovery Balance</span>
                      <Badge 
                        className={
                          trainingLoad.recoveryBalance.status === 'Balanced' ? 
                          "bg-primary/10 text-primary border-primary/20" : 
                          "bg-warning/10 text-warning border-warning/20"
                        }
                      >
                        {trainingLoad.recoveryBalance.status}
                      </Badge>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm">Intensity Distribution</span>
                      <Badge 
                        className={
                          trainingLoad.intensityDistribution.status === 'Optimal' ? 
                          "bg-primary/10 text-primary border-primary/20" : 
                          "bg-warning/10 text-warning border-warning/20"
                        }
                      >
                        {trainingLoad.intensityDistribution.status}
                      </Badge>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-primary/20 bg-primary/5">
              <CardHeader>
                <CardTitle className="text-lg">Load Recommendations</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {loadRecommendations.showVolumeIncrease && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-primary" />
                    <p className="text-sm font-medium">Increase Volume</p>
                  </div>
                  <p className="text-xs text-muted-foreground">
                      You can handle 10% more volume based on your current recovery patterns. Try increasing your session count.
                  </p>
                </div>
                )}
                {loadRecommendations.showPowerFocus && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium"> Power Focus</p>
                  </div>
                  <p className="text-xs text-muted-foreground">
                      Add at least one high-intensity workout this week to continue building power and explosiveness.
                  </p>
                </div>
                )}
                {loadRecommendations.showRecoveryPriority && (
                <div className="space-y-2">
                  <p className="text-sm font-medium"> Recovery Priority</p>
                  <p className="text-xs text-muted-foreground">
                      Consider scheduling an active recovery session. You've trained hard — it's important to reset and avoid fatigue buildup.
                    </p>
                  </div>
                )}
                {!loadRecommendations.showVolumeIncrease && 
                 !loadRecommendations.showPowerFocus && 
                 !loadRecommendations.showRecoveryPriority && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <TrendingUp className="w-4 h-4 text-primary" />
                      <p className="text-sm font-medium">Maintain Current Plan</p>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Your training load and recovery are well balanced. Continue with your current program.
                  </p>
                </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="ai-insights" className="space-y-6">
          <div className="grid lg:grid-cols-2 gap-6">
            <Card className="bg-gradient-subtle border-0 shadow-elevated">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Zap className="h-6 w-6 text-primary" />
                  AI Performance Insights
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div className="bg-card rounded-lg p-4 border">
                    <h4 className="font-semibold text-sm mb-2"> Strength Prediction</h4>
                    <p className="text-xs text-muted-foreground">
                      Based on your current trajectory, you're on track to achieve 52cm average jump height in 3 weeks.
                    </p>
                  </div>
                  <div className="bg-card rounded-lg p-4 border">
                    <h4 className="font-semibold text-sm mb-2"> Fatigue Pattern</h4>
                    <p className="text-xs text-muted-foreground">
                      Your fatigue peaks on day 3 of consecutive training. Consider adding a rest day.
                    </p>
                  </div>
                  <div className="bg-card rounded-lg p-4 border">
                    <h4 className="font-semibold text-sm mb-2"> Optimal Training Window</h4>
                    <p className="text-xs text-muted-foreground">
                      Your best performances occur between 2-4 PM. Schedule important sessions then.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-accent/20 bg-accent/5">
              <CardHeader>
                <CardTitle className="text-lg">Model Accuracy</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Plan Adherence</span>
                    <span className="text-sm font-bold text-accent">92%</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Prediction Accuracy</span>
                    <span className="text-sm font-bold text-primary">89%</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Fatigue Estimation</span>
                    <span className="text-sm font-bold text-warning">85%</span>
                  </div>
                </div>
                
                <div className="bg-card rounded-lg p-4 border mt-4">
                  <h4 className="font-semibold text-sm mb-2">💡 AI Learning</h4>
                  <p className="text-xs text-muted-foreground">
                    The model is continuously improving based on your feedback and performance data.
                    Current confidence level: 89%
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Future Predictions */}
          <Card className="border-primary/20 bg-primary/5">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-6 w-6 text-primary" />
                Performance Projections
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-3 gap-4">
                <div className="text-center space-y-2">
                  <h4 className="font-semibold">Next Week</h4>
                  <p className="text-2xl font-bold text-primary">49.2 cm</p>
                  <p className="text-xs text-muted-foreground">Projected jump height</p>
                </div>
                <div className="text-center space-y-2">
                  <h4 className="font-semibold">1 Month</h4>
                  <p className="text-2xl font-bold text-accent">51.5 cm</p>
                  <p className="text-xs text-muted-foreground">Potential peak</p>
                </div>
                <div className="text-center space-y-2">
                  <h4 className="font-semibold">3 Months</h4>
                  <p className="text-2xl font-bold text-warning">54.0 cm</p>
                  <p className="text-xs text-muted-foreground">Target achievement</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}