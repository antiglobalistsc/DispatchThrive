import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { MessageSquare, Plus, Calendar, Trash2, Phone, Mail, Users, FileText } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertProspectNoteSchema } from "@shared/schema";
import { z } from "zod";

type NoteFormData = z.infer<typeof insertProspectNoteSchema>;

interface ProspectNotesModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  prospect: any;
}

export function ProspectNotesModal({ open, onOpenChange, prospect }: ProspectNotesModalProps) {
  const [showAddNote, setShowAddNote] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: notes, isLoading } = useQuery({
    queryKey: ["/api/crm/prospects", prospect?.id, "notes"],
    enabled: !!prospect?.id && open,
  });

  const form = useForm<Omit<NoteFormData, "prospectId" | "userId">>({
    resolver: zodResolver(insertProspectNoteSchema.omit({ prospectId: true, userId: true })),
    defaultValues: {
      title: "",
      content: "",
      noteType: "general",
      nextFollowUp: undefined,
    },
  });

  const createNoteMutation = useMutation({
    mutationFn: async (data: Omit<NoteFormData, "prospectId" | "userId">) => {
      await apiRequest(`/api/crm/prospects/${prospect.id}/notes`, "POST", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/crm/prospects", prospect?.id, "notes"] });
      setShowAddNote(false);
      form.reset();
      toast({
        title: "Success",
        description: "Note added successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to add note",
        variant: "destructive",
      });
    },
  });

  const deleteNoteMutation = useMutation({
    mutationFn: async (noteId: string) => {
      await apiRequest(`/api/crm/prospect-notes/${noteId}`, "DELETE");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/crm/prospects", prospect?.id, "notes"] });
      toast({
        title: "Success",
        description: "Note deleted successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to delete note",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: Omit<NoteFormData, "prospectId" | "userId">) => {
    createNoteMutation.mutate(data);
  };

  const getNoteTypeIcon = (type: string) => {
    switch (type) {
      case "call":
        return Phone;
      case "email":
        return Mail;
      case "meeting":
        return Users;
      case "follow_up":
        return Calendar;
      default:
        return FileText;
    }
  };

  const getNoteTypeColor = (type: string) => {
    switch (type) {
      case "call":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300";
      case "email":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300";
      case "meeting":
        return "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300";
      case "follow_up":
        return "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300";
      default:
        return "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400";
    }
  };

  if (!prospect) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[700px] max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center">
            <MessageSquare className="h-5 w-5 mr-2" />
            Notes for {prospect.companyName}
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto">
          {/* Prospect Info */}
          <div className="bg-muted p-4 rounded-lg mb-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold">{prospect.companyName}</h3>
                <p className="text-sm text-gray-500">
                  {prospect.contactName} • {prospect.email} • {prospect.phone}
                </p>
              </div>
              <Badge className="capitalize">
                {prospect.status}
              </Badge>
            </div>
          </div>

          {/* Add Note Button */}
          <div className="flex justify-between items-center mb-4">
            <h4 className="font-medium">Conversation History</h4>
            <Button 
              size="sm" 
              onClick={() => setShowAddNote(!showAddNote)}
              className="flex items-center"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Note
            </Button>
          </div>

          {/* Add Note Form */}
          {showAddNote && (
            <div className="bg-muted p-4 rounded-lg mb-4">
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="title">Title</Label>
                    <Input
                      id="title"
                      {...form.register("title")}
                      placeholder="Enter note title"
                    />
                  </div>
                  <div>
                    <Label htmlFor="noteType">Type</Label>
                    <Select value={form.watch("noteType")} onValueChange={(value) => form.setValue("noteType", value)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="general">General</SelectItem>
                        <SelectItem value="call">Phone Call</SelectItem>
                        <SelectItem value="email">Email</SelectItem>
                        <SelectItem value="meeting">Meeting</SelectItem>
                        <SelectItem value="follow_up">Follow Up</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div>
                  <Label htmlFor="content">Note Content *</Label>
                  <Textarea
                    id="content"
                    {...form.register("content")}
                    placeholder="Enter your notes about this interaction..."
                    rows={3}
                  />
                  {form.formState.errors.content && (
                    <p className="text-sm text-destructive mt-1">{form.formState.errors.content.message}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="nextFollowUp">Next Follow Up (Optional)</Label>
                  <Input
                    id="nextFollowUp"
                    type="datetime-local"
                    {...form.register("nextFollowUp")}
                  />
                </div>

                <div className="flex justify-end space-x-2">
                  <Button type="button" variant="outline" onClick={() => setShowAddNote(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={createNoteMutation.isPending}>
                    {createNoteMutation.isPending ? "Adding..." : "Add Note"}
                  </Button>
                </div>
              </form>
            </div>
          )}

          {/* Notes List */}
          <div className="space-y-4">
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <div className="text-gray-500">Loading notes...</div>
              </div>
            ) : notes?.length === 0 ? (
              <div className="text-center py-8">
                <MessageSquare className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500 dark:text-gray-400">No notes found</p>
                <p className="text-sm text-gray-400">Add your first note to track conversations</p>
              </div>
            ) : (
              notes?.map((note: any) => {
                const NoteIcon = getNoteTypeIcon(note.noteType);
                return (
                  <div key={note.id} className="border rounded-lg p-4">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center space-x-2">
                        <div className="bg-primary/10 p-1 rounded">
                          <NoteIcon className="h-4 w-4 text-primary" />
                        </div>
                        <div>
                          <h5 className="font-medium">{note.title || "Note"}</h5>
                          <div className="flex items-center space-x-2 text-sm text-gray-500">
                            <Badge className={getNoteTypeColor(note.noteType)} variant="secondary">
                              {note.noteType.replace('_', ' ')}
                            </Badge>
                            <span>•</span>
                            <span>{new Date(note.createdAt).toLocaleString()}</span>
                          </div>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => deleteNoteMutation.mutate(note.id)}
                        disabled={deleteNoteMutation.isPending}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>

                    <p className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap mb-2">
                      {note.content}
                    </p>

                    {note.nextFollowUp && (
                      <div className="flex items-center text-sm text-orange-600 dark:text-orange-400">
                        <Calendar className="h-3 w-3 mr-1" />
                        Follow up: {new Date(note.nextFollowUp).toLocaleString()}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}