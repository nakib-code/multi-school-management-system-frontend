"use client";

import { FileText, Loader2, Trash2, UploadCloud } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  type UploadCategory,
  type UploadedFileRecord,
  useDeleteUploadedFile,
  useUploadFile,
} from "@/features/uploads/hooks";
import { useLanguage } from "@/providers/language-provider";

export function isPdfAttachmentUrl(url?: string | null): boolean {
  if (!url) return false;
  const trimmed = url.trim().toLowerCase();
  if (trimmed.startsWith("data:application/pdf")) return true;
  if (trimmed.includes("/raw/upload/")) return true;
  return /\.pdf(?:$|[?#])/i.test(trimmed);
}

interface FileUploadProps {
  category: UploadCategory;
  label?: string;
  currentUrl?: string | null;
  accept?: string;
  maxSizeMb?: number;
  disabled?: boolean;
  onUploaded?: (file: UploadedFileRecord) => void;
  onRemoved?: () => void;
}

export function FileUpload({
  category,
  label,
  currentUrl,
  accept = "image/jpeg,image/png,image/webp",
  maxSizeMb = 3,
  disabled = false,
  onUploaded,
  onRemoved,
}: FileUploadProps) {
  const { t } = useLanguage();
  const resolvedLabel = label ?? t("ছবি আপলোড করুন", "Upload Image");
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(
    currentUrl ?? null,
  );
  const [uploadedId, setUploadedId] = useState<number | null>(null);

  useEffect(() => {
    setPreviewUrl(currentUrl ?? null);
  }, [currentUrl]);

  const uploadMut = useUploadFile();
  const deleteMut = useDeleteUploadedFile();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > maxSizeMb * 1024 * 1024) {
      toast.error(
        t(
          `ফাইলের আকার সর্বোচ্চ ${maxSizeMb}MB-এর বেশি হতে পারবে না`,
          `File exceeds maximum size of ${maxSizeMb}MB`,
        ),
      );
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : "";
      if (!dataUrl) return;
      try {
        const record = await uploadMut.mutateAsync({
          dataUrl,
          category,
          fileName: file.name,
        });
        setPreviewUrl(record.url);
        setUploadedId(record.id);
        onUploaded?.(record);
      } catch {
        // Toast already shown by hook
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleRemove = async () => {
    if (uploadedId) {
      await deleteMut.mutateAsync(uploadedId);
      setUploadedId(null);
    }
    setPreviewUrl(null);
    onRemoved?.();
  };

  const isPdf = isPdfAttachmentUrl(previewUrl);

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">{resolvedLabel}</p>
      <div className="flex flex-wrap items-center gap-4 rounded-xl border border-dashed bg-muted/20 p-4">
        {previewUrl && !isPdf ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={previewUrl}
            alt={resolvedLabel}
            className="h-16 w-16 rounded-lg border object-cover"
          />
        ) : previewUrl && isPdf ? (
          <div className="flex h-16 w-16 flex-col items-center justify-center rounded-lg border bg-rose-50 text-rose-700">
            <FileText className="h-5 w-5" />
            <span className="mt-0.5 text-[10px] font-bold">PDF</span>
          </div>
        ) : (
          <div className="flex h-16 w-16 items-center justify-center rounded-lg border bg-background text-muted-foreground">
            <UploadCloud className="h-6 w-6" />
          </div>
        )}

        <div className="flex-1 space-y-1">
          <p className="text-xs text-muted-foreground">
            {t("অনুমোদিত ফরম্যাট:", "Allowed:")} JPEG, PNG, WEBP
            {accept.includes("pdf") ? ", PDF" : ""} •{" "}
            {t(`সর্বোচ্চ ${maxSizeMb}MB`, `Max ${maxSizeMb}MB`)}
          </p>
          <div className="flex flex-wrap gap-2">
            <input
              ref={inputRef}
              type="file"
              accept={accept}
              onChange={handleFileChange}
              className="hidden"
            />
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={disabled || uploadMut.isPending}
              onClick={() => inputRef.current?.click()}
              className="gap-1.5"
            >
              {uploadMut.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <UploadCloud className="h-3.5 w-3.5" />
              )}
              {uploadMut.isPending
                ? t("আপলোড হচ্ছে...", "Uploading...")
                : previewUrl
                  ? t("ফাইল পরিবর্তন করুন", "Replace File")
                  : t("ফাইল নির্বাচন করুন", "Choose File")}
            </Button>

            {previewUrl && !disabled && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={deleteMut.isPending}
                onClick={handleRemove}
                className="gap-1 text-destructive"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {t("মুছুন", "Remove")}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
