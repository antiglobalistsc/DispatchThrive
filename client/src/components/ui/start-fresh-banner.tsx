import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Sparkles, ArrowRight } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";

interface StartFreshBannerProps {
  section: string;
  description: string;
}

export function StartFreshBanner({ section, description }: StartFreshBannerProps) {
  const [isStartingFresh, setIsStartingFresh] = useState(false);
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const startFreshMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/trial/start-fresh");
    },
    onSuccess: () => {
      // Clear all cached data to show fresh state
      queryClient.clear();
      setIsStartingFresh(true);
      
      toast({
        title: "Started Fresh!",
        description: `Your ${section} section is now clear and ready for your data.`,
      });

      // Reset the banner state after showing success
      setTimeout(() => {
        setIsStartingFresh(false);
      }, 2000);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: "Failed to start fresh. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Only show for trial mode users (non-admin)
  if (user?.role === 'admin') {
    return null;
  }

  if (isStartingFresh) {
    return (
      <Card className="bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800 mb-6">
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-green-100 dark:bg-green-800 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <h3 className="font-semibold text-green-800 dark:text-green-200">
                All Set! 🎉
              </h3>
              <p className="text-sm text-green-700 dark:text-green-300">
                Your {section} section is now clear and ready for your own data.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800 mb-6">
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-800 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <h3 className="font-semibold text-blue-800 dark:text-blue-200">
                Try DispatchThrive with Sample Data
              </h3>
              <p className="text-sm text-blue-700 dark:text-blue-300">
                {description} Ready to use your own data?
              </p>
            </div>
          </div>
          <Button
            onClick={() => startFreshMutation.mutate()}
            disabled={startFreshMutation.isPending}
            className="bg-blue-600 hover:bg-blue-700 text-white"
            size="sm"
          >
            {startFreshMutation.isPending ? (
              "Starting Fresh..."
            ) : (
              <>
                Start Fresh
                <ArrowRight className="w-3 h-3 ml-1" />
              </>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}