"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Copy, Link, ShieldCheck, ShieldOff, Timer, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface ShareDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
}

type SharePermission = "view" | "edit";

interface ShareState {
  isShared: boolean;
  shareToken: string | null;
  shareUrl: string | null;
  permission: SharePermission;
  expiresAt: string | null;
  isValid?: boolean;
}

const defaultShareState: ShareState = {
  isShared: false,
  shareToken: null,
  shareUrl: null,
  permission: "view",
  expiresAt: null,
  isValid: false,
};

function formatDateForInput(date: string | null) {
  if (!date) return "";
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "";
  const iso = parsed.toISOString();
  return iso.slice(0, 16);
}

export function ShareDialog({ open, onOpenChange, projectId }: ShareDialogProps) {
  const [shareState, setShareState] = useState<ShareState>(defaultShareState);
  const [permission, setPermission] = useState<SharePermission>("view");
  const [expiresAt, setExpiresAt] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchShareState = useCallback(async () => {
    if (!projectId || !open) {
      return;
    }

    try {
      setIsLoading(true);
      const response = await fetch(`/api/projects/${projectId}/share`);
      if (!response.ok) {
        throw new Error("Failed to load share settings");
      }

      const data = await response.json();
      const normalized: ShareState = {
        isShared: data.isShared,
        shareToken: data.shareToken ?? null,
        shareUrl: data.shareUrl ?? null,
        permission: (data.permission ?? "view") as SharePermission,
        expiresAt: data.expiresAt ?? null,
        isValid: data.isValid ?? false,
      };

      setShareState(normalized);
      setPermission(normalized.permission);
      setExpiresAt(formatDateForInput(normalized.expiresAt));
    } catch (error) {
      console.error(error);
      toast.error("Unable to load sharing details.");
    } finally {
      setIsLoading(false);
    }
  }, [projectId, open]);

  useEffect(() => {
    if (open) {
      fetchShareState();
    }
  }, [open, fetchShareState]);

  const hasExpiry = useMemo(() => !!shareState.expiresAt, [shareState.expiresAt]);
  const shareIsActive = shareState.isShared && shareState.isValid !== false;

  const handleCopyLink = async () => {
    if (!shareState.shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareState.shareUrl);
      toast.success("Share link copied to clipboard.");
    } catch (error) {
      console.error(error);
      toast.error("Failed to copy share link.");
    }
  };

  const handleSubmit = async () => {
    if (!projectId) return;

    setIsSubmitting(true);
    try {
      const payload: Record<string, unknown> = {
        permission,
      };

      if (expiresAt) {
        const utcDate = new Date(expiresAt);
        if (Number.isNaN(utcDate.getTime())) {
          toast.error("Please provide a valid expiration date.");
          setIsSubmitting(false);
          return;
        }
        payload.expiresAt = utcDate.toISOString();
      }

      const response = await fetch(`/api/projects/${projectId}/share`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error?.error || "Failed to update share settings");
      }

      const data = await response.json();
      const normalized: ShareState = {
        isShared: data.isShared,
        shareToken: data.shareToken ?? null,
        shareUrl: data.shareUrl ?? null,
        permission: (data.permission ?? "view") as SharePermission,
        expiresAt: data.expiresAt ?? null,
        isValid: data.isValid ?? false,
      };

      setShareState(normalized);
      setPermission(normalized.permission);
      setExpiresAt(formatDateForInput(normalized.expiresAt));
      toast.success("Share settings updated.");
    } catch (error) {
      console.error(error);
      toast.error(
        error instanceof Error ? error.message : "Failed to update share settings."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDisableShare = async () => {
    if (!projectId) return;

    setIsSubmitting(true);
    try {
      const response = await fetch(`/api/projects/${projectId}/share`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error?.error || "Failed to disable sharing");
      }

      setShareState(defaultShareState);
      setPermission("view");
      setExpiresAt("");
      toast.success("Sharing disabled.");
    } catch (error) {
      console.error(error);
      toast.error(
        error instanceof Error ? error.message : "Failed to disable sharing."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenChange = (next: boolean) => {
    if (!next) {
      setIsSubmitting(false);
    }
    onOpenChange(next);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Link className="h-5 w-5" />
            Share Dashboard
          </DialogTitle>
          <DialogDescription>
            Generate a secure share link to give teammates access to this dashboard.
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="flex items-center justify-center py-10 text-muted-foreground">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Loading share settings…
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <Badge variant={shareIsActive ? "default" : "outline"} className="px-3 py-1">
                {shareIsActive ? (
                  <span className="flex items-center gap-1">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Sharing Enabled
                  </span>
                ) : (
                  <span className="flex items-center gap-1">
                    <ShieldOff className="h-3.5 w-3.5" />
                    Sharing Disabled
                  </span>
                )}
              </Badge>

              {hasExpiry && shareIsActive && shareState.expiresAt && (
                <div className="flex items-center text-xs text-muted-foreground">
                  <Timer className="mr-1 h-3.5 w-3.5" />
                  Expires {new Date(shareState.expiresAt).toLocaleString()}
                </div>
              )}
            </div>

            {shareIsActive ? (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="share-url">Share Link</Label>
                  <div className="flex space-x-2">
                    <Input
                      id="share-url"
                      value={shareState.shareUrl ?? ""}
                      readOnly
                      className="font-mono text-xs"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleCopyLink}
                      disabled={!shareState.shareUrl}
                    >
                      <Copy className="mr-2 h-4 w-4" />
                      Copy
                    </Button>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Permission</Label>
                    <Select
                      value={permission}
                      onValueChange={(value: SharePermission) => setPermission(value)}
                      disabled={isSubmitting}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="view">View (read-only)</SelectItem>
                        <SelectItem value="edit">Edit (full access)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="expiresAt">Expiration (optional)</Label>
                    <Input
                      id="expiresAt"
                      type="datetime-local"
                      value={expiresAt}
                      onChange={(event) => setExpiresAt(event.target.value)}
                      min={new Date().toISOString().slice(0, 16)}
                      disabled={isSubmitting}
                    />
                  </div>
                </div>

                {!shareState.isValid && (
                  <Alert variant="destructive">
                    <AlertDescription>
                      This link has expired. Update the expiration date to reactivate sharing.
                    </AlertDescription>
                  </Alert>
                )}
              </div>
            ) : (
              <Alert>
                <AlertDescription>
                  Sharing is currently disabled. Enable sharing to generate a secure link that
                  provides readonly or edit access to this dashboard.
                </AlertDescription>
              </Alert>
            )}
          </div>
        )}

        <DialogFooter className="flex flex-col-reverse sm:flex-row sm:justify-between sm:items-center gap-2">
          {shareIsActive ? (
            <>
              <Button
                variant="outline"
                onClick={handleDisableShare}
                disabled={isSubmitting}
              >
                Disable Sharing
              </Button>
              <Button onClick={handleSubmit} disabled={isSubmitting}>
                {isSubmitting ? "Saving…" : "Save Changes"}
              </Button>
            </>
          ) : (
            <Button onClick={handleSubmit} disabled={isSubmitting || isLoading}>
              Enable Sharing
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
