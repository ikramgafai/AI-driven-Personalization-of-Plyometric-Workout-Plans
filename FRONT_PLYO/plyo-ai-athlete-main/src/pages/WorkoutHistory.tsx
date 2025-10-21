import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Calendar, Filter, Search, TrendingUp, Award, Target, Download } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import * as XLSX from 'xlsx';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { WorkoutHistoryTable, type WorkoutHistoryTableProps } from "@/components/ui/workout-history-table";
import { StatCard } from "@/components/ui/stat-card";

interface WorkoutStats {
  totalWorkouts: number;
  thisMonth: number;
  avgJumpHeight: number;
  bestJumpHeight: number;
  bestJumpDate: Date | null;
  avgFatigue: number;
}

interface Workout {
  id: number;
  jump_height: number;
  fatigue_level: number;
  ground_contact_time: number;
  workout_type: string;
  recommendation: string;
  created_at: string;
}

export default function WorkoutHistory() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [timeRange, setTimeRange] = useState("recent");
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [isExporting, setIsExporting] = useState(false);
  const [stats, setStats] = useState<WorkoutStats>({
    totalWorkouts: 0,
    thisMonth: 0,
    avgJumpHeight: 0,
    bestJumpHeight: 0,
    bestJumpDate: null,
    avgFatigue: 0,
  });

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await fetch('http://127.0.0.1:8000/history');
        if (!response.ok) {
          throw new Error('Failed to fetch workout history');
        }
        const workoutsData = await response.json();
        setWorkouts(workoutsData);
        
        // Calculate stats from workouts data
        const now = new Date();
        const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        
        // Total workouts
        const totalWorkouts = workoutsData.length;
        
        // Workouts this month
        const thisMonth = workoutsData.filter(w => new Date(w.created_at) >= firstDayOfMonth).length;
        
        // Average jump height
        const avgJumpHeight = workoutsData.length > 0
          ? workoutsData.reduce((sum, w) => sum + w.jump_height, 0) / workoutsData.length
          : 0;
        
        // Best jump and its date
        const bestJump = workoutsData.reduce((best, w) => 
          (!best || w.jump_height > best.jump_height) ? w : best
        , null);
        
        // Average fatigue
        const avgFatigue = workoutsData.length > 0
          ? workoutsData.reduce((sum, w) => sum + w.fatigue_level, 0) / workoutsData.length
          : 0;

        setStats({
          totalWorkouts,
          thisMonth,
          avgJumpHeight,
          bestJumpHeight: bestJump ? bestJump.jump_height : 0,
          bestJumpDate: bestJump ? new Date(bestJump.created_at) : null,
          avgFatigue,
        });
      } catch (error) {
        console.error('Error fetching workout stats:', error);
      }
    };

    fetchStats();
  }, []);

  const exportWorkoutData = async () => {
    try {
      setIsExporting(true);
      
      // Filter workouts based on current filters
      let filteredWorkouts = [...workouts];
      
      // Apply type filter
      if (filterType !== 'all') {
        filteredWorkouts = filteredWorkouts.filter(w => {
          const type = w.workout_type.toLowerCase();
          switch (filterType) {
            case 'box-jumps':
              return type.includes('box');
            case 'depth-jumps':
              return type.includes('depth');
            case 'plyometric':
              return type.includes('split');
            default:
              return true;
          }
        });
      }
      
      // Apply time range filter
      const now = new Date();
      switch (timeRange) {
        case '7days':
          const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          filteredWorkouts = filteredWorkouts.filter(w => new Date(w.created_at) >= sevenDaysAgo);
          break;
        case '30days':
          const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
          filteredWorkouts = filteredWorkouts.filter(w => new Date(w.created_at) >= thirtyDaysAgo);
          break;
        case '90days':
          const ninetyDaysAgo = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
          filteredWorkouts = filteredWorkouts.filter(w => new Date(w.created_at) >= ninetyDaysAgo);
          break;
        case 'recent':
          // Keep all recent workouts (default behavior)
          break;
        case 'all-time':
          // Keep all workouts
          break;
      }
      
      // Apply search filter
      if (searchTerm) {
        filteredWorkouts = filteredWorkouts.filter(w => 
          w.workout_type.toLowerCase().includes(searchTerm.toLowerCase()) ||
          w.recommendation.toLowerCase().includes(searchTerm.toLowerCase())
        );
      }
      
      // Prepare data for export
      const exportData = filteredWorkouts.map(workout => ({
        'Date': new Date(workout.created_at).toLocaleDateString('en-US', {
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit'
        }),
        'Type': workout.workout_type,
        'Jump Height (cm)': workout.jump_height,
        'Ground Contact Time (ms)': workout.ground_contact_time,
        'Fatigue Level': workout.fatigue_level,
        'Plan Type': workout.recommendation,
        'ID': workout.id
      }));
      
      // Create workbook and worksheet
      const workbook = XLSX.utils.book_new();
      const worksheet = XLSX.utils.json_to_sheet(exportData);
      
      // Set column widths
      const columnWidths = [
        { wch: 20 }, // Date
        { wch: 15 }, // Type
        { wch: 15 }, // Jump Height
        { wch: 20 }, // Ground Contact Time
        { wch: 15 }, // Fatigue Level
        { wch: 20 }, // Plan Type
        { wch: 10 }  // ID
      ];
      worksheet['!cols'] = columnWidths;
      
      // Add worksheet to workbook
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Workout History');
      
      // Create summary sheet
      const summaryData = [
        { 'Metric': 'Total Workouts', 'Value': filteredWorkouts.length },
        { 'Metric': 'Average Jump Height (cm)', 'Value': filteredWorkouts.length > 0 ? (filteredWorkouts.reduce((sum, w) => sum + w.jump_height, 0) / filteredWorkouts.length).toFixed(1) : '0' },
        { 'Metric': 'Best Jump Height (cm)', 'Value': filteredWorkouts.length > 0 ? Math.max(...filteredWorkouts.map(w => w.jump_height)).toFixed(1) : '0' },
        { 'Metric': 'Average Ground Contact Time (ms)', 'Value': filteredWorkouts.length > 0 ? (filteredWorkouts.reduce((sum, w) => sum + w.ground_contact_time, 0) / filteredWorkouts.length).toFixed(1) : '0' },
        { 'Metric': 'Average Fatigue Level', 'Value': filteredWorkouts.length > 0 ? (filteredWorkouts.reduce((sum, w) => sum + w.fatigue_level, 0) / filteredWorkouts.length).toFixed(1) : '0' },
        { 'Metric': 'Export Date', 'Value': new Date().toLocaleDateString('en-US') },
        { 'Metric': 'Filters Applied', 'Value': (() => {
          const filters = [];
          if (filterType !== 'all') filters.push(`Type: ${filterType}`);
          if (timeRange !== 'recent') filters.push(`Time: ${timeRange}`);
          if (searchTerm) filters.push(`Search: "${searchTerm}"`);
          return filters.length > 0 ? filters.join(', ') : 'None';
        })() }
      ];
      
      const summaryWorksheet = XLSX.utils.json_to_sheet(summaryData);
      summaryWorksheet['!cols'] = [{ wch: 30 }, { wch: 20 }];
      XLSX.utils.book_append_sheet(workbook, summaryWorksheet, 'Summary');
      
      // Generate filename with current date
      const currentDate = new Date().toISOString().split('T')[0];
      const filterSuffix = filterType !== 'all' ? `_${filterType}` : '';
      const timeSuffix = timeRange !== 'recent' ? `_${timeRange}` : '';
      const filename = `plyo_workout_history${filterSuffix}${timeSuffix}_${currentDate}.xlsx`;
      
      // Export the file
      XLSX.writeFile(workbook, filename);
      
      // Show success message
      alert(`Successfully exported ${filteredWorkouts.length} workouts to ${filename}`);
      
    } catch (error) {
      console.error('Error exporting data:', error);
      alert('Failed to export data. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

 
  

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-primary bg-clip-text text-transparent">
            {user?.role === 'coach' ? 'Recent Sessions' : 'Workout History'}
          </h1>
          <p className="text-muted-foreground">
            {user?.role === 'coach' 
              ? 'Track team progress and analyze performance trends'
              : 'Track your progress and analyze performance trends'
            }
          </p>
        </div>
        
        <div className="flex gap-3">
          <Button 
            variant="outline" 
            className="gap-2"
            onClick={exportWorkoutData}
            disabled={isExporting || workouts.length === 0}
          >
            {isExporting ? (
              <>
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                Exporting...
              </>
            ) : (
              <>
                <Download className="h-4 w-4" />
                Export Data
              </>
            )}
          </Button>
          <Button 
            onClick={() => navigate('/analytics')}
            className="bg-gradient-primary hover:bg-gradient-primary/90 gap-2"
          >
            <TrendingUp className="h-4 w-4" />
            View Analytics
          </Button>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title={user?.role === 'coach' ? "Team Sessions" : "Total Workouts"}
          value={stats.totalWorkouts.toString()}
          subtitle={`+${stats.thisMonth} this month`}
          icon={Calendar}
          trend={stats.thisMonth > 0 ? "up" : "neutral"}
        />
        <StatCard
          title={user?.role === 'coach' ? "Team Avg Jump Height" : "Avg Jump Height"}
          value={`${stats.avgJumpHeight.toFixed(1)} cm`}
          subtitle="All time average"
          icon={TrendingUp}
          trend="neutral"
        />
        <StatCard
          title={user?.role === 'coach' ? "Team Best" : "Personal Best"}
          value={`${stats.bestJumpHeight.toFixed(1)} cm`}
          subtitle={stats.bestJumpDate 
            ? `Achieved ${Math.floor((new Date().getTime() - stats.bestJumpDate.getTime()) / (1000 * 60 * 60 * 24))} days ago`
            : "No records yet"}
          icon={Award}
          trend="up"
        />
        <StatCard
          title={user?.role === 'coach' ? "Team Avg Fatigue" : "Avg Fatigue"}
          value={`${stats.avgFatigue.toFixed(1)}/10`}
          subtitle={stats.avgFatigue <= 5 ? "Good recovery" : stats.avgFatigue <= 7 ? "Moderate fatigue" : "High fatigue"}
          icon={Calendar}
          trend={stats.avgFatigue <= 5 ? "up" : stats.avgFatigue <= 7 ? "neutral" : "down"}
        />
      </div>

      

      {/* Filters and Search */}
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search workouts..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            
            <div className="flex gap-3">
              <Select value={filterType} onValueChange={setFilterType}>
                <SelectTrigger className="w-40">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="Filter by type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="box-jumps">Box Jumps</SelectItem>
                  <SelectItem value="depth-jumps">Depth Jumps</SelectItem>
                  <SelectItem value="plyometric">Split Jumps</SelectItem>
                </SelectContent>
              </Select>
              
              <Select value={timeRange} onValueChange={setTimeRange}>
                <SelectTrigger className="w-40">
                  <Calendar className="h-4 w-4 mr-2" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="recent">Most Recent</SelectItem>
                  <SelectItem value="7days">Last 7 Days</SelectItem>
                  <SelectItem value="30days">Last 30 Days</SelectItem>
                  <SelectItem value="90days">Last 90 Days</SelectItem>
                  <SelectItem value="all-time">All Time</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Workout History Table */}
      <WorkoutHistoryTable 
        searchTerm={searchTerm}
        filterType={filterType}
        timeRange={timeRange}
      />

      {/* Additional Insights */}
      <div className="grid md:grid-cols-2 gap-6">
        

       
      </div>
    </div>
  );
}