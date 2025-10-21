// MyPlan.tsx
import { useState, useEffect } from "react";
import { useRecommendation } from "@/contexts/RecommendationContext";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Clock, Target, Zap, Play, CheckCircle, Timer, Activity, History, RefreshCw } from "lucide-react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

interface Exercise {
  id: number;
  name: string;
  sets: number;
  reps: string;
  rest: string;
  description: string;
  completed: boolean;
}

interface WorkoutPlan {
  title: string;
  difficulty: "Low" | "Moderate" | "High";
  duration: string;
  aiNotes: string[];
  exercises: Exercise[];
}

interface CompletedWorkout {
  id: string;
  title: string;
  date: string;
  exercises: Exercise[];
  intensity: "Low" | "Moderate" | "High";
  recommendation: string;
}

// Predefined workout plans based on intensity levels
const workoutPlans = {
  moderate: {
    title: "Moderate Plyometric Session",
    difficulty: "Moderate" as const,
    duration: "30 minutes",
    aiNotes: ["Good for improving performance while staying safe", "Focus on control and rhythm"],
    exercises: [
      {
        id: 1,
        name: "Box Jumps",
        sets: 3, 
        reps: "8-10",
        rest: "90s",
        description: "Jump on a box, land softly", 
        completed: false 
      },
      { 
        id: 2, 
        name: "Lateral Bounds", 
        sets: 3, 
        reps: "6 each side", 
        rest: "60s", 
        description: "Jump side to side maintaining balance", 
        completed: false 
      },
    ],
  },
  high: {
    title: "Explosive Power Session",
    difficulty: "High" as const,
    duration: "35 minutes",
    aiNotes: ["Push your limits", "Short rest, max effort"],
    exercises: [
      {
        id: 1,
        name: "Depth Jumps",
        sets: 3,
        reps: "5", 
        rest: "60s", 
        description: "Drop and explode up", 
        completed: false 
      },
      { 
        id: 2, 
        name: "Tuck Jumps", 
        sets: 3, 
        reps: "10", 
        rest: "45s", 
        description: "Jump as high as you can bringing knees up", 
        completed: false 
      },
      { 
        id: 3, 
        name: "Broad Jumps", 
        sets: 3, 
        reps: "6", 
        rest: "90s", 
        description: "Jump forward covering max distance", 
        completed: false 
      },
    ],
  },
  recovery: {
    title: "Recovery Session",
    difficulty: "Low" as const,
    duration: "20 minutes",
    aiNotes: ["Helps recovery while keeping active", "Very low intensity"],
    exercises: [
      {
        id: 1,
        name: "Step-Ups", 
        sets: 2, 
        reps: "10 each leg", 
        rest: "60s", 
        description: "Step on a box with control", 
        completed: false 
      },
      { 
        id: 2, 
        name: "Light Jump Rope", 
        sets: 2, 
        reps: "30 seconds", 
        rest: "90s", 
        description: "Keep light contact with the ground", 
        completed: false 
      },
      { 
        id: 3, 
        name: "Walking Lunges", 
        sets: 2, 
        reps: "10 each leg",
        rest: "60s",
        description: "Focus on form and range", 
        completed: false 
      },
    ],
  },
} satisfies Record<string, WorkoutPlan>;

// Constants for localStorage keys
const STORAGE_KEYS = {
  CURRENT_PLAN: 'plyo_currentWorkoutPlan',
  EXERCISES: 'plyo_currentExercises',
  WORKOUT_STARTED: 'plyo_workoutStarted',
  COMPLETION_STATUS: 'plyo_completionStatus'
} as const;

// Helper functions for localStorage
const saveToStorage = (key: string, data: any) => {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (error) {
    console.error(`Error saving to localStorage:`, error);
  }
};

const loadFromStorage = (key: string) => {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : null;
  } catch (error) {
    console.error(`Error loading from localStorage:`, error);
    return null;
  }
};

