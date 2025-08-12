import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { insertLoadSchema } from "@shared/schema";
import { z } from "zod";

const loadFormSchema = insertLoadSchema.extend({
  loadAmount: z.string().min(1, "Load amount is required"),
  commissionRate: z.string().optional(),
});

type LoadFormData = z.infer<typeof loadFormSchema>;

interface AddLoadModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AddLoadModal({ open, onOpenChange }: AddLoadModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: clients } = useQuery({
    queryKey: ["/api/clients"],
  });

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<LoadFormData>({
    resolver: zodResolver(loadFormSchema),
    defaultValues: {
      clientId: "",
      pickupLocation: "",
      deliveryLocation: "",
      loadAmount: "",
      status: "posted",
      notes: "",
    },
  });

  const createLoadMutation = useMutation({
    mutationFn: async (data: LoadFormData) => {
      const response = await apiRequest("POST", "/api/loads", {
        ...data,
        loadAmount: parseFloat(data.loadAmount),
        pickupDate: data.pickupDate ? new Date(data.pickupDate) : null,
        deliveryDate: data.deliveryDate ? new Date(data.deliveryDate) : null,
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/loads"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      toast({
        title: "Success",
        description: "Load added successfully",
      });
      reset();
      onOpenChange(false);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to add load",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: LoadFormData) => {
    createLoadMutation.mutate(data);
  };

  const selectedClient = clients?.find((client: any) => client.id === watch("clientId"));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Post New Load</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <Label htmlFor="clientId">Client *</Label>
            <Select
              value={watch("clientId")}
              onValueChange={(value) => setValue("clientId", value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select client" />
              </SelectTrigger>
              <SelectContent>
                {clients?.map((client: any) => (
                  <SelectItem key={client.id} value={client.id}>
                    {client.companyName} (DOT: {client.dotNumber})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.clientId && (
              <p className="text-sm text-destructive mt-1">{errors.clientId.message}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="pickupLocation">Pickup Location *</Label>
              <Input
                id="pickupLocation"
                {...register("pickupLocation")}
                placeholder="Atlanta, GA"
              />
              {errors.pickupLocation && (
                <p className="text-sm text-destructive mt-1">{errors.pickupLocation.message}</p>
              )}
            </div>
            <div>
              <Label htmlFor="deliveryLocation">Delivery Location *</Label>
              <Input
                id="deliveryLocation"
                {...register("deliveryLocation")}
                placeholder="Dallas, TX"
              />
              {errors.deliveryLocation && (
                <p className="text-sm text-destructive mt-1">{errors.deliveryLocation.message}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="pickupDate">Pickup Date</Label>
              <Input
                id="pickupDate"
                type="datetime-local"
                {...register("pickupDate")}
              />
            </div>
            <div>
              <Label htmlFor="deliveryDate">Delivery Date</Label>
              <Input
                id="deliveryDate"
                type="datetime-local"
                {...register("deliveryDate")}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="loadAmount">Load Amount ($) *</Label>
              <Input
                id="loadAmount"
                type="number"
                step="0.01"
                min="0"
                {...register("loadAmount")}
                placeholder="3500.00"
              />
              {errors.loadAmount && (
                <p className="text-sm text-destructive mt-1">{errors.loadAmount.message}</p>
              )}
            </div>
            <div>
              <Label htmlFor="status">Status</Label>
              <Select
                value={watch("status")}
                onValueChange={(value) => setValue("status", value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="posted">Posted</SelectItem>
                  <SelectItem value="assigned">Assigned</SelectItem>
                  <SelectItem value="in_transit">In Transit</SelectItem>
                  <SelectItem value="delivered">Delivered</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {selectedClient && (
            <div className="p-3 bg-muted rounded-lg">
              <p className="text-sm text-muted-foreground">
                Commission Rate: {selectedClient.commissionRate}% 
                {watch("loadAmount") && (
                  <span className="ml-2 font-semibold">
                    (${((parseFloat(watch("loadAmount")) * parseFloat(selectedClient.commissionRate)) / 100).toFixed(2)})
                  </span>
                )}
              </p>
            </div>
          )}

          <div>
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              {...register("notes")}
              placeholder="Additional notes about the load..."
              rows={3}
            />
          </div>

          <div className="flex justify-end space-x-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={createLoadMutation.isPending}
            >
              {createLoadMutation.isPending ? "Posting..." : "Post Load"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
