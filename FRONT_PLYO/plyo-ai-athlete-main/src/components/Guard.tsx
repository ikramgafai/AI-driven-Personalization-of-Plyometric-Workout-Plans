import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

interface RequireAthleteProps {
  children: React.ReactNode;
}

export function RequireAthlete({ children }: RequireAthleteProps) {
  const { user } = useAuth();
  const { toast } = useToast();

  if (user?.role !== 'athlete') {
    toast({
      title: 'View only',
      description: 'Coaches cannot log sessions.',
      variant: 'destructive',
    });
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}
