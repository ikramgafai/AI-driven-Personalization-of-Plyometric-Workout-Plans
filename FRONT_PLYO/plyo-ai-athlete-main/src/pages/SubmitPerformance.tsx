import { useState } from "react";
import { useRecommendation } from "@/contexts/RecommendationContext";
import {
  Activity,
  Zap,
  Flame,
  Users,
  Sparkles,
  CheckCircle,
  Dumbbell,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/hooks/use-toast";

interface PerformanceData {
  jumpHeight: string;
  fatigueLevel: number;
  groundContactTime: string;
  workoutType: string;
}

export default function SubmitPerformance() {
  const { setManualRecommendation } = useRecommendation();
  const [formData, setFormData] = useState<PerformanceData>({
    jumpHeight: "",
    fatigueLevel: 5,
    groundContactTime: "",
    workoutType: "Box Jumps",
  });

  const [recommendation, setRecommendation] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.jumpHeight || !formData.groundContactTime) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields.",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch("http://127.0.0.1:8000/predict", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          jump_height_cm: parseFloat(formData.jumpHeight),
          fatigue_level: formData.fatigueLevel,
          ground_contact_time_ms: parseFloat(formData.groundContactTime),
          workout_type: formData.workoutType, // Include in request
        }),
      });

      const result = await response.json();
      setRecommendation(result.recommended_plan);

      // Update the global recommendation context
      setManualRecommendation({
        lastUpdated: new Date(), // This will be overridden by the context
        recommendation: result.recommended_plan,
        confidence: 0.9,
        jump_height: parseFloat(formData.jumpHeight),
        fatigue_level: formData.fatigueLevel,
        ground_contact_time: parseFloat(formData.groundContactTime),
      });

      toast({
        title: "Performance Submitted!",
        description: `AI recommends: ${result.recommended_plan}`,
      });
    } catch (error) {
      toast({
        title: "Submission Failed",
        description: "Could not connect to the backend.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const getFatigueColor = (level: number) => {
    if (level <= 3) return "text-accent";
    if (level <= 6) return "text-warning";
    return "text-destructive";
  };

  const getFatigueLabel = (level: number) => {
    if (level <= 3) return "Low";
    if (level <= 6) return "Moderate";
    return "High";
  };

  const getPlanTypeIcon = (plan: string) => {
    if (plan?.includes("Split")) return <Users className="w-4 h-4" />;
    if (plan?.includes("Depth")) return <Zap className="w-4 h-4" />;
    if (plan?.includes("Box")) return <Flame className="w-4 h-4" />;
    if (plan?.includes("Circuit")) return <Dumbbell className="w-4 h-4" />;
    return <Activity className="w-4 h-4" />;
  };

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold bg-gradient-primary bg-clip-text text-transparent">
          Submit Your Latest Performance
        </h1>
        <p className="text-muted-foreground text-lg">
          Help our AI create the perfect training plan for you
        </p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Form */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-6 w-6 text-primary" />
              Performance Metrics
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <Label htmlFor="workoutType">Workout Type *</Label>
                <select
                  id="workoutType"
                  value={formData.workoutType}
                  onChange={(e) =>
                    setFormData({ ...formData, workoutType: e.target.value })
                  }
                  className="w-full border border-border rounded-md px-3 py-2 mt-1"
                >
                  <option value="Box Jumps">Box Jumps</option>
                  <option value="Depth Jumps">Depth Jumps</option>
                  <option value="Split Jumps">Split Jumps</option>
                </select>
              </div>

              <div>
                <Label htmlFor="jumpHeight">Jump Height (cm) *</Label>
                <Input
                  id="jumpHeight"
                  type="number"
                  step="0.1"
                  value={formData.jumpHeight}
                  onChange={(e) =>
                    setFormData({ ...formData, jumpHeight: e.target.value })
                  }
                />
              </div>

              <div>
                <Label>Fatigue Level: {formData.fatigueLevel}/10</Label>
                <Slider
                  value={[formData.fatigueLevel]}
                  onValueChange={(value) =>
                    setFormData({ ...formData, fatigueLevel: value[0] })
                  }
                  max={10}
                  min={1}
                  step={1}
                />
                <div
                  className={`text-sm mt-1 ${getFatigueColor(
                    formData.fatigueLevel
                  )}`}
                >
                  {getFatigueLabel(formData.fatigueLevel)}
                </div>
              </div>

              <div>
                <Label htmlFor="gct">Ground Contact Time (ms) *</Label>
                <Input
                  id="gct"
                  type="number"
                  value={formData.groundContactTime}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      groundContactTime: e.target.value,
                    })
                  }
                />
              </div>

              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Submitting..." : "Get AI Recommendation"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Result */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle
                className={`h-6 w-6 ${
                  recommendation ? "text-accent" : "text-muted-foreground"
                }`}
              />
              AI Recommendation
            </CardTitle>
          </CardHeader>
          <CardContent>
            {recommendation ? (
              <div className="space-y-3 text-center">
                <div className="text-4xl">{getPlanTypeIcon(recommendation)}</div>
                <h3 className="text-xl font-bold mt-2">{recommendation}</h3>
                <Badge className="mt-2">Personalized Plan</Badge>
              </div>
            ) : (
              <p className="text-center text-muted-foreground py-12">
                Submit your metrics to receive your AI workout recommendation
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
