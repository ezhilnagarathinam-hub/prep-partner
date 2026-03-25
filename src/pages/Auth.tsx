import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { GraduationCap, Loader2, Shield } from 'lucide-react';
import { z } from 'zod';

const emailSchema = z.string().email('Please enter a valid email address');
const passwordSchema = z.string().min(6, 'Password must be at least 6 characters');

type PortalType = 'ppm' | 'admin';

export default function Auth() {
  const { user, loading, signIn, signUp } = useAuth();
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [portalType, setPortalType] = useState<PortalType>('ppm');
  
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupConfirmPassword, setSignupConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');

  useEffect(() => {
    if (user && !loading) {
      redirectByRole();
    }
  }, [user, loading]);

  const redirectByRole = async () => {
    if (!user) return;
    const { data } = await supabase.rpc('has_role', { _user_id: user.id, _role: 'admin' as const });
    if (data) {
      navigate('/admin');
    } else {
      navigate('/');
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      emailSchema.parse(loginEmail);
      passwordSchema.parse(loginPassword);
    } catch (err) {
      if (err instanceof z.ZodError) {
        toast.error(err.errors[0].message);
        setIsSubmitting(false);
        return;
      }
    }

    const { error } = await signIn(loginEmail, loginPassword);
    
    if (error) {
      if (error.message.includes('Invalid login credentials')) {
        toast.error('Invalid email or password');
      } else {
        toast.error(error.message);
      }
      setIsSubmitting(false);
      return;
    }
    
    // Role check happens in useEffect when user state updates
    toast.success('Welcome back!');
    setIsSubmitting(false);
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      emailSchema.parse(signupEmail);
      passwordSchema.parse(signupPassword);
      
      if (!fullName.trim()) {
        toast.error('Please enter your full name');
        setIsSubmitting(false);
        return;
      }
      
      if (signupPassword !== signupConfirmPassword) {
        toast.error('Passwords do not match');
        setIsSubmitting(false);
        return;
      }
    } catch (err) {
      if (err instanceof z.ZodError) {
        toast.error(err.errors[0].message);
        setIsSubmitting(false);
        return;
      }
    }

    const { error } = await signUp(signupEmail, signupPassword, fullName);
    
    if (error) {
      if (error.message.includes('User already registered')) {
        toast.error('An account with this email already exists. Please log in instead.');
      } else {
        toast.error(error.message);
      }
    } else {
      toast.success('Account created! Please check your email to verify.');
    }
    setIsSubmitting(false);
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-background via-background to-primary/5 p-4">
      <Card className="w-full max-w-md border-border/50 bg-card/80 backdrop-blur">
        <CardHeader className="space-y-1 text-center">
          {/* Portal Toggle */}
          <div className="flex justify-center gap-2 mb-4">
            <Button
              variant={portalType === 'ppm' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setPortalType('ppm')}
              className="gap-2"
            >
              <GraduationCap className="h-4 w-4" />
              Prep Manager
            </Button>
            <Button
              variant={portalType === 'admin' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setPortalType('admin')}
              className="gap-2"
            >
              <Shield className="h-4 w-4" />
              Admin
            </Button>
          </div>

          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl" 
            style={{ backgroundColor: portalType === 'admin' ? 'hsl(var(--destructive) / 0.1)' : 'hsl(var(--primary) / 0.1)' }}>
            {portalType === 'admin' 
              ? <Shield className="h-8 w-8 text-destructive" />
              : <GraduationCap className="h-8 w-8 text-primary" />
            }
          </div>
          <CardTitle className="font-display text-2xl">
            {portalType === 'admin' ? 'Admin Portal' : 'Prep Manager'}
          </CardTitle>
          <CardDescription>
            {portalType === 'admin' 
              ? 'System administration & oversight' 
              : "Manage your students' preparation journey"
            }
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="login" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="login">Login</TabsTrigger>
              {portalType === 'ppm' && <TabsTrigger value="signup">Sign Up</TabsTrigger>}
            </TabsList>
            
            <TabsContent value="login" className="space-y-4 mt-4">
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="login-email">Email</Label>
                  <Input
                    id="login-email"
                    type="email"
                    placeholder="you@example.com"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    className="bg-muted/50"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="login-password">Password</Label>
                  <Input
                    id="login-password"
                    type="password"
                    placeholder="••••••••"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="bg-muted/50"
                    required
                  />
                </div>
                <Button type="submit" className="w-full" disabled={isSubmitting}>
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Logging in...
                    </>
                  ) : (
                    `Login as ${portalType === 'admin' ? 'Admin' : 'Prep Manager'}`
                  )}
                </Button>
              </form>

              {/* Demo buttons */}
              <div className="mt-4 pt-4 border-t border-border">
                {portalType === 'admin' ? (
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full gap-2"
                    disabled={isSubmitting}
                    onClick={async () => {
                      setIsSubmitting(true);
                      setLoginEmail('admin@prepmanager.com');
                      setLoginPassword('admin123456');
                      const { error } = await signIn('admin@prepmanager.com', 'admin123456');
                      if (error) toast.error('Demo admin login failed: ' + error.message);
                      else toast.success('Welcome, Demo Admin!');
                      setIsSubmitting(false);
                    }}
                  >
                    <Shield className="h-4 w-4" />
                    Try Demo Admin
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full gap-2"
                    disabled={isSubmitting}
                    onClick={async () => {
                      setIsSubmitting(true);
                      setLoginEmail('demo@prepmanager.com');
                      setLoginPassword('demo123456');
                      const { error } = await signIn('demo@prepmanager.com', 'demo123456');
                      if (error) toast.error('Demo PM login failed: ' + error.message);
                      else toast.success('Welcome, Demo Prep Manager!');
                      setIsSubmitting(false);
                    }}
                  >
                    <GraduationCap className="h-4 w-4" />
                    Try Demo Prep Manager
                  </Button>
                )}
              </div>
            </TabsContent>
            
            {portalType === 'ppm' && (
              <TabsContent value="signup" className="space-y-4 mt-4">
                <form onSubmit={handleSignup} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="signup-name">Full Name</Label>
                    <Input
                      id="signup-name"
                      type="text"
                      placeholder="John Doe"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="bg-muted/50"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signup-email">Email</Label>
                    <Input
                      id="signup-email"
                      type="email"
                      placeholder="you@example.com"
                      value={signupEmail}
                      onChange={(e) => setSignupEmail(e.target.value)}
                      className="bg-muted/50"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signup-password">Password</Label>
                    <Input
                      id="signup-password"
                      type="password"
                      placeholder="••••••••"
                      value={signupPassword}
                      onChange={(e) => setSignupPassword(e.target.value)}
                      className="bg-muted/50"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signup-confirm">Confirm Password</Label>
                    <Input
                      id="signup-confirm"
                      type="password"
                      placeholder="••••••••"
                      value={signupConfirmPassword}
                      onChange={(e) => setSignupConfirmPassword(e.target.value)}
                      className="bg-muted/50"
                      required
                    />
                  </div>
                  <Button type="submit" className="w-full" disabled={isSubmitting}>
                    {isSubmitting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Creating account...
                      </>
                    ) : (
                      'Create Prep Manager Account'
                    )}
                  </Button>
                </form>
              </TabsContent>
            )}
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
