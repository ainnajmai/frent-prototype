import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

interface FlagMessageDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  messageId: string | null;
  messageContent: string | null;
  senderName: string | null;
}

const FLAG_REASONS = [
  { value: "harassment", label: "Harassment or bullying" },
  { value: "inappropriate", label: "Inappropriate content" },
  { value: "spam", label: "Spam or scam" },
  { value: "off_platform", label: "Off-platform transaction attempt" },
  { value: "other", label: "Other" },
];

export function FlagMessageDialog({
  open,
  onOpenChange,
  messageId,
  messageContent,
  senderName,
}: FlagMessageDialogProps) {
  const { user } = useAuth();
  const [selectedReason, setSelectedReason] = useState<string>("");
  const [additionalDetails, setAdditionalDetails] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!selectedReason || !messageId || !user) {
      toast.error("Please select a reason");
      return;
    }

    setIsSubmitting(true);
    try {
      const reasonText = FLAG_REASONS.find(r => r.value === selectedReason)?.label || selectedReason;
      const fullReason = additionalDetails 
        ? `${reasonText}: ${additionalDetails}`
        : reasonText;

      const { error } = await supabase.from("chat_flags").insert({
        message_id: messageId,
        flagged_by: user.id,
        reason: fullReason,
        status: "pending",
      });

      if (error) throw error;

      toast.success("Message flagged successfully. Our team will review it.");
      onOpenChange(false);
      setSelectedReason("");
      setAdditionalDetails("");
    } catch (error) {
      console.error("Error flagging message:", error);
      toast.error("Failed to flag message");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Flag Message</DialogTitle>
          <DialogDescription>
            Report this message for violating our community guidelines.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Message preview */}
          <div className="p-3 rounded-lg bg-muted">
            <p className="text-xs text-muted-foreground mb-1">Message from {senderName}:</p>
            <p className="text-sm line-clamp-3">{messageContent}</p>
          </div>

          {/* Reason selection */}
          <div className="space-y-2">
            <Label>Why are you flagging this message?</Label>
            <RadioGroup value={selectedReason} onValueChange={setSelectedReason}>
              {FLAG_REASONS.map((reason) => (
                <div key={reason.value} className="flex items-center space-x-2">
                  <RadioGroupItem value={reason.value} id={reason.value} />
                  <Label htmlFor={reason.value} className="font-normal cursor-pointer">
                    {reason.label}
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </div>

          {/* Additional details */}
          <div className="space-y-2">
            <Label htmlFor="details">Additional details (optional)</Label>
            <Textarea
              id="details"
              value={additionalDetails}
              onChange={(e) => setAdditionalDetails(e.target.value)}
              placeholder="Provide any additional context..."
              rows={3}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button 
            onClick={handleSubmit} 
            disabled={!selectedReason || isSubmitting}
            variant="destructive"
          >
            {isSubmitting ? "Submitting..." : "Flag Message"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default FlagMessageDialog;
