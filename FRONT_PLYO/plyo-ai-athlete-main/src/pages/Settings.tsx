import React, { useState, useRef } from "react";
import { User, Bell, Shield, Trash2, Save, Camera, Upload } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { toast } from "@/hooks/use-toast";
import { useUser } from "@/contexts/UserContext";
import { useAuth } from "@/contexts/AuthContext";
import { API_ENDPOINTS } from "@/lib/api";

export default function Settings() {
  const { profile, updateProfile, refreshProfile, loading, error } = useUser();
  const { user, token, login } = useAuth();
  const [localProfile, setLocalProfile] = useState({
    full_name: user?.full_name || '',
    email: user?.email || '',
    phone: user?.phone_full || '',
    photo_url: user?.photo_url || null,
  });
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Load user profile on mount
  React.useEffect(() => {
    const loadProfile = async () => {
      if (!token) {
        setIsLoading(false);
        return;
      }

      try {
        const response = await fetch(API_ENDPOINTS.USER.ME, {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });

        if (response.ok) {
          const userData = await response.json();
          setLocalProfile({
            full_name: userData.full_name || '',
            email: userData.email || '',
            phone: userData.phone_full || '',
            photo_url: userData.photo_url || null,
          });
        }
      } catch (error) {
        console.error('Error loading profile:', error);
        toast({
          title: "Error",
          description: "Failed to load profile data.",
          variant: "destructive",
        });
      } finally {
        setIsLoading(false);
      }
    };

    loadProfile();
  }, [token]);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [notifications, setNotifications] = useState({
    dailyReminder: true,
    fatigueAlerts: true,
    achievementBadges: true,
    weeklyReports: false,
    marketingEmails: false,
  });

  const [passwords, setPasswords] = useState({
    current: "",
    new: "",
    confirm: "",
  });

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast({
        title: "Invalid File Type",
        description: "Please select an image file (JPEG, PNG, etc.).",
        variant: "destructive",
      });
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "File Too Large",
        description: "Please select an image smaller than 5MB.",
        variant: "destructive",
      });
      return;
    }

    // Convert to base64 for storage
    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      setLocalProfile(prev => ({
        ...prev,
        photo_url: result,
      }));
      toast({
        title: "Image Uploaded",
        description: "Profile picture updated successfully.",
      });
    };
    reader.readAsDataURL(file);
  };

  const handleProfileSave = async () => {
    if (!token) return;

    try {
      setIsSaving(true);

      const response = await fetch(API_ENDPOINTS.USER.ME, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          full_name: localProfile.full_name,
          email: localProfile.email,
          phone_full: localProfile.phone,
          photo_url: localProfile.photo_url,
        }),
      });

      if (response.ok) {
        const updatedUser = await response.json();
        
        // Update AuthContext with new user data
        // This will refresh the greeting and profile menu everywhere
        login(token!, {
          id: updatedUser.id,
          full_name: updatedUser.full_name,
          email: updatedUser.email,
          role: updatedUser.role,
          phone_full: updatedUser.phone_full,
          photo_url: updatedUser.photo_url,
        });
        
        toast({
          title: "Profile Updated",
          description: "Your profile has been updated successfully.",
        });
      } else {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Update failed');
      }
    } catch (error) {
      console.error('Error saving profile:', error);
      toast({
        title: "Error",
        description: "Failed to update profile. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handlePasswordChange = () => {
    if (passwords.new !== passwords.confirm) {
      toast({
        title: "Password Mismatch",
        description: "New password and confirmation don't match.",
        variant: "destructive",
      });
      return;
    }
    
    toast({
      title: "Password Changed",
      description: "Your password has been updated successfully.",
    });
    setPasswords({ current: "", new: "", confirm: "" });
  };

  const handleDeleteAccount = () => {
    toast({
      title: "Account Deletion Requested",
      description: "We'll process your request within 24 hours.",
      variant: "destructive",
    });
  };

  return (
    <div className="p-6 space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold bg-gradient-primary bg-clip-text text-transparent">
          Settings
        </h1>
        <p className="text-muted-foreground">
          Manage your account preferences and application settings
        </p>
      </div>

      {/* Profile Information */}
      <Card className="transition-athletic hover:shadow-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="h-6 w-6 text-primary" />
            Profile Information
            {isLoading && <span className="text-sm text-muted-foreground">(Loading...)</span>}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Avatar Section */}
          <div className="flex items-center gap-6">
            <Avatar className="h-20 w-20">
              {localProfile.photo_url ? (
                <img 
                  src={localProfile.photo_url}
                  alt="Profile" 
                  className="h-full w-full object-cover rounded-full"
                />
              ) : (
                <AvatarFallback className="bg-gradient-primary text-primary-foreground text-xl">
                  {(user?.full_name || 'A U')
                    .split(' ')
                    .map(s => s[0])
                    .slice(0,2)
                    .join('')
                    .toUpperCase()}
                </AvatarFallback>
              )}
            </Avatar>
            <div className="space-y-2">
              <h3 className="font-semibold">Profile Picture</h3>
              <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="gap-2"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="h-4 w-4" />
                  Upload Photo
                </Button>
                {localProfile.photo_url && (
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="gap-2"
                    onClick={() => setLocalProfile(prev => ({ ...prev, photo_url: null }))}
                  >
                    <Trash2 className="h-4 w-4" />
                    Remove
                  </Button>
                )}
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
              <p className="text-xs text-muted-foreground">
                Supported formats: JPEG, PNG, GIF. Max size: 5MB
              </p>
            </div>
          </div>

          <Separator />

          {/* Profile Form */}
          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="name">Full Name</Label>
              <Input
                id="name"
                value={isLoading ? "Loading..." : localProfile.full_name}
                onChange={(e) => setLocalProfile({ ...localProfile, full_name: e.target.value })}
                disabled={isLoading}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email Address</Label>
              <Input
                id="email"
                type="email"
                value={isLoading ? "Loading..." : localProfile.email}
                onChange={(e) => setLocalProfile({ ...localProfile, email: e.target.value })}
                disabled={isLoading}
              />
            </div>
            <div className="space-y-2 md:col-span-1">
              <Label htmlFor="phone">Phone Number</Label>
              <Input
                id="phone"
                value={isLoading ? "Loading..." : localProfile.phone}
                onChange={(e) => setLocalProfile({ ...localProfile, phone: e.target.value })}
                disabled={isLoading}
              />
            </div>
          </div>

          <Button 
            onClick={handleProfileSave} 
            disabled={isSaving || isLoading}
            className="bg-gradient-primary hover:bg-gradient-primary/90 gap-2"
          >
            <Save className="h-4 w-4" />
            {isSaving ? "Saving..." : "Save Changes"}
          </Button>
          
        
        </CardContent>
      </Card>

      {/* Change Password */}
      <Card className="transition-athletic hover:shadow-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-6 w-6 text-primary" />
            Change Password
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid md:grid-cols-1 gap-4 max-w-md">
            <div className="space-y-2">
              <Label htmlFor="current-password">Current Password</Label>
              <Input
                id="current-password"
                type="password"
                value={passwords.current}
                onChange={(e) => setPasswords({ ...passwords, current: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="new-password">New Password</Label>
              <Input
                id="new-password"
                type="password"
                value={passwords.new}
                onChange={(e) => setPasswords({ ...passwords, new: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm-password">Confirm New Password</Label>
              <Input
                id="confirm-password"
                type="password"
                value={passwords.confirm}
                onChange={(e) => setPasswords({ ...passwords, confirm: e.target.value })}
              />
            </div>
          </div>
          <Button onClick={handlePasswordChange} variant="outline">
            Update Password
          </Button>
        </CardContent>
      </Card>

      {/* Notification Preferences */}
      <Card className="transition-athletic hover:shadow-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="h-6 w-6 text-primary" />
            Notification Preferences
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <label className="text-sm font-medium">Daily Training Reminders</label>
                <p className="text-xs text-muted-foreground">
                  Get notified about your daily workout plans
                </p>
              </div>
              <Switch
                checked={notifications.dailyReminder}
                onCheckedChange={(checked) =>
                  setNotifications({ ...notifications, dailyReminder: checked })
                }
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <label className="text-sm font-medium">Fatigue Level Alerts</label>
                <p className="text-xs text-muted-foreground">
                  Warnings when fatigue levels are concerning
                </p>
              </div>
              <Switch
                checked={notifications.fatigueAlerts}
                onCheckedChange={(checked) =>
                  setNotifications({ ...notifications, fatigueAlerts: checked })
                }
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <label className="text-sm font-medium">Achievement Badges</label>
                <p className="text-xs text-muted-foreground">
                  Celebrate your progress milestones
                </p>
              </div>
              <Switch
                checked={notifications.achievementBadges}
                onCheckedChange={(checked) =>
                  setNotifications({ ...notifications, achievementBadges: checked })
                }
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <label className="text-sm font-medium">Weekly Progress Reports</label>
                <p className="text-xs text-muted-foreground">
                  Summary of your weekly performance
                </p>
              </div>
              <Switch
                checked={notifications.weeklyReports}
                onCheckedChange={(checked) =>
                  setNotifications({ ...notifications, weeklyReports: checked })
                }
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <label className="text-sm font-medium">Marketing Emails</label>
                <p className="text-xs text-muted-foreground">
                  Tips, news, and product updates
                </p>
              </div>
              <Switch
                checked={notifications.marketingEmails}
                onCheckedChange={(checked) =>
                  setNotifications({ ...notifications, marketingEmails: checked })
                }
              />
            </div>
          </div>
        </CardContent>
      </Card>

     
    </div>
  );
}