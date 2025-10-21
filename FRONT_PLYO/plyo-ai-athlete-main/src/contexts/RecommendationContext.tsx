import { createContext, useContext, useState, ReactNode, useEffect } from 'react';

interface AIRecommendation {
  lastUpdated: Date;
  recommendation: string;
  confidence: number;
  jump_height: number;
  fatigue_level: number;
  ground_contact_time: number;
}

interface RecommendationContextType {
  aiRecommendation: AIRecommendation;
  setAiRecommendation: (recommendation: AIRecommendation) => void;
  setManualRecommendation: (recommendation: AIRecommendation) => void;
  fetchLatestRecommendation: () => Promise<void>;
  isLoading: boolean;
  error: string | null;
}

const RecommendationContext = createContext<RecommendationContextType | undefined>(undefined);

export const useRecommendation = () => {
  const context = useContext(RecommendationContext);
  if (!context) {
    throw new Error('useRecommendation must be used within a RecommendationProvider');
  }
  return context;
};

interface RecommendationProviderProps {
  children: ReactNode;
}

export const RecommendationProvider = ({ children }: RecommendationProviderProps) => {
  const [aiRecommendation, setAiRecommendation] = useState<AIRecommendation>({
    lastUpdated: new Date(),
    recommendation: "Loading...",
    confidence: 0,
    jump_height: 0,
    fatigue_level: 0,
    ground_contact_time: 0,
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastManualUpdate, setLastManualUpdate] = useState<Date | null>(null);

  const setManualRecommendation = (recommendation: AIRecommendation) => {
    // Always use current time for manual updates, regardless of what the backend returns
    const currentTime = new Date();
    setAiRecommendation({
      ...recommendation,
      lastUpdated: currentTime
    });
    setLastManualUpdate(currentTime);
  };

  const fetchLatestRecommendation = async () => {
    // Don't fetch if we have a manually set recommendation that's very recent
    if (lastManualUpdate) {
      const timeSinceManualSet = Date.now() - lastManualUpdate.getTime();
      if (timeSinceManualSet < 5 * 60 * 1000) { // 5 minutes
        return;
      }
    }
    
    setIsLoading(true);
    setError(null);
    
    try {
      const res = await fetch("http://127.0.0.1:8000/latest");
      const data = await res.json();

      if (data?.recommendation) {
        const fatigue = data.fatigue_level;
        // Use current time if created_at is not available or invalid
        const updatedAt = data.created_at ? new Date(data.created_at) : new Date();

        setAiRecommendation({
          lastUpdated: updatedAt,
          recommendation: data.recommendation,
          confidence: 0.9,
          jump_height: data.jump_height,
          fatigue_level: fatigue,
          ground_contact_time: data.ground_contact_time,
        });
        setLastManualUpdate(null);
      }
    } catch (err) {
      console.error("Failed to load recommendation:", err);
      setError("Failed to load recommendation");
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch recommendation on mount
  useEffect(() => {
    fetchLatestRecommendation();
  }, []);

  return (
    <RecommendationContext.Provider 
      value={{ 
        aiRecommendation, 
        setAiRecommendation, 
        setManualRecommendation,
        fetchLatestRecommendation,
        isLoading,
        error
      }}
    >
      {children}
    </RecommendationContext.Provider>
  );
}; 