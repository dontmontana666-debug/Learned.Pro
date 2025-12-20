import { useState, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { 
  Users, Lock, DollarSign, Mail, Check, Crown,
  Calendar, Sparkles
} from "lucide-react";
import type { Community } from "@shared/schema";

interface JoinCommunityModalProps {
  community: Community;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onSuccess?: () => void;
  children?: React.ReactNode;
}

type PlanType = "free" | "monthly" | "yearly";

export function JoinCommunityModal({ 
  community, 
  open: controlledOpen, 
  onOpenChange: controlledOnOpenChange,
  onSuccess,
  children
}: JoinCommunityModalProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  
  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;
  const onOpenChange = isControlled ? controlledOnOpenChange! : setInternalOpen;
  const { toast } = useToast();
  const [selectedPlan, setSelectedPlan] = useState<PlanType>("monthly");

  useEffect(() => {
    if (open) {
      setSelectedPlan(community.accessType === "paid" ? "monthly" : "free");
    }
  }, [open, community.accessType]);

  const joinMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", "/api/memberships", {
        userId: "user-1",
        communityId: community.id,
        role: "member",
        joinedAt: new Date().toISOString(),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/memberships"] });
      queryClient.invalidateQueries({ queryKey: ["/api/communities"] });
      toast({
        title: "Welcome to the community!",
        description: `You've successfully joined ${community.name}.`,
      });
      onOpenChange(false);
      onSuccess?.();
    },
    onError: () => {
      toast({
        title: "Failed to join",
        description: "Something went wrong. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleJoin = () => {
    if (community.accessType === "invite_only") {
      toast({
        title: "Request sent!",
        description: "The community admins will review your request.",
      });
      onOpenChange(false);
    } else if (community.accessType === "paid") {
      toast({
        title: "Payment Required",
        description: `Proceeding with ${selectedPlan} subscription for ${community.name}. (Demo mode: joining for free)`,
      });
      joinMutation.mutate();
    } else {
      joinMutation.mutate();
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-LK', {
      style: 'currency',
      currency: 'LKR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(price);
  };

  const yearlyDiscount = community.monthlyPrice && community.yearlyPrice
    ? Math.round((1 - (community.yearlyPrice / (community.monthlyPrice * 12))) * 100)
    : 0;

  const isPending = joinMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {children && (
        <DialogTrigger asChild>
          {children}
        </DialogTrigger>
      )}
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="text-left">
          <div className="flex items-center gap-4 mb-2">
            <Avatar className="h-14 w-14">
              <AvatarImage src={community.icon || undefined} />
              <AvatarFallback className="bg-primary/10 text-primary text-xl font-semibold">
                {community.name.charAt(0)}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <DialogTitle className="text-lg">{community.name}</DialogTitle>
              <DialogDescription asChild>
                <div className="flex items-center gap-2 text-sm">
                  <span>{community.category}</span>
                  {community.accessType === "invite_only" && (
                    <Badge variant="secondary">
                      <Lock className="h-3 w-3 mr-1" />
                      Invite Only
                    </Badge>
                  )}
                </div>
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex items-center justify-around text-center py-3 bg-muted/50 rounded-lg">
            <div>
              <p className="text-2xl font-bold">{community.memberCount?.toLocaleString()}</p>
              <p className="text-xs text-muted-foreground">Members</p>
            </div>
            <Separator orientation="vertical" className="h-10" />
            <div>
              <p className="text-2xl font-bold">{community.adminCount}</p>
              <p className="text-xs text-muted-foreground">Admins</p>
            </div>
            <Separator orientation="vertical" className="h-10" />
            <div>
              <p className="text-2xl font-bold">{community.onlineCount}</p>
              <p className="text-xs text-muted-foreground">Online</p>
            </div>
          </div>

          <p className="text-sm text-muted-foreground">{community.description}</p>

          {community.accessType === "free" && (
            <Card className="border-primary">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <Sparkles className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold">Free Community</p>
                    <p className="text-sm text-muted-foreground">Join for free, no payment required</p>
                  </div>
                  <Check className="h-5 w-5 text-primary" />
                </div>
              </CardContent>
            </Card>
          )}

          {community.accessType === "paid" && (
            <div className="space-y-3">
              <p className="text-sm font-medium">Choose a plan:</p>
              
              <Card 
                className={`cursor-pointer transition-colors ${
                  selectedPlan === "monthly" ? "border-primary ring-1 ring-primary" : ""
                }`}
                onClick={() => setSelectedPlan("monthly")}
                data-testid="plan-monthly"
              >
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center">
                      <Calendar className="h-5 w-5" />
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold">Monthly</p>
                      <p className="text-sm text-muted-foreground">Billed monthly</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-lg">{formatPrice(community.monthlyPrice || 0)}</p>
                      <p className="text-xs text-muted-foreground">/month</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {community.yearlyPrice && (
                <Card 
                  className={`cursor-pointer transition-colors ${
                    selectedPlan === "yearly" ? "border-primary ring-1 ring-primary" : ""
                  }`}
                  onClick={() => setSelectedPlan("yearly")}
                  data-testid="plan-yearly"
                >
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                        <Crown className="h-5 w-5 text-primary" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <p className="font-semibold">Yearly</p>
                          {yearlyDiscount > 0 && (
                            <Badge variant="secondary" className="text-xs">
                              Save {yearlyDiscount}%
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground">Billed annually</p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-lg">{formatPrice(community.yearlyPrice)}</p>
                        <p className="text-xs text-muted-foreground">/year</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          {community.accessType === "invite_only" && (
            <Card className="border-amber-500/50 bg-amber-50/50 dark:bg-amber-950/20">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-amber-100 dark:bg-amber-900/50 flex items-center justify-center">
                    <Lock className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold">Invite Only</p>
                    <p className="text-sm text-muted-foreground">
                      Request to join and wait for admin approval
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          <Button 
            className="w-full" 
            size="lg"
            onClick={handleJoin}
            disabled={isPending}
            data-testid="button-confirm-join"
          >
            {isPending ? (
              "Processing..."
            ) : community.accessType === "invite_only" ? (
              <>
                <Mail className="h-4 w-4 mr-2" />
                Request to Join
              </>
            ) : community.accessType === "paid" ? (
              <>
                <DollarSign className="h-4 w-4 mr-2" />
                Subscribe & Join
              </>
            ) : (
              <>
                <Users className="h-4 w-4 mr-2" />
                Join Community
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
