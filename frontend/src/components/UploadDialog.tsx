"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  uploadExcel,
  uploadAudio,
  getHouseholds,
  HouseholdSummary,
} from "@/lib/server/api";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  FileSpreadsheet,
  Mic,
  Upload,
  X,
  CheckCircle,
  AlertCircle,
  ArrowRight,
  Loader2,
  File,
} from "lucide-react";

interface UploadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultTab?: "excel" | "audio";
  preselectedHouseholdId?: string;
  onUploadComplete?: () => void;
}

export function UploadDialog({
  open,
  onOpenChange,
  defaultTab = "excel",
  preselectedHouseholdId,
  onUploadComplete,
}: UploadDialogProps) {
  const [households, setHouseholds] = useState<HouseholdSummary[]>([]);

  const [excelFile, setExcelFile] = useState<File | null>(null);
  const [excelUploading, setExcelUploading] = useState(false);
  const [excelResult, setExcelResult] = useState<Record<
    string,
    unknown
  > | null>(null);
  const [excelError, setExcelError] = useState<string | null>(null);
  const [excelDragOver, setExcelDragOver] = useState(false);

  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [selectedHousehold, setSelectedHousehold] = useState<string>(
    preselectedHouseholdId || "",
  );
  const [audioUploading, setAudioUploading] = useState(false);
  const [audioResult, setAudioResult] = useState<Record<
    string,
    unknown
  > | null>(null);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [audioDragOver, setAudioDragOver] = useState(false);

  useEffect(() => {
    if (open) {
      loadHouseholds();
      if (preselectedHouseholdId) {
        setSelectedHousehold(preselectedHouseholdId);
      }
    }
  }, [open, preselectedHouseholdId]);

  function resetState() {
    setExcelFile(null);
    setExcelResult(null);
    setExcelError(null);
    setAudioFile(null);
    setAudioResult(null);
    setAudioError(null);
  }

  async function loadHouseholds() {
    try {
      const data = await getHouseholds();
      setHouseholds(data);
    } catch (err) {
      console.error("Failed to load households:", err);
    }
  }

  async function handleExcelUpload() {
    if (!excelFile) return;
    setExcelUploading(true);
    setExcelError(null);
    setExcelResult(null);
    try {
      const result = await uploadExcel(excelFile);
      setExcelResult(result.stats);
      setExcelFile(null);
      loadHouseholds();
      onUploadComplete?.();
    } catch (err: unknown) {
      const error = err as {
        response?: { data?: { detail?: string } };
        message?: string;
      };
      setExcelError(
        error.response?.data?.detail || error.message || "Upload failed",
      );
    } finally {
      setExcelUploading(false);
    }
  }

  async function handleAudioUpload() {
    if (!audioFile || !selectedHousehold) return;
    setAudioUploading(true);
    setAudioError(null);
    setAudioResult(null);
    try {
      const result = await uploadAudio(audioFile, parseInt(selectedHousehold));
      setAudioResult(result.result);
      setAudioFile(null);
      onUploadComplete?.();
    } catch (err: unknown) {
      const error = err as {
        response?: { data?: { detail?: string } };
        message?: string;
      };
      setAudioError(
        error.response?.data?.detail || error.message || "Upload failed",
      );
    } finally {
      setAudioUploading(false);
    }
  }

  const handleExcelDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setExcelDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) {
      const validExcelTypes = [
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "application/vnd.ms-excel",
        "text/csv",
      ];
      const validExcelExts = [".xlsx", ".xls", ".csv"];
      if (
        validExcelTypes.includes(file.type) ||
        validExcelExts.some((ext) => file.name.toLowerCase().endsWith(ext))
      ) {
        setExcelFile(file);
      } else {
        setExcelError(
          "Invalid file type. Please upload a .xlsx, .xls, or .csv file.",
        );
      }
    }
  }, []);

  const handleAudioDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setAudioDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) {
      const validAudioExts = [".mp3", ".wav", ".m4a", ".webm", ".mp4"];
      if (validAudioExts.some((ext) => file.name.toLowerCase().endsWith(ext))) {
        setAudioFile(file);
      } else {
        setAudioError(
          "Invalid file type. Please upload a .mp3, .wav, .m4a, .webm, or .mp4 file.",
        );
      }
    }
  }, []);

  return (
    <Dialog
      open={open}
      onOpenChange={(isOpen) => {
        onOpenChange(isOpen);
        if (!isOpen) resetState();
      }}
    >
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Import Data</DialogTitle>
          <DialogDescription>
            Upload Excel files to create households, or audio recordings to
            enrich existing data.
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue={defaultTab}>
          <TabsList className="w-full h-20 gap-2 rounded-sm p-0.5">
            <TabsTrigger value="excel" className="flex-1 p-2 rounded-sm">
              <FileSpreadsheet className="mr-1 size-4" />
              Excel
            </TabsTrigger>
            <TabsTrigger value="audio" className="flex-1 p-2 rounded-sm">
              <Mic className="mr-1 size-4" />
              Audio
            </TabsTrigger>
          </TabsList>

          {/* Excel Tab */}
          <TabsContent value="excel" className="space-y-4 mt-4">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setExcelDragOver(true);
              }}
              onDragLeave={() => setExcelDragOver(false)}
              onDrop={handleExcelDrop}
              className={cn(
                "border-2 border-dashed rounded-sm p-4 sm:p-8 text-center transition-colors",
                excelDragOver
                  ? "border-primary bg-primary/5"
                  : "border-border hover:border-muted-foreground/30",
              )}
            >
              <FileSpreadsheet className="size-10 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-sm text-muted-foreground mb-3">
                Drop your Excel file here, or
              </p>
              <Button
                variant="secondary"
                size="default"
                className="px-4"
                render={<label className="cursor-pointer" />}
              >
                <Upload className="mr-2 size-3.5" />
                Browse
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) setExcelFile(file);
                  }}
                />
              </Button>
              <p className="text-xs text-muted-foreground mt-3">
                Supports .xlsx, .xls, .csv
              </p>
            </div>

            {excelFile && (
              <div className="flex items-center justify-between rounded-sm border bg-muted/30 p-3">
                <div className="flex items-center gap-3">
                  <div className="flex size-8 items-center justify-center rounded-sm bg-secondary text-secondary-foreground">
                    <File className="size-4" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">{excelFile.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {(excelFile.size / 1024).toFixed(1)} KB
                    </p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => setExcelFile(null)}
                >
                  <X className="size-3.5" />
                </Button>
              </div>
            )}

            <Button
              size="lg"
              onClick={handleExcelUpload}
              disabled={!excelFile || excelUploading}
              className="w-full px-4"
            >
              {excelUploading ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  Mapping columns & processing...
                </>
              ) : (
                <>
                  <Upload className="mr-2 size-4" />
                  Upload & Process
                </>
              )}
            </Button>
            {excelUploading && (
              <p className="text-xs text-muted-foreground text-center">
                AI is analyzing your column headers. This may take a moment.
              </p>
            )}

            {excelError && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{excelError}</AlertDescription>
              </Alert>
            )}

            {excelResult && (
              <div className="rounded-sm border bg-muted/30 p-4 max-h-48 overflow-y-auto">
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle className="size-4 text-foreground" />
                  <p className="text-sm font-semibold">Upload Successful!</p>
                </div>
                <div className="grid grid-cols-2 gap-1.5 text-sm">
                  {Object.entries(excelResult)
                    .filter(
                      ([key]) =>
                        key !== "columns_mapped" && key !== "columns_unmapped",
                    )
                    .map(([key, value]) => (
                      <div key={key}>
                        <span className="text-muted-foreground">
                          {key.replace(/_/g, " ")}:
                        </span>{" "}
                        <span className="font-medium">{String(value)}</span>
                      </div>
                    ))}
                </div>
                {(excelResult.columns_mapped != null ||
                  excelResult.columns_unmapped != null) && (
                  <div className="mt-2 pt-2 border-t border-border/60 text-xs text-muted-foreground">
                    AI column mapping:{" "}
                    <span className="font-medium text-foreground">
                      {String(excelResult.columns_mapped ?? 0)}
                    </span>{" "}
                    columns matched
                    {Number(excelResult.columns_unmapped ?? 0) > 0 && (
                      <>
                        ,{" "}
                        <span className="font-medium text-foreground">
                          {String(excelResult.columns_unmapped)}
                        </span>{" "}
                        unrecognized (preserved as-is)
                      </>
                    )}
                  </div>
                )}
              </div>
            )}
          </TabsContent>

          {/* Audio Tab */}
          <TabsContent value="audio" className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label>
                Select Household <span className="text-destructive">*</span>
              </Label>
              <Select
                value={selectedHousehold}
                onValueChange={(val) => setSelectedHousehold(val ?? "")}
              >
                <SelectTrigger className="h-10 w-full px-3">
                  <SelectValue placeholder="Select a household..." />
                </SelectTrigger>
                <SelectContent>
                  {households.map((h) => (
                    <SelectItem key={h.id} value={String(h.id)}>
                      {h.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {households.length === 0 && (
                <p className="text-xs text-muted-foreground">
                  No households found. Upload an Excel file first.
                </p>
              )}
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setAudioDragOver(true);
              }}
              onDragLeave={() => setAudioDragOver(false)}
              onDrop={handleAudioDrop}
              className={cn(
                "border-2 border-dashed rounded-sm p-4 sm:p-8 text-center transition-colors",
                audioDragOver
                  ? "border-primary bg-primary/5"
                  : "border-border hover:border-muted-foreground/30",
              )}
            >
              <Mic className="size-10 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-sm text-muted-foreground mb-3">
                Drop your audio file here, or
              </p>
              <Button
                variant="secondary"
                size="default"
                className="px-4"
                render={<label className="cursor-pointer" />}
              >
                <Upload className="mr-2 size-3.5" />
                Browse
                <input
                  type="file"
                  accept=".mp3,.wav,.m4a,.webm,.mp4"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) setAudioFile(file);
                  }}
                />
              </Button>
              <p className="text-xs text-muted-foreground mt-3">
                Supports .mp3, .wav, .m4a, .webm, .mp4
              </p>
            </div>

            {audioFile && (
              <div className="flex items-center justify-between rounded-sm border bg-muted/30 p-3">
                <div className="flex items-center gap-3">
                  <div className="flex size-8 items-center justify-center rounded-sm bg-secondary text-secondary-foreground">
                    <Mic className="size-4" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">{audioFile.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {(audioFile.size / (1024 * 1024)).toFixed(2)} MB
                    </p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => setAudioFile(null)}
                >
                  <X className="size-3.5" />
                </Button>
              </div>
            )}

            <Button
              size="lg"
              onClick={handleAudioUpload}
              disabled={!audioFile || !selectedHousehold || audioUploading}
              className="w-full px-4"
            >
              {audioUploading ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  Transcribing & Processing...
                </>
              ) : (
                <>
                  <Upload className="mr-2 size-4" />
                  Upload & Process Audio
                </>
              )}
            </Button>
            {audioUploading && (
              <p className="text-xs text-muted-foreground text-center">
                This may take a minute.
              </p>
            )}

            {audioError && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{audioError}</AlertDescription>
              </Alert>
            )}

            {audioResult && (
              <div className="rounded-sm border bg-muted/30 p-4 space-y-3 max-h-64 overflow-y-auto">
                <div className="flex items-center gap-2">
                  <CheckCircle className="size-4 text-foreground" />
                  <p className="text-sm font-semibold">
                    Audio Processed Successfully!
                  </p>
                </div>
                {!!audioResult.summary && (
                  <div className="rounded-sm border p-3">
                    <p className="text-xs font-medium text-muted-foreground uppercase mb-1">
                      Summary
                    </p>
                    <p className="text-sm">
                      {String(audioResult.summary as string)}
                    </p>
                  </div>
                )}
                {Array.isArray(audioResult.changes_applied) &&
                  (audioResult.changes_applied as string[]).length > 0 && (
                    <div className="rounded-sm border p-3">
                      <p className="text-xs font-medium text-muted-foreground uppercase mb-1">
                        Changes Applied
                      </p>
                      <ul className="text-sm space-y-1">
                        {(audioResult.changes_applied as string[]).map(
                          (change: string, i: number) => (
                            <li key={i} className="flex items-start gap-2">
                              <CheckCircle className="size-3.5 text-foreground mt-0.5 shrink-0" />
                              {change}
                            </li>
                          ),
                        )}
                      </ul>
                    </div>
                  )}
                {Array.isArray(audioResult.new_information) &&
                  (audioResult.new_information as string[]).length > 0 && (
                    <div className="rounded-sm border p-3">
                      <p className="text-xs font-medium text-muted-foreground uppercase mb-1">
                        New Information
                      </p>
                      <ul className="text-sm space-y-1">
                        {(audioResult.new_information as string[]).map(
                          (info: string, i: number) => (
                            <li key={i}>• {info}</li>
                          ),
                        )}
                      </ul>
                    </div>
                  )}
                <Button
                  variant="link"
                  className="px-0 h-auto text-sm"
                  render={<Link href={`/households/${selectedHousehold}`} />}
                >
                  View Updated Household{" "}
                  <ArrowRight className="ml-1 size-3.5" />
                </Button>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
