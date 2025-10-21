import { MoreHorizontal, Trash2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/hooks/use-toast";

interface WorkoutHistory {
  id: number;
  created_at: string;
  workout_type: string | null;  // Make it explicitly nullable
  jump_height: number;
  fatigue_level: number;
  recommendation: string;
  ground_contact_time: number;
}

export interface WorkoutHistoryTableProps {
  searchTerm: string;
  filterType: string;
  timeRange: string;
}

// Helper function to determine plan intensity based on recommendation
const getPlanIntensity = (recommendation: string): string => {
  const lowerRec = recommendation.toLowerCase();
  if (lowerRec.includes('high') || lowerRec.includes('intense') || lowerRec.includes('power')) {
    return 'High-Intensity';
  } else if (lowerRec.includes('low') || lowerRec.includes('recovery') || lowerRec.includes('light')) {
    return 'Low-Intensity';
  }
  return 'Moderate';
};

const getPlanTypeBadge = (planType: string) => {
  switch (planType) {
    case "High-Intensity":
      return <Badge className="bg-destructive/10 text-destructive border-destructive/20">High-Intensity</Badge>;
    case "Moderate":
      return <Badge className="bg-primary/10 text-primary border-primary/20">Moderate</Badge>;
    case "Low-Intensity":
      return <Badge className="bg-accent/10 text-accent border-accent/20">Low-Intensity</Badge>;
    default:
      return <Badge variant="outline">{planType}</Badge>;
  }
};

export function WorkoutHistoryTable({ searchTerm, filterType, timeRange }: WorkoutHistoryTableProps): JSX.Element {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [workouts, setWorkouts] = useState<WorkoutHistory[]>([]);
  const [rawData, setRawData] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchWorkoutHistory = async () => {
      setIsLoading(true);
      try {
        console.log('Fetching workout history...');
        const response = await fetch('http://127.0.0.1:8000/history');
        if (!response.ok) {
          throw new Error(`Failed to fetch workout history: ${response.status}`);
        }
        const data = await response.json();
        console.log('Raw API response:', data);
        setRawData(data);  // Store raw data
        
        // Log each workout's data
        if (Array.isArray(data)) {
          data.forEach((workout, index) => {
            console.log(`Workout ${index + 1}:`, {
              id: workout.id,
              type: workout.workout_type,
              created_at: workout.created_at,
              all_fields: workout
            });
          });
        }
        
        // Validate and transform the data
        const processedData = Array.isArray(data) ? data.map(workout => {
          // Log each workout's raw data
          console.log('Processing workout:', {
            id: workout.id,
            type: workout.workout_type,
            raw: workout
          });
          
          // Format workout type to match Submit Performance options
          let workoutType = workout.workout_type;
          
          if (workoutType) {
            // Convert to proper format (Box Jumps, Depth Jumps, Split Jumps)
            switch (workoutType.toLowerCase().trim()) {
              case 'box jumps':
              case 'box-jumps':
              case 'box_jumps':
              case 'boxjumps':
                workoutType = 'Box Jumps';
                break;
              case 'depth jumps':
              case 'depth-jumps':
              case 'depth_jumps':
              case 'depthjumps':
                workoutType = 'Depth Jumps';
                break;
              case 'split jumps':
              case 'split-jumps':
              case 'split_jumps':
              case 'splitjumps':
                workoutType = 'Split Jumps';
                break;
              default:
                // Keep original if no match found
                workoutType = workoutType
                  .split(/[-_\s]+/)
                  .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
                  .join(' ');
            }
          }
          
          console.log(`Workout ${workout.id} type after formatting:`, workoutType);
          
          return {
            ...workout,
            workout_type: workoutType || null
          };
        }) : [];
        
        console.log('Processed workout data:', processedData);
        setWorkouts(processedData);
      } catch (error) {
        console.error('Error fetching workout history:', error);
        toast({
          title: "Error",
          description: error instanceof Error ? error.message : "Failed to load workout history",
          variant: "destructive",
        });
        setWorkouts([]); // Set empty array on error
      } finally {
        setIsLoading(false);
      }
    };

    fetchWorkoutHistory();
  }, []);

  // Filter workouts based on search term, type, and time range
  const filteredWorkouts = workouts.filter(workout => {
    try {
      // Ensure workout has all required properties
      if (!workout || typeof workout !== 'object') {
        console.warn('Invalid workout object:', workout);
        return false;
      }

      // Search filter - check both workout type and recommendation
      const workoutType = workout.workout_type?.toLowerCase() || '';
      const recommendation = workout.recommendation?.toLowerCase() || '';
      const searchTermLower = searchTerm.toLowerCase();
      const searchMatch = searchTerm === "" || 
        workoutType.includes(searchTermLower) ||
        recommendation.includes(searchTermLower);
    
      // Type filter
      const normalizedWorkoutType = workoutType.toLowerCase().replace(/[^a-z]/g, ''); // Remove all non-letter characters
      const typeMatch = filterType === "all" || 
        (filterType === "box-jumps" && normalizedWorkoutType.includes("box")) ||
        (filterType === "depth-jumps" && normalizedWorkoutType.includes("depth")) ||
        (filterType === "plyometric" && normalizedWorkoutType.includes("split"));

      // Time range filter
      let timeMatch = true;
      if (workout.created_at) {
        const workoutDate = new Date(workout.created_at);
        const now = new Date();
        if (!isNaN(workoutDate.getTime())) {
          const daysDiff = Math.floor((now.getTime() - workoutDate.getTime()) / (1000 * 60 * 60 * 24));
          
          switch (timeRange) {
            case "7days":
              timeMatch = daysDiff <= 7;
              break;
            case "30days":
              timeMatch = daysDiff <= 30;
              break;
            case "90days":
              timeMatch = daysDiff <= 90;
              break;
            case "all-time":
              timeMatch = true;
              break;
            default: // "recent"
              timeMatch = true;
          }
        }
      }

      return searchMatch && typeMatch && timeMatch;
    } catch (error) {
      console.error('Error filtering workout:', error, workout);
      return false;
    }
  });
  return (
    <Card className="transition-athletic hover:shadow-card">
      <CardHeader>
        <CardTitle className="text-xl font-semibold">Recent Workouts</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="rounded-lg border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/30">
                <TableHead className="font-semibold">Date</TableHead>
                <TableHead className="font-semibold">Type</TableHead>
                <TableHead className="font-semibold">Jump Height</TableHead>
                <TableHead className="font-semibold">Ground Contact Time</TableHead>
                <TableHead className="font-semibold">Fatigue</TableHead>
                <TableHead className="font-semibold">Plan Type</TableHead>
                <TableHead className="w-12"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    Loading workout history...
                  </TableCell>
                </TableRow>
              ) : workouts.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    No workout history available
                  </TableCell>
                </TableRow>
              ) : filteredWorkouts.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    No workouts match your filters
                  </TableCell>
                </TableRow>
              ) : (
                filteredWorkouts.map((workout) => (
                  <TableRow key={workout.id} className="hover:bg-muted/20 transition-athletic">
                    <TableCell className="font-medium">
                      {workout.created_at ? new Date(workout.created_at).toLocaleDateString('en-US', {
                        month: '2-digit',
                        day: '2-digit',
                        year: 'numeric'
                      }) : 'N/A'}
                    </TableCell>
                    <TableCell>
                      {(() => {
                        // Debug: Log the full workout object
                        console.log('Rendering workout row:', workout);
                        console.log('Workout type value:', workout.workout_type);
                        
                        // Direct access to workout_type without transformation
                        return workout.workout_type ? (
                          <Badge 
                            variant="outline" 
                            className="font-medium bg-primary/5 text-primary border-primary/20"
                          >
                            {workout.workout_type}
                          </Badge>
                        ) : (
                          <span className="text-muted-foreground text-sm">—</span>
                        );
                      })()}
                    </TableCell>
                  <TableCell className="font-semibold text-primary">
                      {typeof workout.jump_height === 'number' ? `${workout.jump_height.toFixed(1)} cm` : 'N/A'}
                    </TableCell>
                    <TableCell className="font-semibold text-accent">
                      {typeof workout.ground_contact_time === 'number' ? `${workout.ground_contact_time.toFixed(1)} ms` : 'N/A'}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                        <span className="text-sm font-medium">{typeof workout.fatigue_level === 'number' ? `${workout.fatigue_level}/10` : 'N/A'}</span>
                      <div className="w-16 h-2 bg-muted rounded-full overflow-hidden">
                        <div 
                          className={`h-full rounded-full ${
                              workout.fatigue_level <= 3 ? 'bg-accent' :
                              workout.fatigue_level <= 6 ? 'bg-warning' : 'bg-destructive'
                          }`}
                            style={{ width: `${(workout.fatigue_level / 10) * 100}%` }}
                        />
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                      {getPlanTypeBadge(getPlanIntensity(workout.recommendation))}
                  </TableCell>
                  <TableCell>
                    {user?.role !== 'coach' && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            onClick={async () => {
                              try {
                                const response = await fetch(`http://127.0.0.1:8000/workout/${workout.id}`, {
                                  method: 'DELETE',
                                });
                                
                                if (!response.ok) {
                                  throw new Error('Failed to delete workout');
                                }
                                
                                // Show success toast
                                toast({
                                  title: "Success",
                                  description: "Workout deleted successfully",
                                });
                                
                                // Update local state to remove the deleted workout
                                setWorkouts(prevWorkouts => 
                                  prevWorkouts.filter(w => w.id !== workout.id)
                                );
                              } catch (error) {
                                console.error('Error deleting workout:', error);
                                toast({
                                  title: "Error",
                                  description: "Failed to delete workout",
                                  variant: "destructive",
                                });
                              }
                            }}
                            className="text-destructive focus:text-destructive"
                          >
                            <Trash2 className="mr-2 h-4 w-4" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </TableCell>
                </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}