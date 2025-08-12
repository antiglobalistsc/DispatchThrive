import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { UserPlus, PlusCircle, FileUp } from "lucide-react";
import { useState } from "react";
import { AddClientModal } from "@/components/modals/add-client-modal";
import { AddLoadModal } from "@/components/modals/add-load-modal";
import { DocumentUploadModal } from "@/components/modals/document-upload-modal";

export function QuickActions() {
  const [showAddClient, setShowAddClient] = useState(false);
  const [showAddLoad, setShowAddLoad] = useState(false);
  const [showDocumentUpload, setShowDocumentUpload] = useState(false);

  return (
    <>
      <Card className="bg-white dark:bg-gray-800 shadow-sm border border-gray-200 dark:border-gray-700">
        <CardContent className="p-6">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-6">Quick Actions</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Button
              variant="outline"
              className="flex flex-col items-center justify-center p-6 h-auto border-2 border-dashed border-primary hover:bg-primary/5 transition-colors group"
              onClick={() => setShowAddClient(true)}
            >
              <UserPlus className="text-primary text-2xl mb-2 group-hover:scale-110 transition-transform h-8 w-8" />
              <p className="text-primary font-medium">Add New Client</p>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">Onboard owner-operator</p>
            </Button>

            <Button
              variant="outline"
              className="flex flex-col items-center justify-center p-6 h-auto border-2 border-dashed border-accent hover:bg-accent/5 transition-colors group"
              onClick={() => setShowAddLoad(true)}
            >
              <PlusCircle className="text-accent text-2xl mb-2 group-hover:scale-110 transition-transform h-8 w-8" />
              <p className="text-accent font-medium">Post New Load</p>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">Find loads for clients</p>
            </Button>

            <Button
              variant="outline"
              className="flex flex-col items-center justify-center p-6 h-auto border-2 border-dashed border-success hover:bg-success/5 transition-colors group"
              onClick={() => setShowDocumentUpload(true)}
            >
              <FileUp className="text-success text-2xl mb-2 group-hover:scale-110 transition-transform h-8 w-8" />
              <p className="text-success font-medium">Upload Documents</p>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">BOLs, permits, insurance</p>
            </Button>
          </div>
        </CardContent>
      </Card>

      <AddClientModal open={showAddClient} onOpenChange={setShowAddClient} />
      <AddLoadModal open={showAddLoad} onOpenChange={setShowAddLoad} />
      <DocumentUploadModal open={showDocumentUpload} onOpenChange={setShowDocumentUpload} />
    </>
  );
}
