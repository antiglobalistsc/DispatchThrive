import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { FileText, File, Shield, Tag, Handshake, CloudUpload } from "lucide-react";
import { Link } from "wouter";
import { useState } from "react";
import { DocumentUploadModal } from "@/components/modals/document-upload-modal";

interface Document {
  id: string;
  category: string;
  fileName: string;
  createdAt: string;
}

interface DocumentPreviewProps {
  documents?: Document[];
  isLoading?: boolean;
}

export function DocumentPreview({ documents, isLoading }: DocumentPreviewProps) {
  const [showUpload, setShowUpload] = useState(false);

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "bol":
        return File;
      case "insurance":
        return Shield;
      case "permit":
        return Tag;
      case "contract":
        return Handshake;
      default:
        return FileText;
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case "bol":
        return "text-accent";
      case "insurance":
        return "text-success";
      case "permit":
        return "text-warning";
      case "contract":
        return "text-primary";
      default:
        return "text-gray-500";
    }
  };

  const getDocumentCounts = () => {
    if (!documents) return { bol: 0, insurance: 0, permit: 0, contract: 0 };
    
    return documents.reduce(
      (acc, doc) => {
        acc[doc.category as keyof typeof acc] = (acc[doc.category as keyof typeof acc] || 0) + 1;
        return acc;
      },
      { bol: 0, insurance: 0, permit: 0, contract: 0 }
    );
  };

  const counts = getDocumentCounts();

  const categories = [
    { key: "bol", name: "BOLs", icon: File, color: "text-accent", count: counts.bol },
    { key: "insurance", name: "Insurance", icon: Shield, color: "text-success", count: counts.insurance },
    { key: "permit", name: "Permits", icon: Tag, color: "text-warning", count: counts.permit },
    { key: "contract", name: "Contracts", icon: Handshake, color: "text-primary", count: counts.contract },
  ];

  if (isLoading) {
    return (
      <Card className="bg-white dark:bg-gray-800 shadow-sm border border-gray-200 dark:border-gray-700">
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-6">
            <Skeleton className="h-6 w-32" />
            <Skeleton className="h-4 w-20" />
          </div>
          <div className="grid grid-cols-2 gap-4 mb-6">
            {[...Array(4)].map((_, i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
          <Skeleton className="h-24 w-full" />
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card className="bg-white dark:bg-gray-800 shadow-sm border border-gray-200 dark:border-gray-700">
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Document Hub</h2>
            <Link href="/documents">
              <Button variant="ghost" className="text-primary hover:text-primary/80 font-medium">
                Manage All
              </Button>
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-6">
            {categories.map((category) => (
              <div
                key={category.key}
                className="text-center p-4 border border-gray-200 dark:border-gray-600 rounded-lg hover:border-primary transition-colors cursor-pointer"
              >
                <category.icon className={`${category.color} text-2xl mb-2 h-6 w-6 mx-auto`} />
                <p className="text-sm font-medium text-gray-900 dark:text-white">{category.name}</p>
                <p className="text-xs text-gray-600 dark:text-gray-400">
                  {category.count} files
                </p>
              </div>
            ))}
          </div>

          {/* Drag & Drop Upload Area */}
          <div 
            className="p-6 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg text-center hover:border-primary transition-colors cursor-pointer"
            onClick={() => setShowUpload(true)}
          >
            <CloudUpload className="text-gray-400 text-3xl mb-2 h-8 w-8 mx-auto" />
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Drag & drop files or click to upload
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">
              PDF, DOC, DOCX, PNG, JPG supported
            </p>
          </div>
        </CardContent>
      </Card>

      <DocumentUploadModal open={showUpload} onOpenChange={setShowUpload} />
    </>
  );
}
