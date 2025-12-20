import React, { useState, useRef } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { AlertTriangle, Upload, X, Loader2, Image as ImageIcon } from 'lucide-react';
import { toast } from 'sonner';
import { useCreateReport, uploadReportEvidence, MisconductType } from '@/hooks/useReports';
import { useAuth } from '@/contexts/AuthContext';

interface ReportUserDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  reportedUserId?: string;
  reportedUserName?: string;
  reportedBookingId?: string;
  context?: 'chat' | 'booking' | 'profile';
}

const misconductTypes: { value: MisconductType; label: string; description: string }[] = [
  { 
    value: 'inappropriate_behavior', 
    label: 'Inappropriate Behavior',
    description: 'Rude, offensive, or unprofessional conduct'
  },
  { 
    value: 'scam', 
    label: 'Scam / Fraud',
    description: 'Deceptive practices, fake services, or money fraud'
  },
  { 
    value: 'harassment', 
    label: 'Harassment',
    description: 'Threatening, stalking, or intimidating behavior'
  },
  { 
    value: 'spam', 
    label: 'Spam',
    description: 'Unsolicited messages, promotions, or fake content'
  },
  { 
    value: 'other', 
    label: 'Other',
    description: 'Other issues not covered above'
  },
];

export const ReportUserDialog: React.FC<ReportUserDialogProps> = ({
  open,
  onOpenChange,
  reportedUserId,
  reportedUserName,
  reportedBookingId,
  context = 'profile',
}) => {
  const { user } = useAuth();
  const createReport = useCreateReport();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [misconductType, setMisconductType] = useState<MisconductType | ''>('');
  const [description, setDescription] = useState('');
  const [screenshots, setScreenshots] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const imageFiles = files.filter(f => f.type.startsWith('image/'));
    
    if (imageFiles.length + screenshots.length > 5) {
      toast.error('Maximum 5 screenshots allowed');
      return;
    }

    // Check file sizes (max 5MB each)
    const oversizedFiles = imageFiles.filter(f => f.size > 5 * 1024 * 1024);
    if (oversizedFiles.length > 0) {
      toast.error('Each file must be under 5MB');
      return;
    }

    setScreenshots(prev => [...prev, ...imageFiles].slice(0, 5));
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const removeScreenshot = (index: number) => {
    setScreenshots(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    if (!misconductType) {
      toast.error('Please select a type of misconduct');
      return;
    }

    if (!description.trim()) {
      toast.error('Please provide a description');
      return;
    }

    if (description.trim().length < 20) {
      toast.error('Please provide a more detailed description (at least 20 characters)');
      return;
    }

    if (!user) {
      toast.error('You must be logged in to submit a report');
      return;
    }

    try {
      setUploading(true);

      // Upload screenshots if any
      let evidenceUrls: string[] = [];
      if (screenshots.length > 0) {
        const uploadPromises = screenshots.map(file => 
          uploadReportEvidence(user.id, file)
        );
        evidenceUrls = await Promise.all(uploadPromises);
      }

      await createReport.mutateAsync({
        reportedUserId,
        reportedBookingId,
        reportType: misconductType,
        reason: description.trim(),
        evidenceUrls,
      });

      toast.success('Report submitted successfully. Our team will review it shortly.');
      resetForm();
      onOpenChange(false);
    } catch (error) {
      console.error('Error submitting report:', error);
      toast.error('Failed to submit report. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const resetForm = () => {
    setMisconductType('');
    setDescription('');
    setScreenshots([]);
  };

  const handleClose = () => {
    if (!uploading && !createReport.isPending) {
      resetForm();
      onOpenChange(false);
    }
  };

  const isSubmitting = uploading || createReport.isPending;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="w-5 h-5" />
            Report User
          </DialogTitle>
          <DialogDescription>
            {reportedUserName ? (
              <>Report <span className="font-medium text-foreground">{reportedUserName}</span> for misconduct</>
            ) : (
              'Submit a misconduct report for review by our moderation team'
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Misconduct Type */}
          <div className="space-y-2">
            <Label htmlFor="misconduct-type">Type of Misconduct *</Label>
            <Select 
              value={misconductType} 
              onValueChange={(v) => setMisconductType(v as MisconductType)}
              disabled={isSubmitting}
            >
              <SelectTrigger id="misconduct-type">
                <SelectValue placeholder="Select type of misconduct" />
              </SelectTrigger>
              <SelectContent>
                {misconductTypes.map((type) => (
                  <SelectItem key={type.value} value={type.value}>
                    <div className="flex flex-col">
                      <span>{type.label}</span>
                      <span className="text-xs text-muted-foreground">{type.description}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description">Description *</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Please describe what happened in detail..."
              className="min-h-[120px] resize-none"
              disabled={isSubmitting}
              maxLength={1000}
            />
            <p className="text-xs text-muted-foreground text-right">
              {description.length}/1000
            </p>
          </div>

          {/* Screenshots */}
          <div className="space-y-2">
            <Label>Screenshots (Optional)</Label>
            <div className="flex flex-wrap gap-2">
              {screenshots.map((file, index) => (
                <div 
                  key={index}
                  className="relative w-16 h-16 rounded-lg overflow-hidden border border-border group"
                >
                  <img 
                    src={URL.createObjectURL(file)} 
                    alt={`Screenshot ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => removeScreenshot(index)}
                    className="absolute top-0 right-0 p-1 bg-destructive text-destructive-foreground rounded-bl opacity-0 group-hover:opacity-100 transition-opacity"
                    disabled={isSubmitting}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
              {screenshots.length < 5 && (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-16 h-16 rounded-lg border-2 border-dashed border-border hover:border-primary/50 flex flex-col items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
                  disabled={isSubmitting}
                >
                  <ImageIcon className="w-5 h-5" />
                  <span className="text-xs mt-1">Add</span>
                </button>
              )}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={handleFileSelect}
              disabled={isSubmitting}
            />
            <p className="text-xs text-muted-foreground">
              Max 5 images, 5MB each. PNG, JPG, or WebP.
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button 
            variant="outline" 
            onClick={handleClose}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button 
            variant="destructive"
            onClick={handleSubmit}
            disabled={isSubmitting || !misconductType || !description.trim()}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Submitting...
              </>
            ) : (
              'Submit Report'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ReportUserDialog;