export default function MyPlan() {
  const navigate = useNavigate();
  const { aiRecommendation, fetchLatestRecommendation } = useRecommendation();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [plan, setPlan] = useState<WorkoutPlan | null>(null);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [isWorkoutStarted, setIsWorkoutStarted] = useState(false);
  const [isWorkoutCompleted, setIsWorkoutCompleted] = useState(false);
  const [showCompletionCard, setShowCompletionCard] = useState(false);

  // Check if all exercises are completed
  const checkWorkoutCompletion = (currentExercises: Exercise[]) => {
    const allCompleted = currentExercises.every(ex => ex.completed);
    if (allCompleted && !isWorkoutCompleted) {
      handleWorkoutCompletion();
    }
  };

  // Handle workout completion
  const handleWorkoutCompletion = async () => {
    if (!plan) return;

    const completedWorkout: CompletedWorkout = {
      id: new Date().getTime().toString(),
      title: plan.title,
      date: new Date().toISOString(),
      exercises: exercises,
      intensity: plan.difficulty,
      recommendation: aiRecommendation.recommendation
    };

    try {
      // Try to save to backend first
      const response = await fetch('http://127.0.0.1:8000/complete-workout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(completedWorkout)
      });

      if (!response.ok) {
        throw new Error('Failed to save to backend');
      }
    } catch (error) {
      console.log('Falling back to localStorage:', error);
      // Fallback to localStorage
      const savedWorkouts = JSON.parse(localStorage.getItem('completedWorkouts') || '[]');
      savedWorkouts.push(completedWorkout);
      localStorage.setItem('completedWorkouts', JSON.stringify(savedWorkouts));
    }

    setIsWorkoutCompleted(true);
    setShowCompletionCard(true);
    
    // Save completion status
    saveToStorage(STORAGE_KEYS.COMPLETION_STATUS, true);
  };

  // Load completion status on mount
  useEffect(() => {
    if (!plan) return;

    // Check localStorage for completion status
    const savedWorkouts = JSON.parse(localStorage.getItem('completedWorkouts') || '[]');
    const isCompleted = savedWorkouts.some((w: CompletedWorkout) => 
      w.date === new Date().toISOString().split('T')[0] && 
      w.title === plan.title
    );
    
    setIsWorkoutCompleted(isCompleted);
  }, [plan]);

  const getWorkout = async () => {
    console.log("Getting workout plan...");
    setLoading(true);
    try {
      // First try to get the latest recommendation
      if (!aiRecommendation.recommendation || aiRecommendation.recommendation === "Loading...") {
        await fetchLatestRecommendation();
      }

      // Get the recommendation from context
      const recommendationText = aiRecommendation.recommendation.toLowerCase();
      console.log("Current recommendation:", recommendationText);

      // Helper function to detect intensity level
      const detectIntensity = (text: string): "high" | "moderate" | "recovery" => {
        // Check for explicit intensity markers
        if (text.includes("high-intensity") || text.includes("high intensity")) {
          return "high";
        }
        if (text.includes("low-intensity") || text.includes("low intensity") || text.includes("recovery")) {
          return "recovery";
        }
        if (text.includes("moderate") || text.includes("medium intensity")) {
          return "moderate";
        }

        // Check for intensity-indicating keywords
        const highIntensityKeywords = ["high", "intense", "power", "explosive", "depth jump", "maximum"];
        const recoveryKeywords = ["light", "recovery", "rest", "low", "easy", "gentle"];
        
        let highScore = 0;
        let recoveryScore = 0;

        highIntensityKeywords.forEach(keyword => {
          if (text.includes(keyword)) highScore++;
        });

        recoveryKeywords.forEach(keyword => {
          if (text.includes(keyword)) recoveryScore++;
        });

        console.log("Intensity scores:", { highScore, recoveryScore });

        if (highScore > recoveryScore) return "high";
        if (recoveryScore > 0) return "recovery";
        return "moderate"; // default to moderate if no clear indicators
      };

      // Determine the intensity level
      const intensity = detectIntensity(recommendationText);
      console.log("Detected intensity:", intensity);

      // Select the appropriate plan
      const selectedPlan = workoutPlans[intensity];
      console.log("Selected workout plan:", selectedPlan);

      // Save the new plan to localStorage
      saveToStorage(STORAGE_KEYS.CURRENT_PLAN, selectedPlan);
      
      // Reset exercise completion status
      const freshExercises = selectedPlan.exercises.map(ex => ({ ...ex, completed: false }));
      
      setPlan({ ...selectedPlan, exercises: freshExercises });
      setExercises(freshExercises);
      setIsWorkoutStarted(false);
      
      // Save initial state to localStorage
      saveToStorage(STORAGE_KEYS.EXERCISES, freshExercises);
      saveToStorage(STORAGE_KEYS.WORKOUT_STARTED, false);
    } catch (err) {
      console.error("Error fetching workout:", err);
      alert("Failed to load workout plan. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const toggleExerciseComplete = (id: number) => {
    const updatedExercises = exercises.map(ex =>
      ex.id === id ? { ...ex, completed: !ex.completed } : ex
    );

    // Update state
    setExercises(updatedExercises);
    
    // Save exercise state to localStorage
    saveToStorage(STORAGE_KEYS.EXERCISES, updatedExercises);
    
    // Check if all exercises are completed
    const allCompleted = updatedExercises.every(ex => ex.completed);
    if (allCompleted) {
      setIsWorkoutStarted(false);
      saveToStorage(STORAGE_KEYS.WORKOUT_STARTED, false);
    }
    
    console.log("Updated workout state:", {
      exercises: updatedExercises,
      allCompleted
    });
  };

  // Load saved state from localStorage on mount
  useEffect(() => {
    const loadSavedState = () => {
      try {
        const savedPlan = loadFromStorage(STORAGE_KEYS.CURRENT_PLAN);
        const savedExercises = loadFromStorage(STORAGE_KEYS.EXERCISES);
        const savedWorkoutStarted = loadFromStorage(STORAGE_KEYS.WORKOUT_STARTED);
        const savedCompletion = loadFromStorage(STORAGE_KEYS.COMPLETION_STATUS);

        console.log("Attempting to load saved state:", {
          savedPlan,
          savedExercises,
          savedWorkoutStarted,
          savedCompletion
        });

        if (savedPlan && savedExercises) {
          console.log("Restoring saved workout state");
          setPlan(savedPlan);
          setExercises(savedExercises);
          setIsWorkoutStarted(savedWorkoutStarted === true);
          setIsWorkoutCompleted(savedCompletion === true);
          setShowCompletionCard(savedCompletion === true);
        } else {
          console.log("No saved workout state found");
        }
      } catch (error) {
        console.error("Error loading saved state:", error);
      }
    };

    loadSavedState();
  }, []);

  // Always update plan when recommendation changes
  useEffect(() => {
    console.log("Recommendation changed:", aiRecommendation);
    if (aiRecommendation.recommendation && aiRecommendation.recommendation !== "Loading...") {
      console.log("Loading workout plan for:", aiRecommendation.recommendation);
      getWorkout();
    }
  }, [aiRecommendation.recommendation]);

  const completedExercises = exercises.filter(ex => ex.completed).length;
  const progressPercentage = (completedExercises / exercises.length) * 100;

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold bg-gradient-primary bg-clip-text text-transparent">
          {user?.role === 'coach' ? 'Session Ideas' : 'Customized Plyometric Session'}
        </h1>
        <p className="text-muted-foreground">
          {user?.role === 'coach' 
            ? 'Suggested workouts based on team performance data'
            : 'Automatically generated based on your performance data'
          }
        </p>
      </div>

      {!plan ? (
        <Button 
          className="w-full h-12 bg-gradient-primary hover:bg-gradient-primary/90 shadow-glow text-lg"
          onClick={getWorkout}
          disabled={loading}
        >
          {loading ? "Loading Plan..." : user?.role === 'coach' ? "Load Session Ideas" : "Load My AI Workout"}
        </Button>
      ) : (
        <>
          <Card className="bg-gradient-subtle border-0 shadow-elevated">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-2xl font-bold flex items-center gap-2">
                  <Zap className="h-7 w-7 text-primary" />
                  {plan.title}
                </CardTitle>
                <Badge>{plan.difficulty}</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                <div className="flex items-center gap-2">
                  <Clock className="h-5 w-5 text-primary" />
                  <span className="font-medium">{plan.duration}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Target className="h-5 w-5 text-accent" />
                  <span className="font-medium">{exercises.length} exercises</span>
                </div>
                <div className="flex items-center gap-2">
                  <Timer className="h-5 w-5 text-warning" />
                  <span className="font-medium">
                    {completedExercises}/{exercises.length} completed
                  </span>
                </div>
              </div>

              <Progress value={progressPercentage} className="h-3" />

              {!isWorkoutStarted ? (
                                  <Button 
                    onClick={() => {
                      setIsWorkoutStarted(true);
                      saveToStorage(STORAGE_KEYS.WORKOUT_STARTED, true);
                    }}
                    className="w-full h-12 bg-gradient-primary text-lg font-semibold"
                    disabled={exercises.every(ex => ex.completed) || user?.role === 'coach'}
                  >
                    <Play className="mr-2 h-5 w-5" />
                    {user?.role === 'coach' ? 'View Session Details' : exercises.every(ex => ex.completed) ? 'Workout Completed' : 'Start Workout'}
                  </Button>
              ) : (
                <div className="bg-accent/10 rounded-lg p-4 border border-accent/20">
                  <div className="flex items-center justify-center gap-2">
                    <Activity className="w-4 h-4 text-accent" />
                    <p className="text-accent font-medium">
                      {exercises.every(ex => ex.completed) 
                        ? 'Workout completed! Great job!' 
                        : 'Workout in progress - Keep going!'}
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-semibold flex items-center gap-2">
                <Zap className="h-5 w-5 text-primary" />
                AI Notes
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {plan.aiNotes.map((note: string, idx: number) => (
                  <li key={idx} className="text-sm text-muted-foreground">• {note}</li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <div className="space-y-4">
            {exercises.map((exercise, index) => (
              <Card key={exercise.id}>
                <CardContent className="p-6 flex justify-between items-center">
                  <div>
                    <h3 className="font-semibold text-lg">{index + 1}. {exercise.name}</h3>
                    <p className="text-sm text-muted-foreground">{exercise.description}</p>
                    <div className="text-xs text-muted-foreground mt-1">
                      Sets: {exercise.sets}, Reps: {exercise.reps}, Rest: {exercise.rest}
                    </div>
                  </div>
                  <Button
                    variant={exercise.completed ? "outline" : "default"}
                    onClick={() => toggleExerciseComplete(exercise.id)}
                    disabled={!isWorkoutStarted || user?.role === 'coach'}
                  >
                    {user?.role === 'coach' ? "View Details" : exercise.completed ? "Completed" : "Mark Complete"}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>


        </>
      )}
    </div>
  );
}