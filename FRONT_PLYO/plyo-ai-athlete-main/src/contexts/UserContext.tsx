import { createContext, useContext, useState, ReactNode, useEffect } from 'react';

interface UserProfile {
  id?: string;
  name: string;
  email: string;
  phone: string;
  initials: string;
  image?: string | null;
  phone_local?: string;
  phone_full?: string;
  country_code?: string;
  dial_code?: string;
}

interface UserContextType {
  profile: UserProfile;
  updateProfile: (updates: Partial<UserProfile>) => void;
  refreshProfile: () => Promise<void>;
  loading: boolean;
  error: string | null;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

export const useUser = () => {
  const context = useContext(UserContext);
  if (!context) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return context;
};

interface UserProviderProps {
  children: ReactNode;
}

export const UserProvider = ({ children }: UserProviderProps) => {
  const [profile, setProfile] = useState<UserProfile>({
    name: 'Ikram',
    email: 'ikram@example.com',
    phone: '+1 (555) 123-4567',
    initials: 'IK',
    image: null,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Function to fetch profile from backend
  const fetchProfile = async () => {
    try {
      setLoading(true);
      const response = await fetch('http://localhost:8000/user/profile');
      if (!response.ok) {
        throw new Error('Failed to fetch profile');
      }
      const userData = await response.json();
      
      // Transform backend data to frontend format
      const transformedProfile: UserProfile = {
        id: userData.id,
        name: userData.full_name,
        email: userData.email,
        phone: userData.phone_full || userData.phone_local || '',
        initials: userData.initials,
        image: userData.photo_url || null,
        phone_local: userData.phone_local,
        phone_full: userData.phone_full,
        country_code: userData.country_code,
        dial_code: userData.dial_code,
      };
      
      setProfile(transformedProfile);
      setError(null);
    } catch (err) {
      console.error('Error fetching profile:', err);
      setError(err instanceof Error ? err.message : 'Failed to load profile');
      // Fallback to localStorage if backend fails
      const savedProfile = localStorage.getItem('userProfile');
      if (savedProfile) {
        setProfile(JSON.parse(savedProfile));
      }
    } finally {
      setLoading(false);
    }
  };

  // Load profile from backend on mount
  useEffect(() => {
    fetchProfile();
  }, []);

  // Refresh profile function
  const refreshProfile = async () => {
    await fetchProfile();
  };

  const updateProfile = async (updates: Partial<UserProfile>) => {
    try {
      setLoading(true);
      
      // Transform frontend data to backend format
      const backendUpdates: any = {};
      if (updates.name) backendUpdates.full_name = updates.name;
      if (updates.email) backendUpdates.email = updates.email;
      if (updates.phone_local) backendUpdates.phone_local = updates.phone_local;
      if (updates.phone) backendUpdates.phone_local = updates.phone.replace(/[^\d]/g, '');
      if (updates.image) backendUpdates.photo_url = updates.image;
      if (updates.country_code) backendUpdates.country_code = updates.country_code;
      if (updates.dial_code) backendUpdates.dial_code = updates.dial_code;

      console.log('Sending to backend:', backendUpdates);
      
      const response = await fetch('http://localhost:8000/user/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(backendUpdates),
      });

      if (!response.ok) {
        throw new Error('Failed to update profile');
      }

      const updatedUserData = await response.json();
      console.log('Received from backend:', updatedUserData);
      
      // Transform the backend response back to frontend format
      const updatedProfile: UserProfile = {
        id: updatedUserData.id,
        name: updatedUserData.full_name,
        email: updatedUserData.email,
        phone: updatedUserData.phone_full || updatedUserData.phone_local || '',
        initials: updatedUserData.initials,
        image: updatedUserData.photo_url || null,
        phone_local: updatedUserData.phone_local,
        phone_full: updatedUserData.phone_full,
        country_code: updatedUserData.country_code,
        dial_code: updatedUserData.dial_code,
      };
      
      setProfile(updatedProfile);
      
      // Also save to localStorage as backup
      localStorage.setItem('userProfile', JSON.stringify(updatedProfile));
      
      setError(null);
    } catch (err) {
      console.error('Error updating profile:', err);
      setError(err instanceof Error ? err.message : 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <UserContext.Provider value={{ profile, updateProfile, refreshProfile, loading, error }}>
      {children}
    </UserContext.Provider>
  );
};