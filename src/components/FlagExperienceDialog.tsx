import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

interface FlagExperienceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  experienceId: string | undefined;
  experienceName: string | undefined;
}

const FLAG_REASONS = [
  { value: "inappropriate_content", label: "Inappropriate content" },
  { value: "misleading_info", label: "Misleading information" },
  { value: "scam", label: "Potential scam" },
  { value: "safety_concern", label: "Safety concern" },
  { value: "other", label: "Other" },
];

export default function FlagExperienceDialog({
  open,
  onOpenChange,
  experienceId,
  experienceName,
}: FlagExperienceDialogProps) {
  const { user } = useAuth();
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!reason) {
      toast.error("Please select a reason");
      return;
    }

    if (!user || !experienceId) {
      toast.error("Unable to submit report");
      return;
    }

    setIsSubmitting(true);

    try {
      // Create a report for the experience - use the selected reason as report_type
      // Map experience flag reasons to valid report_type values
      const reportTypeMap: Record<string, string> = {
        inappropriate_content: "inappropriate_behavior",
        misleading_info: "other",
        scam: "scam",
        safety_concern: "other",
        other: "other",
      };
      
      const { error } = await supabase.from("reports").insert({
        reporter_id: user.id,
        report_type: reportTypeMap[reason] || "other",
        reason: `[Experience ID: ${experienceId}] [Experience: ${experienceName}] ${FLAG_REASONS.find(r => r.value === reason)?.label}: ${details}`.trim(),
        status: "pending",
      });

      if (error) throw error;

      toast.success("Report submitted successfully");
      onOpenChange(false);
      setReason("");
      setDetails("");
    } catch (error) {
      console.error("Error submitting report:", error);
      toast.error("Failed to submit report");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Flag Experience</DialogTitle>
          <DialogDescription>
            Report "{experienceName}" for review by our moderation team.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-3">
            <Label>Reason for flagging</Label>
            <RadioGroup value={reason} onValueChange={setReason}>
              {FLAG_REASONS.map((r) => (
                <div key={r.value} className="flex items-center space-x-2">
                  <RadioGroupItem value={r.value} id={r.value} />
                  <Label htmlFor={r.value} className="font-normal cursor-pointer">
                    {r.label}
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </div>

          <div className="space-y-2">
            <Label htmlFor="details">Additional details (optional)</Label>
            <Textarea
              id="details"
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Provide any additional context..."
              rows={3}
            />
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={isSubmitting}>
            {isSubmitting ? "Submitting..." : "Submit Report"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}